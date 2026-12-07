import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { flatText, textBox, type Anchor, type SvgTextItem } from '@/lib/svgText';
import { baseLang, type RigDiagramId } from '@bhar/core';
import { useApp } from '@/lib/app-context';
import { C } from '@/lib/theme';

/**
 * Schematic rig drawings (drawn by the app, not copied). Labels and measurements come ONLY from
 * the rig's sourced "parts" text in core/guides.ts — nothing is added. Not to scale.
 */
const W = 360;
const LINE = '#16A3C8'; // fluoro / nylon
const BRAID = '#E07A1F';
const METAL = '#37474F';
const LEAD = '#90A4AE';
const BEAD = '#F2C94C';
const SNOOD = '#D33C3C';
const INK = '#0D1B2A';

type Tx = (k: string, p?: Record<string, string | number>) => string;

/** Keep a number range in left-to-right order inside Arabic text (Unicode LTR isolate). */
const iso = (x: string) => '⁦' + x + '⁩';
const lenM = (lang: string, fr: string, ar: string) => (baseLang(lang as never) === 'ar' ? `${iso(ar)} م` : fr);

// diameters: "/100" in fr/en (as in the sources), mm in ar/dar (as in the Arabic guide text)
const dia = (lang: string, a: number, b?: number) => {
  if (baseLang(lang as never) === 'ar') {
    const f = (n: number) => (n / 100).toFixed(2);
    return b ? `${iso(f(a) + '–' + f(b))} مم` : `${iso(f(a))} مم`;
  }
  return b ? `${a}–${b}/100` : `${a}/100`;
};

function wrap(text: string, max = 22): string[] {
  const out: string[] = [];
  let cur = '';
  for (const w of text.split(' ')) {
    if ((cur + ' ' + w).trim().length > max && cur) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

/** Lignes d'un libellé (découpage identique pour le trait et pour le texte). */
function labelLines(text: string, px: number, tx: number, max?: number) {
  const left = tx < px;
  return wrap(text, max ?? (left ? 15 : 21));
}

/**
 * Label with a leader line from (px,py) on the drawing to the text at (tx,ty).
 * Only the line is drawn in the SVG: the text is laid over the drawing as normal app text
 * (see `collectTexts`), because react-native-svg breaks the joining of Arabic letters on phones.
 */
function Label({ text, px, py, tx, ty, max }: { text: string; px: number; py: number; tx: number; ty: number; bold?: boolean; color?: string; max?: number }) {
  const left = tx < px;
  const lines = labelLines(text, px, tx, max);
  // left labels: text starts at tx and the leader line ends after the text; right labels: line ends before tx
  const longest = Math.max(...lines.map((l) => l.length));
  const lx = left ? Math.min(px - 6, tx + longest * 6.4 + 4) : tx - 4;
  return <Line x1={px} y1={py} x2={lx} y2={ty - 4} stroke={INK} strokeWidth={0.8} />;
}

/** Free text placed in the drawing (same props as an SVG <text>); drawn by the text layer, not by the SVG. */
function T(_: { x: number; y: number; fontSize?: number; fontWeight?: string; fill?: string; textAnchor?: Anchor; children?: React.ReactNode }) {
  return null;
}

/** Vertical dimension with ticks and a value. */
function DimV({ x, y1, y2 }: { x: number; y1: number; y2: number; text: string }) {
  return (
    <G>
      <Line x1={x} y1={y1} x2={x} y2={y2} stroke={INK} strokeWidth={0.8} />
      <Line x1={x - 5} y1={y1} x2={x + 5} y2={y1} stroke={INK} strokeWidth={0.8} />
      <Line x1={x - 5} y1={y2} x2={x + 5} y2={y2} stroke={INK} strokeWidth={0.8} />
    </G>
  );
}
function DimH({ y, x1, x2 }: { y: number; x1: number; x2: number; text: string }) {
  return (
    <G>
      <Line x1={x1} y1={y} x2={x2} y2={y} stroke={INK} strokeWidth={0.8} />
      <Line x1={x1} y1={y - 5} x2={x1} y2={y + 5} stroke={INK} strokeWidth={0.8} />
      <Line x1={x2} y1={y - 5} x2={x2} y2={y + 5} stroke={INK} strokeWidth={0.8} />
    </G>
  );
}

const Swivel = ({ x, y }: { x: number; y: number }) => (
  <G>
    <Circle cx={x} cy={y - 9} r={3} fill="none" stroke={METAL} strokeWidth={1.6} />
    <Rect x={x - 4} y={y - 6} width={8} height={12} rx={3} fill={METAL} />
    <Circle cx={x} cy={y + 9} r={3} fill="none" stroke={METAL} strokeWidth={1.6} />
  </G>
);
const Bead = ({ x, y }: { x: number; y: number }) => <Circle cx={x} cy={y} r={4.5} fill={BEAD} stroke="#B8962E" strokeWidth={0.8} />;
const Snap = ({ x, y }: { x: number; y: number }) => (
  <Path d={`M${x} ${y} l0 6 q-5 4 -5 12 q0 8 5 10 q5 -2 5 -10 q0 -8 -5 -12`} fill="none" stroke={METAL} strokeWidth={1.6} />
);
/** J hook: eye at (x,y), point to the right (dir=1) or left (dir=-1). */
const Hook = ({ x, y, dir = 1, size = 1 }: { x: number; y: number; dir?: 1 | -1; size?: number }) => {
  const s = size;
  return (
    <G>
      <Circle cx={x} cy={y} r={2.5 * s} fill="none" stroke={METAL} strokeWidth={1.6} />
      <Path d={`M${x} ${y + 2.5 * s} l0 ${18 * s} q0 ${10 * s} ${dir * 8 * s} ${10 * s} q${dir * 8 * s} 0 ${dir * 8 * s} ${-9 * s} l${-dir * 3 * s} ${3 * s}`} fill="none" stroke={METAL} strokeWidth={1.8} />
    </G>
  );
};
const Sinker = ({ x, y, grapnel }: { x: number; y: number; grapnel?: boolean }) => (
  <G>
    <Path d={`M${x} ${y} q-11 14 -11 30 q0 14 11 14 q11 0 11 -14 q0 -16 -11 -30 z`} fill={LEAD} stroke="#607D8B" strokeWidth={1} />
    {grapnel ? (
      <G>
        <Line x1={x - 8} y1={y + 34} x2={x - 24} y2={y + 26} stroke={METAL} strokeWidth={1.4} />
        <Line x1={x + 8} y1={y + 34} x2={x + 24} y2={y + 26} stroke={METAL} strokeWidth={1.4} />
        <Line x1={x - 5} y1={y + 40} x2={x - 20} y2={y + 46} stroke={METAL} strokeWidth={1.4} />
        <Line x1={x + 5} y1={y + 40} x2={x + 20} y2={y + 46} stroke={METAL} strokeWidth={1.4} />
      </G>
    ) : null}
  </G>
);
/** Soft shad pointing right, head at (x,y). */
const SoftLure = ({ x, y, len = 70, color = '#7CB342' }: { x: number; y: number; len?: number; color?: string }) => (
  <G>
    <Path d={`M${x} ${y} q${len * 0.15} -12 ${len * 0.6} -8 q${len * 0.25} 2 ${len * 0.3} 6 l${len * 0.1} -8 l0 20 l${-len * 0.1} -8 q${-len * 0.05} 4 ${-len * 0.3} 6 q${-len * 0.45} 4 ${-len * 0.6} -8 z`} fill={color} stroke="#4E7A21" strokeWidth={1} />
    <Circle cx={x + 7} cy={y - 2} r={1.8} fill={INK} />
  </G>
);
/** Small boat seen from the side, hull bottom at (x, y). */
const Boat = ({ x, y }: { x: number; y: number }) => (
  <G>
    <Path d={`M${x} ${y - 12} l70 0 l-10 14 l-52 0 z`} fill="#FFFFFF" stroke={C.deep} strokeWidth={1.6} />
    <Rect x={x + 20} y={y - 24} width={22} height={12} rx={2} fill="#E3F2FD" stroke={C.deep} strokeWidth={1.2} />
  </G>
);
const Ground = ({ y }: { y: number }) => (
  <G>
    <Path d={`M0 ${y} q30 -6 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 l0 30 l-360 0 z`} fill="#F3E3B5" />
    {[20, 70, 130, 190, 250, 310].map((x) => <Circle key={x} cx={x} cy={y + 12} r={1.5} fill="#D8C08A" />)}
  </G>
);

/** Walks the drawing and lists every text (labels, dimensions, free texts) with its SVG position. */
export function collectTexts(node: React.ReactNode, out: SvgTextItem[] = []): SvgTextItem[] {
  React.Children.forEach(node, (el) => {
    if (!React.isValidElement(el)) return;
    const p = el.props as Record<string, any>;
    if (el.type === Label) {
      labelLines(p.text, p.px, p.tx, p.max).forEach((l, i) =>
        out.push({ x: p.tx, y: p.ty + i * 14, text: l, fontSize: 12, bold: !!p.bold, color: p.color ?? INK, anchor: 'start' }));
    } else if (el.type === DimV) {
      out.push({ x: p.x - 8, y: (p.y1 + p.y2) / 2 + 4, text: p.text, fontSize: 12, bold: true, color: INK, anchor: 'end' });
    } else if (el.type === DimH) {
      out.push({ x: (p.x1 + p.x2) / 2, y: p.y + 16, text: p.text, fontSize: 12, bold: true, color: INK, anchor: 'middle' });
    } else if (el.type === T) {
      out.push({ x: p.x, y: p.y, text: flatText(p.children), fontSize: p.fontSize ?? 12, bold: !!p.fontWeight && p.fontWeight !== '400', color: p.fill ?? INK, anchor: p.textAnchor ?? 'start' });
    } else if (p?.children) collectTexts(p.children, out);
  });
  return out;
}

function Frame({ h, children }: { h: number; title: string; children: React.ReactNode }) {
  const [w, setW] = useState(0);
  const scale = w / W;
  const texts = collectTexts(children);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ direction: 'ltr', width: '100%', aspectRatio: W / h, backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#DCE6EE', overflow: 'hidden' }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${h}`}>
        {children}
      </Svg>
      {w > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, direction: 'ltr' }}>
          {texts.map((it, i) => {
            const b = textBox(it, W, scale);
            return (
              <Text key={i} allowFontScaling={false}
                style={{ position: 'absolute', left: b.left, top: b.top, width: b.width, fontSize: b.fontSize, lineHeight: b.lineHeight, textAlign: b.textAlign, color: it.color, fontWeight: it.bold ? '700' : '400', includeFontPadding: false }}>
                {it.text}
              </Text>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function draw(id: RigDiagramId, t: Tx, lang: string): { h: number; body: React.ReactNode } {
  const X = 140;
  switch (id) {
    case 'braid_leader':
      return { h: 400, body: (
        <G>
          <Line x1={X} y1={40} x2={X} y2={190} stroke={BRAID} strokeWidth={2} />
          <Path d={`M${X - 5} 186 l10 4 l-10 4 l10 4 l-10 4 l10 4`} fill="none" stroke={INK} strokeWidth={1.4} />
          <Line x1={X} y1={210} x2={X} y2={330} stroke={LINE} strokeWidth={3} />
          <SoftLure x={X - 4} y={346} len={80} />
          <Path d={`M${X} 330 l0 10`} stroke={METAL} strokeWidth={2} />
          <Label text={`${t('rigd.braid')} ${dia(lang, 12, 20)}`} px={X + 2} py={110} tx={200} ty={105} bold />
          <Label text={`${t('rigd.rock_light')} ${dia(lang, 8, 14)}`} px={X + 2} py={140} tx={200} ty={140} />
          <Label text={t('rigd.knot_fg')} px={X + 6} py={198} tx={200} ty={200} bold />
          <Label text={`${t('rigd.fluoro_leader')} ${dia(lang, 25, 50)}`} px={X + 2} py={270} tx={200} ty={265} bold />
          <Label text={t('rigd.lure')} px={X + 40} py={346} tx={250} ty={385} />
        </G>
      ) };
    case 'jighead':
      return { h: 330, body: (
        <G>
          <Line x1={X} y1={40} x2={X} y2={170} stroke={LINE} strokeWidth={2.5} />
          <SoftLure x={X + 6} y={200} len={150} />
          <Circle cx={X} cy={194} r={14} fill={METAL} />
          <Circle cx={X - 4} cy={190} r={3} fill="#FFFFFF" />
          <Path d={`M${X} 180 l0 -10`} stroke={METAL} strokeWidth={2} />
          <Path d={`M${X + 12} 196 l70 0 q8 0 8 -8 l0 -16`} fill="none" stroke={METAL} strokeWidth={1.8} />
          <Label text={t('rigd.jighead_w')} px={X - 12} py={196} tx={30} ty={250} bold />
          <Label text={t('rigd.hook_point')} px={X + 90} py={172} tx={250} ty={110} />
          <Label text={t('rigd.soft_lure')} px={X + 120} py={204} tx={230} ty={255} bold />
          <DimH y={295} x1={X + 6} x2={X + 156} text="2–5 cm (≤ 7 cm)" />
        </G>
      ) };
    case 'texas':
      return { h: 430, body: (
        <G>
          <T x={60} y={50} fontSize={13} fontWeight="800" fill={C.ocean} textAnchor="middle">Texas</T>
          <Line x1={60} y1={60} x2={60} y2={250} stroke={LINE} strokeWidth={2.5} />
          <Rect x={55} y={140} width={10} height={6} rx={2} fill="#E53935" />
          <Path d="M60 160 l-9 26 l18 0 z" fill={LEAD} stroke="#607D8B" />
          <Path d="M54 262 q30 -16 70 -4 q20 6 26 -6" fill="none" stroke="#8E24AA" strokeWidth={11} strokeLinecap="round" />
          <Path d="M60 250 l0 18 q0 10 20 8" fill="none" stroke={METAL} strokeWidth={1.6} strokeDasharray="3 2" />
          <Label text={t('rigd.stopfloat')} px={66} py={143} tx={92} ty={115} max={14} />
          <Label text={t('rigd.bullet_opt')} px={68} py={176} tx={92} ty={172} max={14} />
          <Label text={t('rigd.texas_hook')} px={80} py={266} tx={30} ty={310} bold />
          <T x={250} y={50} fontSize={13} fontWeight="800" fill={C.ocean} textAnchor="middle">Carolina</T>
          <Line x1={250} y1={60} x2={250} y2={170} stroke={LINE} strokeWidth={2.5} />
          <Path d="M250 110 l-9 26 l18 0 z" fill={LEAD} stroke="#607D8B" />
          <Bead x={250} y={146} />
          <Swivel x={250} y={168} />
          <Line x1={250} y1={177} x2={250} y2={360} stroke={LINE} strokeWidth={2} />
          <Path d="M244 372 q30 -16 70 -4 q20 6 26 -6" fill="none" stroke="#8E24AA" strokeWidth={11} strokeLinecap="round" />
          <DimV x={232} y1={180} y2={360} text="40–70 cm" />
          <Label text={t('rigd.bullet')} px={259} py={128} tx={275} ty={110} max={12} />
          <Label text={t('rigd.bead')} px={255} py={146} tx={275} ty={146} max={12} />
          <Label text={t('rigd.swivel')} px={255} py={170} tx={275} ty={178} max={12} />
          <Label text={t('rigd.leader')} px={252} py={290} tx={275} ty={300} max={12} />
        </G>
      ) };
    case 'hardbait':
      return { h: 360, body: (
        <G>
          <Line x1={60} y1={40} x2={60} y2={110} stroke={LINE} strokeWidth={2.5} />
          <Snap x={60} y={110} />
          <Path d="M70 150 q50 -26 150 -6 q14 4 14 12 q0 8 -14 12 q-100 20 -150 -6 z" fill="#4FC3F7" stroke="#0277BD" />
          <Path d="M58 150 l18 -6 l-4 14 z" fill="#B3E5FC" stroke="#0277BD" />
          <Circle cx={90} cy={150} r={3} fill={INK} />
          <Hook x={130} y={168} size={0.7} /><Hook x={200} y={168} size={0.7} />
          <Label text={t('rigd.hardbait')} px={170} py={140} tx={250} ty={90} bold />
          <Label text={t('rigd.jerk_anim')} px={234} py={156} tx={250} ty={200} />
          <Line x1={0} y1={290} x2={360} y2={290} stroke="#90CAF9" strokeWidth={2} strokeDasharray="6 4" />
          <Path d="M90 290 q40 -18 110 -6 q10 2 10 8 q0 6 -10 8 q-70 10 -110 -4 z" fill="#FFB74D" stroke="#E65100" />
          <Path d="M88 284 q-6 6 0 12" fill="none" stroke="#E65100" strokeWidth={2} />
          <Label text={t('rigd.surface')} px={150} py={284} tx={30} ty={240} bold />
          <Label text={t('rigd.surface_when')} px={205} py={290} tx={250} ty={320} />
        </G>
      ) };
    case 'metal_jig':
      return { h: 330, body: (
        <G>
          <T x={60} y={52} fontSize={13} fontWeight="800" fill={C.ocean} textAnchor="middle">A</T>
          <Line x1={60} y1={60} x2={60} y2={110} stroke={LINE} strokeWidth={2.5} />
          <Snap x={60} y={110} />
          <Path d="M60 145 q10 30 6 80 q-2 14 -6 20 q-4 -6 -6 -20 q-4 -50 6 -80 z" fill="#CFD8DC" stroke={METAL} />
          <Hook x={60} y={246} size={0.8} />
          <T x={150} y={52} fontSize={13} fontWeight="800" fill={C.ocean} textAnchor="middle">B</T>
          <Line x1={150} y1={60} x2={150} y2={100} stroke={LINE} strokeWidth={2.5} />
          <Swivel x={150} y={110} />
          <Snap x={150} y={119} />
          <Path d="M150 156 q10 30 6 80 q-2 14 -6 20 q-4 -6 -6 -20 q-4 -50 6 -80 z" fill="#CFD8DC" stroke={METAL} />
          <Hook x={150} y={257} size={0.8} />
          <Label text={'A : ' + t('rigd.snap_simple')} px={66} py={124} tx={205} ty={60} max={19} />
          <Label text={'B : ' + t('rigd.snap_swivel')} px={156} py={112} tx={205} ty={120} max={19} />
          <Label text={t('rigd.jig_w')} px={157} py={200} tx={205} ty={190} bold max={19} />
          <Label text={t('rigd.jig_anim')} px={156} py={240} tx={205} ty={245} max={19} />
        </G>
      ) };
    case 'vertical_jig':
      return { h: 430, body: (
        <G>
          <Boat x={110} y={48} />
          <Line x1={0} y1={62} x2={W} y2={62} stroke="#90CAF9" strokeWidth={2} strokeDasharray="6 4" />
          <Line x1={X} y1={60} x2={X} y2={250} stroke={BRAID} strokeWidth={2} />
          <Circle cx={X} cy={256} r={6} fill="none" stroke={METAL} strokeWidth={2} />
          <Path d={`M${X} 262 q-14 8 -16 30`} fill="none" stroke={INK} strokeWidth={2} />
          <Path d={`M${X} 262 q14 8 16 30`} fill="none" stroke={INK} strokeWidth={2} />
          <Hook x={X - 16} y={292} dir={-1} size={0.8} />
          <Hook x={X + 16} y={292} size={0.8} />
          <Path d={`M${X} 266 q9 40 5 100 q-2 10 -5 14 q-3 -4 -5 -14 q-4 -60 5 -100 z`} fill="#CFD8DC" stroke={METAL} />
          <Path d={`M${X + 48} 300 l0 60 M${X + 42} 308 l6 -10 l6 10 M${X + 42} 352 l6 10 l6 -10`} fill="none" stroke={C.ocean} strokeWidth={2} />
          <Ground y={392} />
          <Path d="M200 392 l12 -18 l14 6 l10 -14 l16 26 z" fill="#8D8D8D" />
          <Label text={t('rigd.vjig')} px={X + 6} py={330} tx={215} ty={330} bold max={18} />
          <Label text={t('rigd.assist_head')} px={X + 22} py={300} tx={215} ty={262} max={18} />
          <Label text={t('rigd.split_ring')} px={X - 6} py={256} tx={16} ty={200} max={16} />
          <Label text={t('rigd.assist_line')} px={X - 14} py={282} tx={16} ty={300} max={16} />
          <Label text={t('rigd.yoyo')} px={X + 50} py={330} tx={215} ty={150} max={18} />
          <T x={262} y={418} fontSize={12} fontWeight="700" fill={INK} textAnchor="middle">{t('rigd.rock_bottom')}</T>
        </G>
      ) };
    case 'slow_jig':
      return { h: 380, body: (
        <G>
          <Line x1={X} y1={40} x2={X} y2={120} stroke={BRAID} strokeWidth={2} />
          <Circle cx={X} cy={126} r={6} fill="none" stroke={METAL} strokeWidth={2} />
          <Path d={`M${X} 132 q-12 6 -14 24`} fill="none" stroke={INK} strokeWidth={2} />
          <Hook x={X - 14} y={156} dir={-1} size={0.8} />
          <Path d={`M${X} 136 q16 30 14 80 q-4 26 -14 34 q-8 -10 -6 -40 q2 -40 6 -74 z`} fill="#B39DDB" stroke="#5E35B1" />
          <Path d={`M${X + 60} 140 q30 30 0 60 q-30 30 0 60 q30 30 0 60`} fill="none" stroke={C.ocean} strokeWidth={1.8} strokeDasharray="5 4" />
          <Path d={`M${X + 54} 312 l6 10 l6 -10`} fill="none" stroke={C.ocean} strokeWidth={2} />
          <Path d={`M${X - 50} 300 l0 -90 M${X - 56} 220 l6 -10 l6 10`} fill="none" stroke={C.ok} strokeWidth={2} />
          <Label text={t('rigd.sjig')} px={X + 12} py={200} tx={215} ty={80} bold max={18} />
          <Label text={t('rigd.flutter')} px={X + 86} py={230} tx={240} ty={250} max={14} />
          <Label text={t('rigd.control')} px={X + 62} py={318} tx={215} ty={345} max={18} />
          <Label text={t('rigd.lift')} px={X - 50} py={250} tx={14} ty={330} max={14} />
        </G>
      ) };
    case 'boat_cast':
      return { h: 360, body: (
        <G>
          <Boat x={20} y={98} />
          <Line x1={0} y1={112} x2={W} y2={112} stroke="#90CAF9" strokeWidth={2} strokeDasharray="6 4" />
          <Path d="M62 70 Q190 -10 310 112" fill="none" stroke={C.ocean} strokeWidth={1.8} strokeDasharray="5 4" />
          <Path d="M302 104 l8 8 l-10 2" fill="none" stroke={C.ocean} strokeWidth={2} />
          <Path d="M310 116 l0 120" fill="none" stroke={C.ocean} strokeWidth={1.8} strokeDasharray="5 4" />
          <Path d="M310 236 l-24 -14 l-24 18 l-24 -14 l-24 18 l-24 -14 l-24 18 l-24 -14 l-30 -60" fill="none" stroke={C.ok} strokeWidth={2} />
          <Path d="M306 238 q4 14 0 26 q-2 4 -4 0 q-4 -14 4 -26 z" fill="#CFD8DC" stroke={METAL} />
          <T x={190} y={66} fontSize={12} fontWeight="700" fill={C.ocean} textAnchor="middle">1 · {t('rigd.cast')}</T>
          <T x={300} y={180} fontSize={12} fontWeight="700" fill={C.ocean} textAnchor="end">2 · {t('rigd.sink')}</T>
          <T x={150} y={270} fontSize={12} fontWeight="700" fill={C.ok} textAnchor="middle">3 · {t('rigd.retrieve')}</T>
          <T x={14} y={305} fontSize={12} fontWeight="700" fill={INK}>{t('rigd.boat_rod')} · {t('rigd.braid')} {dia(lang, 12, 16)}</T>
          <T x={14} y={325} fontSize={12} fill={INK}>{t('rigd.jig_weights')}</T>
        </G>
      ) };
    case 'sliding':
      return { h: 430, body: (
        <G>
          <Ground y={380} />
          <Line x1={X} y1={40} x2={X} y2={230} stroke={LINE} strokeWidth={2.5} />
          <Rect x={X - 4} y={130} width={8} height={18} rx={2} fill={METAL} />
          <Line x1={X} y1={148} x2={X - 40} y2={330} stroke={METAL} strokeWidth={1.4} />
          <Sinker x={X - 40} y={330} />
          <Bead x={X} y={218} />
          <Swivel x={X} y={240} />
          <Path d={`M${X} 249 q0 100 40 125 q60 6 140 6`} fill="none" stroke={LINE} strokeWidth={2} />
          <SoftLure x={X + 168} y={374} len={40} color="#D7A86E" />
          <Hook x={X + 180} y={360} size={0.8} />
          <Label text={t('rigd.main_line')} px={X + 2} py={80} tx={200} ty={70} />
          <Label text={t('rigd.sliding_snap')} px={X + 5} py={139} tx={200} ty={130} bold />
          <Label text={t('rigd.bead')} px={X + 5} py={218} tx={200} ty={205} />
          <Label text={t('rigd.swivel')} px={X + 5} py={240} tx={200} ty={240} />
          <Label text={t('rigd.sinker')} px={X - 50} py={350} tx={20} ty={300} />
          <Label text={t('rigd.hook_2_20')} px={X + 186} py={372} tx={255} ty={300} bold />
          <T x={X + 90} y={416} fontSize={12} fontWeight="700" fill={INK} textAnchor="middle">{t('rigd.leader')} {lenM(lang, '1–1,5 m', '1–1.5')}</T>
        </G>
      ) };
    case 'paternoster':
      return { h: 440, body: (
        <G>
          <Swivel x={X} y={50} />
          <Line x1={X} y1={59} x2={X} y2={370} stroke={LINE} strokeWidth={2.5} />
          {[120, 230].map((y, i) => (
            <G key={y}>
              <Bead x={X} y={y - 14} /><Bead x={X} y={y + 14} />
              <Rect x={X - 6} y={y - 7} width={12} height={14} rx={3} fill={METAL} />
              <Path d={`M${X - 6} ${y} q-50 ${i ? 60 : 30} -${i ? 80 : 55} ${i ? 120 : 70}`} fill="none" stroke={SNOOD} strokeWidth={1.8} />
              <Hook x={X - (i ? 86 : 61)} y={y + (i ? 120 : 70)} dir={-1} />
            </G>
          ))}
          <Snap x={X} y={370} />
          <Sinker x={X} y={402} />
          <Label text={t('rigd.swivel_beads')} px={X + 8} py={120} tx={200} ty={110} bold />
          <Label text={t('rigd.snood_short')} px={X - 40} py={160} tx={20} ty={95} />
          <Label text={t('rigd.snood_long')} px={X - 50} py={300} tx={20} ty={390} />
          <Label text={t('rigd.line_mat')} px={X + 2} py={300} tx={200} ty={300} />
          <Label text={t('rigd.snap_sinker')} px={X + 8} py={385} tx={200} ty={395} />
        </G>
      ) };
    case 'clipots':
      return { h: 440, body: (
        <G>
          <Line x1={X} y1={40} x2={X} y2={350} stroke={LINE} strokeWidth={2.5} />
          {[110, 200].map((y) => (
            <G key={y}>
              <Bead x={X} y={y - 10} />
              <Rect x={X - 5} y={y - 4} width={10} height={10} rx={2} fill={METAL} />
            </G>
          ))}
          <Path d={`M${X} 112 q-30 120 -8 228`} fill="none" stroke={SNOOD} strokeWidth={1.6} />
          <Path d={`M${X} 202 q-50 70 -30 138`} fill="none" stroke={SNOOD} strokeWidth={1.6} />
          <Rect x={X - 4} y={330} width={8} height={14} rx={2} fill={METAL} />
          <Hook x={X - 8} y={340} dir={-1} size={0.8} /><Hook x={X - 30} y={340} dir={-1} size={0.8} />
          <Sinker x={X} y={360} grapnel />
          <Label text={t('rigd.clip')} px={X + 6} py={202} tx={200} ty={190} bold />
          <Label text={t('rigd.clip_hold')} px={X + 4} py={337} tx={200} ty={300} />
          <Label text={`${t('rigd.snood_fluoro')} ${dia(lang, 30, 35)}`} px={X - 20} py={250} tx={20} ty={130} />
          <Label text={t('rigd.grapnel')} px={X + 20} py={395} tx={200} ty={400} bold />
          <T x={200} y={70} fontSize={12} fill={C.danger} fontWeight="700">{t('rigd.no_braid')}</T>
        </G>
      ) };
    case 'self_hooking':
      return { h: 420, body: (
        <G>
          <Ground y={370} />
          <Line x1={X} y1={40} x2={X} y2={210} stroke={LINE} strokeWidth={2.5} />
          <Bead x={X} y={120} />
          <Rect x={X - 6} y={128} width={12} height={20} rx={3} fill={METAL} />
          <Bead x={X} y={156} />
          <Line x1={X} y1={148} x2={X - 50} y2={316} stroke={METAL} strokeWidth={1.4} />
          <Sinker x={X - 50} y={316} />
          <Swivel x={X} y={220} />
          <Path d={`M${X} 229 q10 90 60 126 q40 10 110 10`} fill="none" stroke={LINE} strokeWidth={2} />
          <Hook x={X + 172} y={350} size={0.8} />
          <Label text={t('rigd.slider_beads')} px={X + 8} py={138} tx={200} ty={120} bold />
          <Label text={t('rigd.sinker_swivel')} px={X + 6} py={220} tx={200} ty={215} />
          <Label text={`${t('rigd.fluoro_leader')} ${dia(lang, 30, 35)}`} px={X + 104} py={362} tx={250} ty={290} bold max={15} />
          <Label text={t('rigd.sinker')} px={X - 60} py={336} tx={20} ty={280} />
        </G>
      ) };
    case 'shock_leader':
      return { h: 380, body: (
        <G>
          <Line x1={X} y1={40} x2={X} y2={150} stroke={LINE} strokeWidth={1.4} />
          <Path d={`M${X - 5} 150 l10 4 l-10 4 l10 4 l-10 4`} fill="none" stroke={INK} strokeWidth={1.2} />
          <Path d={`M${X - 0.8} 170 L${X - 3.5} 300 L${X + 3.5} 300 L${X + 0.8} 170 Z`} fill="#26C6DA" />
          <Snap x={X} y={300} />
          <Sinker x={X} y={332} />
          <Label text={`${t('rigd.main_line')} ${dia(lang, 25)} (${t('rigd.beginner')})`} px={X + 2} py={90} tx={200} ty={70} bold />
          <Label text={t('rigd.main_line_min')} px={X + 2} py={120} tx={200} ty={115} />
          <Label text={t('rigd.knot')} px={X + 6} py={160} tx={200} ty={165} />
          <Label text={`${t('rigd.shock_taper')} → ${dia(lang, 57)}`} px={X + 4} py={240} tx={200} ty={225} bold />
          <DimV x={X - 20} y1={170} y2={300} text="≤ 15 m" />
          <Label text={t('rigd.heavy_sinker')} px={X + 10} py={350} tx={200} ty={345} />
        </G>
      ) };
    // --- Guide malin V2 : montages ajoutés avec leurs sources (smart_guide_data.ts) ---
    case 'pulley':
      return { h: 430, body: (
        <G>
          <Ground y={380} />
          <Line x1={X} y1={40} x2={X} y2={150} stroke={LINE} strokeWidth={2.5} />
          <Swivel x={X} y={160} />
          <Line x1={X} y1={169} x2={X} y2={300} stroke={LINE} strokeWidth={1.6} />
          <Snap x={X} y={300} />
          <Sinker x={X} y={332} />
          <Path d={`M${X} 151 q60 20 90 120 q10 60 40 90`} fill="none" stroke={SNOOD} strokeWidth={1.8} />
          <Hook x={X + 130} y={350} size={0.8} />
          <Label text={t('rigd.main_line')} px={X + 2} py={80} tx={200} ty={70} />
          <Label text={t('rigd.pulley_swivel')} px={X - 6} py={160} tx={14} ty={130} bold />
          <Label text={t('rigd.snood')} px={X + 70} py={210} tx={230} ty={190} />
          <Label text={t('rigd.sinker')} px={X - 12} py={350} tx={14} ty={300} />
          <T x={180} y={418} fontSize={12} fontWeight="700" fill={INK} textAnchor="middle">{t('rigd.rock_ground')}</T>
        </G>
      ) };
    case 'high_snood':
      return { h: 430, body: (
        <G>
          <Ground y={380} />
          <Line x1={X} y1={40} x2={X} y2={330} stroke={LINE} strokeWidth={2.5} />
          <Bead x={X} y={176} /><Rect x={X - 6} y={184} width={12} height={14} rx={3} fill={METAL} /><Bead x={X} y={206} />
          <Path d={`M${X + 6} 191 q40 20 60 70`} fill="none" stroke={SNOOD} strokeWidth={1.8} />
          <Hook x={X + 66} y={262} size={0.9} />
          <Snap x={X} y={330} />
          <Sinker x={X} y={360} grapnel />
          <Label text={t('rigd.main_line')} px={X + 2} py={90} tx={200} ty={80} />
          <Label text={t('rigd.swivel_beads')} px={X - 6} py={191} tx={14} ty={160} bold />
          <Label text={t('rigd.bait_above')} px={X + 70} py={280} tx={210} ty={250} bold max={16} />
          <Label text={t('rigd.grapnel_rough')} px={X - 14} py={392} tx={14} ty={300} />
        </G>
      ) };
    case 'float':
      return { h: 430, body: (
        <G>
          <Path d={`M0 110 q30 -10 60 0 t60 0 t60 0 t60 0 t60 0 t60 0`} fill="none" stroke={LINE} strokeWidth={1.4} />
          <Ground y={390} />
          <Line x1={X} y1={30} x2={X} y2={84} stroke={LINE} strokeWidth={1.6} />
          <Rect x={X - 3} y={76} width={6} height={6} rx={1} fill={INK} />
          <Path d={`M${X} 86 q-12 14 -9 30 q4 12 9 12 q5 0 9 -12 q3 -16 -9 -30 z`} fill="#FF7043" stroke="#BF360C" strokeWidth={1} />
          <Line x1={X} y1={128} x2={X} y2={330} stroke={LINE} strokeWidth={1.6} />
          {[180, 196, 212].map((y) => <Circle key={y} cx={X} cy={y} r={4} fill={LEAD} />)}
          <Swivel x={X} y={250} />
          <Hook x={X} y={330} size={0.9} />
          <DimV x={X - 30} y1={350} y2={385} text="≈ 20 cm" />
          <Label text={t('rigd.stopfloat')} px={X + 4} py={79} tx={200} ty={50} />
          <Label text={t('rigd.float')} px={X + 10} py={106} tx={200} ty={100} bold />
          <Label text={t('rigd.shot')} px={X + 6} py={196} tx={200} ty={185} />
          <Label text={t('rigd.leader')} px={X + 4} py={290} tx={200} ty={285} />
          <Label text={t('rigd.depth_set')} px={X + 10} py={360} tx={200} ty={335} bold max={18} />
        </G>
      ) };
    case 'egi':
      return { h: 400, body: (
        <G>
          <Line x1={X} y1={30} x2={X} y2={150} stroke={BRAID} strokeWidth={2} />
          <Path d={`M${X - 5} 150 l10 4 l-10 4 l10 4 l-10 4`} fill="none" stroke={INK} strokeWidth={1.2} />
          <Line x1={X} y1={172} x2={X} y2={250} stroke={LINE} strokeWidth={2.5} />
          <Snap x={X} y={250} />
          <G transform={`rotate(25 ${X} 290)`}>
            <Path d={`M${X} 282 q50 -12 90 0 q6 8 0 16 q-40 12 -90 0 z`} fill="#F06292" stroke="#AD1457" strokeWidth={1} />
            <Circle cx={X + 12} cy={288} r={3} fill={INK} />
            {[-8, -4, 0, 4, 8].map((d) => <Line key={d} x1={X + 90} y1={290} x2={X + 102} y2={290 + d * 1.4} stroke={METAL} strokeWidth={1.2} />)}
          </G>
          <Path d={`M60 330 q30 -60 60 0 q30 60 60 0`} fill="none" stroke={C.ocean} strokeWidth={1.4} strokeDasharray="4 4" />
          <Label text={t('rigd.braid')} px={X + 2} py={80} tx={200} ty={70} />
          <Label text={t('rigd.fluoro_leader')} px={X + 2} py={210} tx={200} ty={200} />
          <Label text={t('rigd.egi')} px={X + 40} py={320} tx={220} ty={270} bold max={14} />
          <T x={14} y={380} fontSize={12} fontWeight="700" fill={C.ocean}>{t('rigd.egi_anim')}</T>
        </G>
      ) };
    case 'rotten_bottom':
      return { h: 430, body: (
        <G>
          <Ground y={380} />
          <Line x1={X} y1={40} x2={X} y2={200} stroke={LINE} strokeWidth={2.5} />
          <Swivel x={X} y={210} />
          <Line x1={X} y1={219} x2={X} y2={330} stroke={LINE} strokeWidth={0.8} strokeDasharray="3 2" />
          <Sinker x={X} y={330} />
          <Path d={`M${X} 210 q60 30 80 120 q10 30 40 40`} fill="none" stroke={SNOOD} strokeWidth={1.8} />
          <Hook x={X + 120} y={356} size={0.8} />
          <Label text={t('rigd.main_line')} px={X + 2} py={90} tx={200} ty={80} />
          <Label text={t('rigd.weak_link')} px={X - 2} py={270} tx={14} ty={240} bold max={15} />
          <Label text={t('rigd.snood')} px={X + 72} py={280} tx={230} ty={250} />
          <Label text={t('rigd.sinker')} px={X - 12} py={350} tx={14} ty={330} />
        </G>
      ) };
    case 'trolling':
      return { h: 360, body: (
        <G>
          <Path d={`M0 90 q30 -6 60 0 t60 0 t60 0 t60 0 t60 0 t60 0`} fill="none" stroke={LINE} strokeWidth={1.4} />
          <Boat x={20} y={90} />
          <Line x1={88} y1={72} x2={110} y2={50} stroke={METAL} strokeWidth={2} />
          <Path d={`M110 50 Q200 120 280 230`} fill="none" stroke={LINE} strokeWidth={1.6} />
          <Path d={`M280 230 q15 -6 40 0 l8 -6 l0 14 l-8 -6 q-25 8 -40 0 z`} fill="#26A69A" stroke="#00695C" strokeWidth={1} />
          <Ground y={320} />
          <DimV x={300} y1={240} y2={318} text="2–5 m" />
          <T x={14} y={130} fontSize={12} fontWeight="700" fill={INK}>→ {t('rigd.troll_speed')}</T>
          <Label text={t('rigd.troll_depth')} px={280} py={230} tx={20} ty={200} bold max={22} />
        </G>
      ) };
  }
}

export function RigDiagram({ id, title }: { id: RigDiagramId; title: string }) {
  const { t, lang } = useApp();
  const { h, body } = draw(id, t, lang);
  return (
    <View style={{ marginTop: 8 }} accessible accessibilityLabel={`${t('rigd.schema')} : ${title}`}>
      <Frame h={h} title={title}>{body}</Frame>
      <Text style={{ fontSize: 11, color: '#5B6B7B', marginTop: 2 }}>{t('rigd.not_to_scale')}</Text>
    </View>
  );
}
