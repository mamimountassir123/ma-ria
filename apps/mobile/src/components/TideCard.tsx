import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type MarineForecast, type TideEvent, type TideInfo } from '@bhar/core';
import { TideCurve } from '@/components/charts';
import { MoreInfo, Muted } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S, themed } from '@/lib/theme';

type T = (k: string, p?: Record<string, string | number>) => string;
const until = (ts: number, t: T) => {
  const min = Math.max(0, Math.round((ts - Date.now()) / 60000));
  return t('tidec.in', { h: Math.floor(min / 60), m: String(min % 60).padStart(2, '0') });
};

function NextTile({ e, high, t }: { e: TideEvent | null; high: boolean; t: T }) {
  return (
    <View style={[s.tile, { backgroundColor: high ? C.tideHigh : C.tideLow }]}>
      <Text style={s.tileLabel}>{high ? '▲' : '▼'} {t(high ? 'seastate.next_high' : 'seastate.next_low')}</Text>
      {e ? (
        <>
          <Text style={s.tileTime}>{e.time.slice(11, 16)}</Text>
          <Text style={s.tileSub}>{e.height.toFixed(2)} m · {until(e.ts, t)}</Text>
        </>
      ) : <Text style={s.tileTime}>—</Text>}
    </View>
  );
}

/**
 * "État de la mer": tide state now (rising / falling, current level), next high and low water,
 * and the curve of the coming hours (with the high / low markers).
 * Everything comes from the modelled sea level (Open-Meteo, computed tide events) — not an
 * official tide table, which the details say.
 */
export function SeaStateCard({ f, tide }: { f: MarineForecast; tide: TideInfo }) {
  const { t } = useApp();
  const now = Date.now();
  const rising = tide.state === 'rising';
  const nextHigh = tide.events.find((e) => e.ts > now && e.type === 'high') ?? null;
  const nextLow = tide.events.find((e) => e.ts > now && e.type === 'low') ?? null;

  // curve: 6 h back → 30 h ahead
  const win = f.hours.filter((x) => x.ts >= now - 6 * 3600000 && x.ts <= now + 30 * 3600000);
  const points = win.map((x) => ({ ts: x.ts, time: x.time, y: x.seaLevel }));
  const cur = f.hours.reduce<(typeof f.hours)[number] | null>((b, x) => (x.ts <= now && (!b || x.ts > b.ts) ? x : b), null);

  return (
    <View style={s.card} accessible={false}>
      <Text style={s.title} accessibilityRole="header">🌊 {t('seastate.title')}</Text>

      {/* 1. Rising / falling now */}
      {tide.state === 'unknown' ? (
        <Text style={[s.status, { color: C.muted }]}>{t('tide.unknown')}</Text>
      ) : (
        <View style={s.statusRow}>
          <View style={[s.badge, { backgroundColor: rising ? C.okBg : C.oceanBg }]}>
            <Text style={[s.badgeArrow, { color: rising ? C.ok : C.ocean }]}>{rising ? '↑' : '↓'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.status, { color: rising ? C.ok : C.ocean }]}>{t(rising ? 'tidec.rising' : 'tidec.falling')}</Text>
            {tide.next ? (
              <Text style={s.statusSub}>{t(tide.next.type === 'high' ? 'tide.high' : 'tide.low')} {tide.next.time.slice(11, 16)} · {until(tide.next.ts, t)}</Text>
            ) : null}
            {cur?.seaLevel != null ? <Text style={s.level}>{t('seastate.level_now', { value: cur.seaLevel.toFixed(2) })}</Text> : null}
          </View>
        </View>
      )}

      {/* 2. Next high / low water */}
      <View style={s.tiles}>
        <NextTile e={nextHigh} high t={t} />
        <NextTile e={nextLow} high={false} t={t} />
      </View>

      {/* 3. Curve */}
      {points.some((p) => p.y !== null) ? (
        <View style={s.curveBox}>
          <Text style={s.section}>{t('seastate.curve')}</Text>
          <TideCurve points={points} events={tide.events} nowTs={now} nowLabel={t('tidec.now')} />
        </View>
      ) : null}

      {/* Tide times list and range removed under the curve (request of 03/12/2026): the curve keeps the
          high / low markers, and "next high / next low" stay above. */}
      <MoreInfo>
        <Muted>{t('help.tide')}</Muted>
        <Muted style={{ fontSize: 12 }}>{t('tide.not_waves')} {t('tide.datum')} {t('tide.computed')}</Muted>
      </MoreInfo>
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  card: {
    marginTop: S.md, padding: S.lg, borderRadius: 18, backgroundColor: C.card, borderWidth: 1, borderColor: C.lineSoft,
    shadowColor: '#0B3D6B', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  title: { fontSize: 18, fontWeight: '900', color: C.deep },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, marginTop: S.md },
  badge: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  badgeArrow: { fontSize: 30, fontWeight: '900', lineHeight: 34 },
  status: { fontSize: 22, fontWeight: '900' },
  statusSub: { fontSize: 15, fontWeight: '700', color: C.deep, marginTop: 2 },
  level: { fontSize: 13, color: C.muted, marginTop: 2 },
  tiles: { flexDirection: 'row', gap: S.sm, marginTop: S.md },
  tile: { flex: 1, borderRadius: R.md, paddingVertical: S.sm, paddingHorizontal: S.md },
  tileLabel: { fontSize: 12, fontWeight: '800', color: C.muted },
  tileTime: { fontSize: 24, fontWeight: '900', color: C.deep, marginTop: 2 },
  tileSub: { fontSize: 12, color: C.muted, fontWeight: '600' },
  curveBox: { marginTop: S.md, borderRadius: R.md, backgroundColor: C.curveBg, paddingTop: S.sm },
  section: { fontSize: 14, fontWeight: '800', color: C.deep, paddingHorizontal: S.sm },
}));
