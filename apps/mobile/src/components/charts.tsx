import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Line, Path, Rect, Text as SvgText, Circle, G, Defs, LinearGradient, Stop } from 'react-native-svg';
import { C } from '@/lib/theme';

/** Simple line chart (e.g. daily sea level). null points break the line — no interpolation of missing data. */
export function LineChart({ points, height = 140, unit = 'm', marks = [] }: {
  points: { x: string; y: number | null }[]; height?: number; unit?: string; marks?: { index: number; label: string }[];
}) {
  const W = 340;
  const vals = points.map((p) => p.y).filter((v): v is number => v !== null);
  if (vals.length < 2) return <Text style={{ color: C.muted }}>—</Text>;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const pad = 22;
  const sx = (i: number) => pad + (i * (W - 2 * pad)) / Math.max(1, points.length - 1);
  const sy = (v: number) => height - pad - ((v - min) / (max - min || 1)) * (height - 2 * pad);
  let d = '';
  let pen = false;
  points.forEach((p, i) => {
    if (p.y === null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(p.y).toFixed(1)} `;
    pen = true;
  });
  return (
    <View style={{ direction: 'ltr' }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
        <Line x1={pad} x2={W - pad} y1={sy(0 > min && 0 < max ? 0 : min)} y2={sy(0 > min && 0 < max ? 0 : min)} stroke={C.border} strokeDasharray="4 4" />
        <Path d={d} stroke={C.ocean} strokeWidth={2.5} fill="none" />
        {marks.map((m) => points[m.index]?.y != null && (
          <G key={m.index}>
            <Circle cx={sx(m.index)} cy={sy(points[m.index].y!)} r={4} fill={C.turquoise} />
            <SvgText x={sx(m.index)} y={sy(points[m.index].y!) - 8} fontSize={10} fill={C.deep} textAnchor="middle">{m.label}</SvgText>
          </G>
        ))}
        {points.map((p, i) => (i % 6 === 0 ? <SvgText key={i} x={sx(i)} y={height - 4} fontSize={10} fill={C.muted} textAnchor="middle">{p.x}</SvgText> : null))}
        <SvgText x={2} y={12} fontSize={10} fill={C.muted}>{`${max.toFixed(2)} ${unit}`}</SvgText>
        <SvgText x={2} y={height - pad + 4} fontSize={10} fill={C.muted}>{`${min.toFixed(2)}`}</SvgText>
      </Svg>
    </View>
  );
}

/** Horizontal-axis bar chart (e.g. catches per month). */
export function Bars({ data, height = 120, color = C.turquoise }: { data: { label: string; value: number }[]; height?: number; color?: string }) {
  const W = 340;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = (W - 20) / data.length;
  return (
    <View style={{ direction: 'ltr' }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
        {data.map((d, i) => {
          const h = ((height - 30) * d.value) / max;
          return (
            <G key={i}>
              <Rect x={10 + i * bw + 2} y={height - 18 - h} width={bw - 4} height={h} rx={3} fill={color} />
              {d.value > 0 && <SvgText x={10 + i * bw + bw / 2} y={height - 22 - h} fontSize={10} fill={C.deep} textAnchor="middle">{d.value}</SvgText>}
              <SvgText x={10 + i * bw + bw / 2} y={height - 4} fontSize={9} fill={C.muted} textAnchor="middle">{d.label}</SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

/** Direction arrow. `fromDeg` = meteorological "coming from" (wind, waves); `toDeg` for currents. */
export function Arrow({ deg, mode = 'from', size = 18, color = C.ocean }: { deg: number | null; mode?: 'from' | 'to'; size?: number; color?: string }) {
  if (deg === null) return <Text style={{ color: C.muted }}>—</Text>;
  const rot = mode === 'from' ? deg + 180 : deg;
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${rot}deg` }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M12 2 L18 14 L13 12 L13 22 L11 22 L11 12 L6 14 Z" fill={color} />
      </Svg>
    </View>
  );
}

/** Smooth path (Catmull-Rom → cubic Bézier) through points; no interpolation across missing data. */
function smooth(p: { x: number; y: number }[]): string {
  if (p.length < 2) return '';
  let d = `M${p[0].x.toFixed(1)},${p[0].y.toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Tide curve: modelled sea level over time, past part lighter, "now" dot, high / low markers with
 * time and height. Null points break the curve (missing data is never drawn).
 */
export function TideCurve({ points, events, nowTs, nowLabel, height = 200 }: {
  points: { ts: number; time: string; y: number | null }[];
  events: { ts: number; time: string; type: 'high' | 'low'; height: number }[];
  nowTs: number; nowLabel: string; height?: number;
}) {
  const W = 360;
  const valid = points.filter((p) => p.y !== null) as { ts: number; time: string; y: number }[];
  if (valid.length < 2) return <Text style={{ color: C.muted }}>—</Text>;
  const t0 = points[0].ts, t1 = points[points.length - 1].ts;
  const ys = valid.map((p) => p.y);
  const min = Math.min(...ys), max = Math.max(...ys);
  const top = 40, bottom = 50, padX = 14;
  const FONT = "system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
  const sx = (ts: number) => padX + ((ts - t0) / Math.max(1, t1 - t0)) * (W - 2 * padX);
  const sy = (v: number) => top + (1 - (v - min) / (max - min || 1)) * (height - top - bottom);
  // contiguous segments
  const segs: { x: number; y: number; ts: number }[][] = [];
  let cur: { x: number; y: number; ts: number }[] = [];
  for (const p of points) {
    if (p.y === null) { if (cur.length) segs.push(cur); cur = []; continue; }
    cur.push({ x: sx(p.ts), y: sy(p.y), ts: p.ts });
  }
  if (cur.length) segs.push(cur);
  const baseY = height - bottom;
  const area = segs.filter((g) => g.length > 1).map((g) => `${smooth(g)} L${g[g.length - 1].x.toFixed(1)},${baseY} L${g[0].x.toFixed(1)},${baseY} Z`).join(' ');
  const nowX = sx(nowTs);
  // now value: linear interpolation between the two surrounding known hours
  const k = valid.findIndex((p) => p.ts > nowTs);
  const nowY = k > 0 ? valid[k - 1].y + ((valid[k].y - valid[k - 1].y) * (nowTs - valid[k - 1].ts)) / (valid[k].ts - valid[k - 1].ts) : null;
  const grid = points.filter((p) => Number(p.time.slice(11, 13)) % 6 === 0 && p.time.slice(14, 16) === '00');
  const inRange = events.filter((e) => e.ts >= t0 && e.ts <= t1);
  return (
    <View style={{ direction: 'ltr' }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
        <Defs>
          <LinearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2F8FE0" stopOpacity="0.35" />
            <Stop offset="1" stopColor="#2F8FE0" stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        {grid.map((p) => (
          <G key={p.ts}>
            <Line x1={sx(p.ts)} x2={sx(p.ts)} y1={top - 10} y2={baseY} stroke={C.border} strokeDasharray="3 4" />
            <SvgText x={sx(p.ts)} y={height - 4} fontSize={10} fontFamily={FONT} fill={C.muted} textAnchor="middle">{p.time.slice(11, 13) + 'h'}</SvgText>
          </G>
        ))}
        <Path d={area} fill="url(#tideFill)" />
        {/* past (lighter) and future (strong) strokes */}
        <G opacity={1}>
          {segs.filter((g) => g.length > 1).map((g, i) => (
            <G key={i}>
              <Path d={smooth(g)} stroke="#A9CFEF" strokeWidth={3} fill="none" />
              {g.some((p) => p.ts >= nowTs) ? (
                <Path d={smooth(g.filter((p, j) => p.ts >= nowTs || g[j + 1]?.ts >= nowTs))} stroke={C.ocean} strokeWidth={3.5} fill="none" />
              ) : null}
            </G>
          ))}
        </G>
        {inRange.map((e) => {
          const x = sx(e.ts), y = sy(e.height), high = e.type === 'high';
          const anchor = x < 30 ? 'start' : x > W - 30 ? 'end' : 'middle';
          return (
            <G key={e.ts} opacity={e.ts < nowTs ? 0.55 : 1}>
              <Circle cx={x} cy={y} r={4.5} fill={C.white} stroke={C.ocean} strokeWidth={2} />
              <SvgText x={x} y={high ? y - 22 : y + 18} fontSize={12} fontFamily={FONT} fontWeight="bold" fill={C.deep} textAnchor={anchor}>{e.time.slice(11, 16)}</SvgText>
              <SvgText x={x} y={high ? y - 9 : y + 31} fontSize={10} fontFamily={FONT} fill={C.muted} textAnchor={anchor}>{`${e.height.toFixed(2)} m`}</SvgText>
            </G>
          );
        })}
        {nowY !== null && nowTs >= t0 && nowTs <= t1 ? (
          <G>
            <Line x1={nowX} x2={nowX} y1={top - 6} y2={baseY + 6} stroke="#E5484D" strokeWidth={1} strokeDasharray="2 3" />
            <Circle cx={nowX} cy={sy(nowY)} r={7} fill="#E5484D" stroke={C.white} strokeWidth={2.5} />
            <Rect x={nowX - 34} y={baseY + 4} width={68} height={16} rx={8} fill="#E5484D" />
            <SvgText x={nowX} y={baseY + 15.5} fontSize={10} fontFamily={FONT} fontWeight="bold" fill={C.white} textAnchor="middle">{nowLabel}</SvgText>
          </G>
        ) : null}
      </Svg>
    </View>
  );
}
