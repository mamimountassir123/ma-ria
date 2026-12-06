import React, { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { assessSafety, compass, currentHourIndex, DEFAULT_THRESHOLDS, feedingAt, swellPower, feedingForDay, formatLocalDate, slotIndicators, WEEK_ACTIVITIES, type MarineForecast, type SlotIndicators, type Technique } from '@bhar/core';
import { Arrow } from '@/components/charts';
import { LIGHT, riskLight } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, periodScale, S, waveScale, weatherIcon, windScale } from '@/lib/theme';
import { GestureIsland } from '@/components/GestureIsland';

const COL = 56;
const ROW = 42;
const HEAD = 30;
const LABEL_W = 96;
const NOW_BG = C.nowBg;
const ZEBRA = C.zebra;
const SEL_BG = C.selBg;

const n = (v: number | null | undefined, d = 0) => (v == null ? '—' : v.toFixed(d));

type Col = { i: number; h: MarineForecast['hours'][number]; date: string; risk: ReturnType<typeof assessSafety>['level']; feed: ReturnType<typeof feedingAt>; prevSea: number | null; x: SlotIndicators | null };
type RowDef = {
  key: string; icon: string; label: string; unit?: string; groupEnd?: boolean;
  render: (c: Col) => React.ReactNode; a11y?: (c: Col) => string;
};

/** Coloured value pill (wind, gusts, waves, period). Colours only help reading — they are not safety thresholds. */
function Pill({ text, bg, fg, weight = '600' }: { text: string; bg: string; fg: string; weight?: Weight }) {
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <Text style={[s.pillText, { color: fg, fontWeight: weight }]}>{text}</Text>
    </View>
  );
}

type Weight = '500' | '600' | '800' | '900';
/**
 * Graisse du texte selon le danger de la mer, avec les seuils du moteur de sécurité (safety.ts)
 * pour l'activité choisie : normal → calme, gras → modéré, très gras → élevé ou plus.
 */
const DANGER_WEIGHT: Weight[] = ['500', '800', '900', '900'];
const bandLevel = (v: number | null | undefined, b: { moderate: number; high: number; veryHigh: number }) =>
  v == null ? 0 : v >= b.veryHigh ? 3 : v >= b.high ? 2 : v >= b.moderate ? 1 : 0;

/**
 * Weekly forecast table: one column per time step, one row per variable, horizontally scrollable
 * (snaps on columns). Fixed label column with icon + name + unit, day pills, "now" column
 * highlighted, values shown as soft coloured pills. The risk row comes from the safety engine.
 */
export function ForecastTable({ f, lat, lon, technique, stepH = 3, fromIndex = 0, maxCols, intel = false, showRisk = true, onSelect, selected }: {
  f: MarineForecast; lat: number; lon: number; technique: Technique; stepH?: number; fromIndex?: number; maxCols?: number;
  /** Adds the 7-day marine indicators (energy, wavelength, steepness, current, clarity, difficulty, confidence). */
  intel?: boolean;
  /** false = données seulement, sans la ligne « risque » (écran d'accueil, choix du propriétaire 04/12/2026). */
  showRisk?: boolean;
  /** Tap on a column → index of that hour (details). */
  onSelect?: (index: number) => void;
  selected?: number;
}) {
  const { t, lang } = useApp();
  const th = DEFAULT_THRESHOLDS[technique];
  const nowIdx = currentHourIndex(f.hours);
  const cols = useMemo(() => {
    const feedCache = new Map<string, ReturnType<typeof feedingForDay>>();
    const out: Col[] = [];
    for (let i = fromIndex; i < f.hours.length; i++) {
      const h = f.hours[i];
      const hour = Number(h.time.slice(11, 13));
      if (stepH > 1 && hour % stepH !== 0 && i !== fromIndex) continue;
      const date = h.time.slice(0, 10);
      if (!feedCache.has(date)) feedCache.set(date, feedingForDay(date, lat, lon, f.utcOffsetSeconds));
      out.push({
        i, h, date,
        risk: assessSafety(f.hours, i, technique).level,
        feed: feedingAt(h.ts, feedCache.get(date)!.periods, stepH * 3600000),
        prevSea: f.hours[i - 1]?.seaLevel ?? null,
        x: intel ? slotIndicators(f, i) : null,
      });
      if (maxCols && out.length >= maxCols) break;
    }
    return out;
  }, [f, lat, lon, technique, stepH, fromIndex, maxCols, intel]);

  const label = (k: string) => t(k).replace(/\s*(km\/h|°C|\bm\b|\bs\b|كم\/س|م|ث)$/u, '');
  const dirCell = (deg: number | null, color: string) => (
    <View style={{ alignItems: 'center' }}>
      <Arrow deg={deg} size={16} color={color} />
      {deg != null ? <Text style={s.dirText}>{compass(deg, lang)}</Text> : null}
    </View>
  );

  const rows: RowDef[] = [
    { key: 'sky', icon: '🌤️', label: label('row.weather'), groupEnd: true, render: (c) => <Text style={{ fontSize: 22 }}>{weatherIcon(c.h.weatherCode)}</Text> },
    { key: 'wind', icon: '💨', label: label('row.wind'), unit: 'km/h', render: (c) => <Pill text={n(c.h.windSpeed)} {...windScale(c.h.windSpeed)} weight={DANGER_WEIGHT[bandLevel(c.h.windSpeed, th.wind)]} /> },
    { key: 'gust', icon: '🌬️', label: label('row.gusts'), unit: 'km/h', render: (c) => <Pill text={n(c.h.windGusts)} {...windScale(c.h.windGusts)} weight={DANGER_WEIGHT[bandLevel(c.h.windGusts, th.gusts)]} /> },
    { key: 'wdir', icon: '🧭', label: t('row.wind_dir'), groupEnd: true, render: (c) => dirCell(c.h.windDirection, C.turquoise), a11y: (c) => compass(c.h.windDirection, lang) },
    { key: 'wave', icon: '🌊', label: label('row.waves'), unit: 'm', render: (c) => <Pill text={n(c.h.waveHeight, 1)} {...waveScale(c.h.waveHeight)} weight={DANGER_WEIGHT[bandLevel(c.h.waveHeight, th.waveHeight)]} /> },
    {
      key: 'per', icon: '⏱️', label: label('row.period'), unit: 's',
      // Danger de la période = puissance de la houle (hauteur × période), comme le moteur de sécurité ; houle longue ≥ seuil → au moins gras.
      render: (c) => {
        const lvl = Math.max(bandLevel(swellPower(c.h.waveHeight, c.h.wavePeriod), th.swellPower), c.h.wavePeriod != null && c.h.wavePeriod >= th.longSwellPeriod ? 1 : 0);
        return <Pill text={n(c.h.wavePeriod)} {...periodScale(c.h.wavePeriod)} weight={DANGER_WEIGHT[lvl]} />;
      },
    },
    { key: 'sdir', icon: '↗️', label: t('row.wave_dir'), groupEnd: true, render: (c) => dirCell(c.h.swellDirection ?? c.h.waveDirection, C.ocean), a11y: (c) => compass(c.h.swellDirection ?? c.h.waveDirection, lang) },
    { key: 'water', icon: '💧', label: label('row.water'), unit: '°C', render: (c) => <Text style={[s.val, { color: C.ocean }]}>{n(c.h.seaTemp)}°</Text> },
    { key: 'air', icon: '🌡️', label: label('row.air'), unit: '°C', groupEnd: true, render: (c) => <Text style={[s.val, { color: C.airTemp }]}>{n(c.h.airTemp)}°</Text> },
    {
      key: 'tide', icon: '🌙', label: label('row.tide'), unit: 'm', groupEnd: true,
      render: (c) => {
        const v = c.h.seaLevel;
        const trend = v != null && c.prevSea != null ? (v > c.prevSea ? '▲' : v < c.prevSea ? '▼' : '') : '';
        return (
          <Text style={s.val}>
            {n(v, 1)}{trend ? <Text style={{ fontSize: 10, color: trend === '▲' ? C.ok : C.ocean }}> {trend}</Text> : null}
          </Text>
        );
      },
    },
    {
      key: 'feed', icon: '🐟', label: t('row.feed'),
      render: (c) => (c.feed ? (
        <View style={[s.pill, { backgroundColor: c.feed === 'major' ? C.feedMajor : C.feedMinor }]}>
          <Text style={{ fontSize: 13 }}>{c.feed === 'major' ? '🐟🐟' : '🐟'}</Text>
        </View>
      ) : <Text style={s.empty}>·</Text>),
    },
    {
      key: 'risk', icon: '🚦', label: t('row.risk'),
      render: (c) => {
        const l = LIGHT[riskLight(c.risk)];
        return <View style={[s.riskPill, { backgroundColor: l.bg, borderColor: l.fg }]}><View style={[s.riskDot, { backgroundColor: l.fg }]} /></View>;
      },
      a11y: (c) => t('risk.' + c.risk),
    },
  ];
  if (!showRisk) { const k = rows.findIndex((r) => r.key === 'risk'); if (k >= 0) rows.splice(k, 1); }
  if (intel) {
    const dot = (lvl: string) => {
      const l = LIGHT[riskLight(lvl)];
      return <View style={[s.riskPill, { backgroundColor: l.bg, borderColor: l.fg }]}><View style={[s.riskDot, { backgroundColor: l.fg }]} /></View>;
    };
    const CLAR: Record<string, string> = { good: '🟢', moderate: '🟡', turbid: '🟤', unavailable: '·' };
    const CONF: Record<string, string> = { high: '●●●', medium: '●●○', low: '●○○' };
    rows.push(
      { key: 'energy', icon: '⚡', label: t('week.row.energy'), unit: 'kW/m', render: (c) => <Text style={s.val}>{n(c.x?.waveEnergy, 1)}</Text> },
      { key: 'length', icon: '📏', label: t('week.row.length'), unit: 'm', render: (c) => <Text style={s.val}>{n(c.x?.wavelength)}</Text> },
      { key: 'steep', icon: '📐', label: t('week.row.steep'), unit: 'H/L', groupEnd: true, render: (c) => <Text style={s.small}>{c.x?.steepness ? `1/${Math.round(1 / c.x.steepness)}` : '—'}</Text> },
      { key: 'cur', icon: '🌀', label: t('week.row.current'), unit: 'km/h', render: (c) => <Text style={s.val}>{n(c.x?.currentSpeed, 1)}</Text> },
      { key: 'cdir', icon: '➡️', label: t('week.row.cdir'), groupEnd: true, render: (c) => dirCell(c.x?.currentDirection ?? null, C.deep), a11y: (c) => compass(c.x?.currentDirection ?? null, lang) },
      { key: 'clar', icon: '💧', label: t('week.row.clarity'), groupEnd: true, render: (c) => <Text style={{ fontSize: 15 }}>{CLAR[c.x?.clarity.level ?? 'unavailable']}</Text>, a11y: (c) => t('clarity.level.' + (c.x?.clarity.level ?? 'unavailable')) },
      ...WEEK_ACTIVITIES.map((a, k): RowDef => ({
        key: 'd_' + a, icon: ({ rock_fishing: '🪨', boat: '🚤', diving: '🤿', swimming: '🏊' } as const)[a], label: t('week.act.' + a),
        groupEnd: k === WEEK_ACTIVITIES.length - 1,
        render: (c) => dot(c.x?.difficulty[a] ?? 'unknown'), a11y: (c) => t('risk.' + (c.x?.difficulty[a] ?? 'unknown')),
      })),
      { key: 'conf', icon: '📶', label: t('week.row.conf'), render: (c) => <Text style={s.small}>{CONF[c.x?.confidence ?? 'low']}</Text>, a11y: (c) => t('week.conf.' + (c.x?.confidence ?? 'low')) },
    );
  }

  const days = cols.reduce<{ date: string; n: number }[]>((g, c) => {
    if (g.length && g[g.length - 1].date === c.date) g[g.length - 1].n++;
    else g.push({ date: c.date, n: 1 });
    return g;
  }, []);
  const rowBg = (k: number) => (k % 2 ? ZEBRA : C.card);

  return (
    <View style={[s.card, { direction: 'ltr' }]}>
      {/* fixed label column */}
      <View style={s.labels}>
        <View style={{ height: HEAD }} />
        <View style={[s.label, { height: ROW }, s.groupEnd]}>
          <Text style={s.labelIcon}>🕒</Text>
          <Text style={[s.labelText, { flex: 1 }]} numberOfLines={1}>{t('row.hour')}</Text>
        </View>
        {rows.map((r, k) => (
          <View key={r.key} style={[s.label, { height: ROW, backgroundColor: rowBg(k) }, r.groupEnd && s.groupEnd]} accessible accessibilityLabel={r.label}>
            <Text style={s.labelIcon}>{r.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.labelText} numberOfLines={2}>{r.label}</Text>
              {r.unit ? <Text style={s.unitText}>{r.unit}</Text> : null}
            </View>
          </View>
        ))}
      </View>
      {/* Glisser dans le tableau fait défiler les heures, sans changer d'onglet. */}
      <GestureIsland style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={Platform.OS === 'web'} snapToInterval={COL} decelerationRate="fast">
        <View>
          {/* day pills */}
          <View style={{ flexDirection: 'row', height: HEAD, alignItems: 'center' }}>
            {days.map((g, k) => (
              <View key={g.date} style={[{ width: COL * g.n, paddingHorizontal: 3 }, k > 0 && s.dayStartHead]}>
                <View style={s.dayPill}>
                  <Text style={s.dayText} numberOfLines={1}>{g.n >= 3 ? formatLocalDate(g.date, lang) : g.date.slice(8, 10)}</Text>
                </View>
              </View>
            ))}
          </View>
          {/* hours */}
          <View style={{ flexDirection: 'row' }}>
            {cols.map((c, k) => {
              const isNow = c.i === nowIdx;
              const first = k > 0 && cols[k - 1].date !== c.date;
              return (
                <Pressable key={c.i} disabled={!onSelect} onPress={() => onSelect?.(c.i)} accessibilityRole={onSelect ? 'button' : undefined}
                  style={[s.hourCell, isNow && { backgroundColor: NOW_BG }, c.i === selected && s.selCell, first && s.dayStart]}>
                  <Text style={[s.hourText, isNow && { color: C.ocean }]}>{c.h.time.slice(11, 13)}h</Text>
                  {isNow ? <Text style={s.nowText} numberOfLines={1}>{t('tidec.now')}</Text> : null}
                </Pressable>
              );
            })}
          </View>
          {rows.map((r, rk) => (
            <View key={r.key} style={{ flexDirection: 'row' }}>
              {cols.map((c, k) => {
                const isNow = c.i === nowIdx;
                const first = k > 0 && cols[k - 1].date !== c.date;
                return (
                  <Pressable key={c.i} disabled={!onSelect} onPress={() => onSelect?.(c.i)} accessible={!!r.a11y} accessibilityLabel={r.a11y?.(c)}
                    style={[s.cell, { backgroundColor: c.i === selected ? SEL_BG : isNow ? NOW_BG : rowBg(rk) }, r.groupEnd && s.groupEnd, first && s.dayStart]}>
                    {r.render(c)}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      </GestureIsland>
    </View>
  );
}

/** Colour legend for wind and waves. */
export function ScaleLegend() {
  const { t } = useApp();
  const wind = [5, 12, 20, 28, 35, 43, 52, 63, 75];
  const waves = [0.3, 0.7, 1.2, 1.7, 2.5, 3.5, 4.5, 5.5];
  return (
    <View style={{ gap: S.sm, direction: 'ltr' }}>
      <Text style={s.labelText}>{t('row.wind')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {wind.map((v) => <Pill key={v} text={String(v)} {...windScale(v)} />)}
      </View>
      <Text style={s.labelText}>{t('row.waves')}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {waves.map((v) => <Pill key={v} text={String(v)} {...waveScale(v)} />)}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    flexDirection: 'row', borderRadius: 18, overflow: 'hidden', backgroundColor: C.card,
    borderWidth: 1, borderColor: C.lineSoft,
    shadowColor: '#0B3D6B', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 3,
  },
  labels: { width: LABEL_W, borderRightWidth: 1, borderRightColor: C.lineSoft, backgroundColor: C.card, zIndex: 1 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 },
  labelIcon: { fontSize: 16, width: 20, textAlign: 'center' },
  labelText: { fontSize: 12, lineHeight: 14, fontWeight: '700', color: C.deep },
  unitText: { fontSize: 10, color: C.muted, fontWeight: '600' },
  groupEnd: { borderBottomWidth: 1, borderBottomColor: C.border },
  dayStartHead: { borderLeftWidth: 0 },
  dayPill: { backgroundColor: C.deepBg, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10, alignSelf: 'flex-start' },
  dayText: { color: C.white, fontSize: 12, fontWeight: '800' },
  dayStart: { borderLeftWidth: 2, borderLeftColor: C.lineStrong },
  hourCell: { width: COL, height: ROW, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: C.border },
  hourText: { fontSize: 14, fontWeight: '900', color: C.deep },
  nowText: { fontSize: 9, fontWeight: '800', color: C.ocean },
  cell: { width: COL, height: ROW, alignItems: 'center', justifyContent: 'center' },
  // Valeurs sans lien direct avec le danger (eau, air, marée…) : texte normal.
  val: { fontSize: 14, fontWeight: '500', color: C.text },
  small: { fontSize: 11, fontWeight: '500', color: C.text },
  selCell: { backgroundColor: SEL_BG },
  empty: { color: C.emptyDot, fontSize: 16 },
  pill: { minWidth: 38, height: 26, paddingHorizontal: 6, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  pillText: { fontSize: 13 },
  dirText: { fontSize: 9, fontWeight: '700', color: C.muted, marginTop: 1 },
  riskPill: { width: 30, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  riskDot: { width: 10, height: 10, borderRadius: 5 },
});
