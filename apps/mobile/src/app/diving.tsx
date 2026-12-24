import React, { useMemo, useState } from 'react';
import { ClarityCard } from '@/components/Clarity';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  assessDiving, clarityDays, compass, currentHourIndex, DEFAULT_CLARITY_CONFIG, diveDayViews, diveConditions, DIVE_KINDS, publicPlacesNear, fmt, formatHM, formatLocalDate,
  getSunTimes, localDayStart, type ClarityLevel, type DiveConditions, type DiveStatus, type TideEvent,
} from '@bhar/core';
import { Reminders, Button, Card, Chip, ChipRow, ErrorBox, LIGHT, Loading, MoreInfo, Muted, riskLight, Row, Screen, Section, SourceNote, Txt, type Light } from '@/components/ui';
import { PlacePicker } from '@/components/PlacePicker';
import { PublicPlaceCard, PublicPlacesNote } from '@/components/PublicPlaces';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { C, R, S, themed } from '@/lib/theme';

const STATUS_LIGHT: Record<DiveStatus, Light> = { green: 'green', orange: 'orange', red: 'red', unknown: 'grey' };
const STATUS_ICON: Record<DiveStatus, string> = { green: '✓', orange: '!', red: '!!', unknown: '?' };

/**
 * Divers' screen (refonte visuelle du 24/12/2026, choix du propriétaire) : jour choisi → statut en
 * couleur + jauge de difficulté, visibilité estimée, vagues / vent / eau, marées. Toutes les valeurs
 * viennent de la prévision ; le statut vient de `diveConditions` (règle du vert + moteur de sécurité).
 * Les explications techniques sont repliées dans « Plus d'infos ». Le rappel du risque reste en bas.
 */
export default function Diving() {
  const { t, lang, place } = useApp();
  // 3 jours d'historique : nécessaires à l'indice de clarté (l'eau met du temps à s'éclaircir).
  const { data, error, loading, reload } = useForecast(place.lat, place.lon, 7, 3);
  const [sel, setSel] = useState(0);
  const [depth, setDepth] = useState(10);
  const clarityByDate = useMemo(() => {
    const m: Record<string, ClarityLevel> = {};
    if (data) for (const d of clarityDays(data.hours, {}, DEFAULT_CLARITY_CONFIG, Date.now(), { userDepthM: depth })) m[d.date] = d.level;
    return m;
  }, [data, depth]);
  const days = useMemo(
    () => (data ? diveDayViews(data.hours, data.utcOffsetSeconds, place.lat, place.lon, clarityByDate, Date.now()) : []),
    [data, place, clarityByDate],
  );

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!data) return <Screen><ErrorBox message={error ?? ''} onRetry={reload} /></Screen>;
  const i = currentHourIndex(data.hours);
  const now = data.hours[i];
  if (!now || !days.length) return <Screen><ErrorBox message={t('common.na')} onRetry={reload} /></Screen>;
  const off = data.utcOffsetSeconds;
  const day = days[Math.min(sel, days.length - 1)];
  const h = data.hours[day.hourIndex];
  const shown = diveConditions(data.hours, day.hourIndex, clarityByDate[day.date] ?? null); // values of the displayed hour
  const dNow = assessDiving(data.hours, i); // bottom reminder: risk now (unchanged)
  const wetsuit = assessDiving(data.hours, day.hourIndex).wetsuitHintMm;
  const sun = getSunTimes(localDayStart(h.ts, off) + 12 * 3600000, place.lat, place.lon);
  const reasons = dNow.safety.factors.filter((x) => x.impact >= 1 && x.key !== 'combination').slice(0, 2).map((x) => t(x.messageKey, x.params)).join(' ');
  const nearDive = publicPlacesNear(place.lat, place.lon, 60, DIVE_KINDS).slice(0, 6);
  const num = (v: number | null, digits: number) => (v === null ? null : v.toFixed(digits));
  const dayLabel = (date: string, k: number) => (k === 0 ? t('common.today') : k === 1 ? t('common.tomorrow') : formatLocalDate(date, lang));

  return (
    <Screen title={`🤿 ${t('dive.title')}`} refreshing={loading} onRefresh={reload}>
      <PlacePicker />

      {/* 1. Day selector — the colour dot is the dive status of the day */}
      <ChipRow>
        {days.map((d, k) => (
          <Chip key={d.date} label={`${LIGHT[STATUS_LIGHT[d.conditions.status]].emoji} ${dayLabel(d.date, k)}`} active={k === sel} onPress={() => setSel(k)} />
        ))}
      </ChipRow>

      {/* 2. Status + difficulty gauge */}
      <StatusCard c={day.conditions} sub={day.isToday ? t('dive.status.now', { time: formatHM(h.ts, off) }) : t('dive.status.day', { time: formatHM(h.ts, off) })} />

      {/* 3. Underwater visibility: computed index (never metres) + divers' observations, separately */}
      <Section title={`👁 ${t('m.visibility')}`}>
        <ClarityCard hours={data.hours} region={place.region} date={day.date} compact depth={depth} onDepth={setDepth} />
      </Section>

      {/* 4. Waves · wind · water */}
      <Row style={{ gap: S.sm, flexWrap: 'nowrap', alignItems: 'stretch', marginTop: S.md }}>
        <Metric icon="🌊" label={t('short.waves')} value={num(shown.waveHeight, 1)} unit="m" sub={shown.period != null ? t('dive.period_s', { value: Math.round(shown.period) }) : undefined}
          warn={shown.blockers.includes('wave') || shown.blockers.includes('period')} />
        <Metric icon="💨" label={t('short.wind')} value={num(h.windSpeed, 0)} unit="km/h" sub={compass(h.windDirection, lang)} arrow={h.windDirection} />
        <Metric icon="🌡️" label={t('short.water')} value={num(h.seaTemp, 1)} unit="°C" sub={wetsuit ? t('dive.wetsuit', { mm: wetsuit }) : undefined} />
      </Row>
      <Muted style={{ marginTop: S.sm }}>
        ↗️ {t('m.current')} {fmt(h.currentVelocity, 'km/h', lang)} · {t('m.gusts')} {fmt(h.windGusts, 'km/h', lang, 0)}
      </Muted>
      <Muted style={{ marginTop: 2 }}>🌅 {formatHM(sun.sunrise, off)}   🌇 {formatHM(sun.sunset, off)}</Muted>

      {/* 5. Tides of the chosen day */}
      <Tides turns={day.tideTurns} off={off} />

      {/* 6. Dive clubs and dive sites nearby (OpenStreetMap) */}
      <Section title={'🐠 ' + t('dive.nearby')}>
        {nearDive.length ? nearDive.map((p) => <PublicPlaceCard key={p.id} p={p} />) : <Muted>{t('dive.nearby_none')}</Muted>}
        {nearDive.length ? <PublicPlacesNote /> : null}
      </Section>

      {/* 7. Community & safety */}
      <Section title={`👥 ${t('dive.community')}`}>
        <Button kind="secondary" icon="📘" label={t('apg.guide_link')} onPress={() => router.push('/apnea')} />
        <View style={{ height: S.sm }} />
        <Button kind="secondary" icon="📍" label={t('leisure.apnea_spots')} onPress={() => router.push('/mesayed?mode=ghtis')} />
        <View style={{ height: S.sm }} />
        <Button kind="secondary" icon="👥" label={t('dive.groups')} onPress={() => router.push('/community')} />
      </Section>

      <Muted>{t('dive.limits')} {t('risk.computed_note')}</Muted>
      <SourceNote provenance={data.provenance} />
      <Reminders lines={[`${t('leisure.apnea_q')} ${LIGHT[riskLight(dNow.safety.level)].emoji} ${t('simple.risk.' + dNow.safety.level)}${reasons ? ' — ' + reasons : ''}`, t('leisure.never_alone'), t('leisure.apnea_safety'), t('dive.spearfishing_reg')]} />
    </Screen>
  );
}

/** Coloured status (green only through the green rule) + 4-step difficulty gauge; the "why" is folded. */
function StatusCard({ c, sub }: { c: DiveConditions; sub: string }) {
  const { t, lang } = useApp();
  const L = LIGHT[STATUS_LIGHT[c.status]];
  const why: string[] = c.blockers.flatMap((b) => {
    if (b === 'wave') return [t('dive.block.wave', { value: fmt(c.waveHeight, '', lang).trim() })];
    if (b === 'period') return [t('dive.block.period', { value: Math.round(c.period ?? 0) })];
    if (b === 'safety') return c.safety.factors.filter((f) => f.impact >= 1 && f.key !== 'combination').map((f) => t(f.messageKey, f.params));
    return [t('dive.block.' + b)];
  });
  if (c.status === 'unknown') why.push(...c.safety.factors.filter((f) => f.impact === 0 && f.key.endsWith('missing')).map((f) => t(f.messageKey, f.params)));
  // Same colours as the status: green · orange · red · red (position tells "very hard").
  const steps = [C.ok, C.riskHigh, C.danger, C.danger];
  return (
    <View style={[ds.status, { borderColor: L.fg, backgroundColor: L.bg }]} accessibilityRole="summary"
      accessibilityLabel={`${t('dive.status.' + c.status)}. ${t('dive.gauge')}: ${c.difficulty === null ? t('dive.diff.na') : t('dive.diff.' + c.difficulty)}`}>
      <Row style={{ gap: S.md, alignItems: 'center', flexWrap: 'nowrap' }}>
        <View style={[ds.badge, { backgroundColor: L.fg }]} accessibilityElementsHidden importantForAccessibility="no">
          <Text style={ds.badgeText}>{STATUS_ICON[c.status]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[ds.statusTitle, { color: L.fg }]}>{t('dive.status.' + c.status)}</Text>
          <Text style={ds.statusSub}>{t('dive.status.sub')}</Text>
        </View>
      </Row>

      <View style={{ marginTop: S.md }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={ds.gaugeLabel}>🤿 {t('dive.gauge')}</Text>
          <Text style={[ds.gaugeValue, { color: c.difficulty === null ? C.unknown : steps[c.difficulty] }]}>
            {c.difficulty === null ? t('dive.diff.na') : t('dive.diff.' + c.difficulty)}
          </Text>
        </Row>
        <Row style={{ gap: 4, marginTop: 6, flexWrap: 'nowrap', alignItems: 'center' }}>
          {steps.map((col, k) => (
            <View key={k} style={[ds.gaugeSeg, { backgroundColor: col, opacity: c.difficulty === k ? 1 : 0.22, height: c.difficulty === k ? 14 : 8 }]} />
          ))}
        </Row>
      </View>

      <Text style={ds.when}>{sub}</Text>
      <MoreInfo>
        <Txt style={{ fontWeight: '800' }}>{t('dive.why')}</Txt>
        {(why.length ? why : [t('dive.block.none')]).map((w, k) => <Txt key={k}>• {w}</Txt>)}
        <Muted style={{ fontSize: 13, marginTop: S.xs }}>{t('dive.green_rule')}</Muted>
      </MoreInfo>
    </View>
  );
}

/** Compact picture card: icon, short label, big value, small detail. */
function Metric({ icon, label, value, unit, sub, arrow, warn }: { icon: string; label: string; value: string | null; unit: string; sub?: string; arrow?: number | null; warn?: boolean }) {
  const { t } = useApp();
  const shownValue = value === null ? t('common.na') : `${value} ${unit}`;
  return (
    <View style={[ds.metric, warn && { borderColor: C.riskHigh }]} accessible accessibilityLabel={`${label}: ${shownValue}${sub ? ', ' + sub : ''}`}>
      <Row style={{ gap: 6, alignItems: 'center', flexWrap: 'nowrap' }}>
        <Text style={{ fontSize: 24 }}>{icon}</Text>
        {arrow != null ? (
          // Wind FROM `arrow`° blows towards arrow + 180°; ➤ points east (90°) at rest.
          <Text style={[ds.arrow, { transform: [{ rotate: `${(arrow + 90) % 360}deg` }] }]}>➤</Text>
        ) : null}
      </Row>
      <Text style={ds.metricLabel} numberOfLines={1}>{label}</Text>
      {value === null ? <Text style={ds.metricNa}>{t('common.na')}</Text> : (
        <Text style={ds.metricValue}>{value}<Text style={ds.metricUnit}> {unit}</Text></Text>
      )}
      {sub ? <Text style={ds.metricSub} numberOfLines={3}>{sub}</Text> : null}
    </View>
  );
}

/** High / low water of the chosen day, with arrows; past turns are dimmed. Computed, not official. */
function Tides({ turns, off }: { turns: TideEvent[]; off: number }) {
  const { t } = useApp();
  return (
    <Card style={{ marginTop: S.md }}>
      <Text style={ds.cardTitle}>🔄 {t('dive.tide_title')}</Text>
      {turns.length ? (
        <Row style={{ gap: S.sm, marginTop: S.sm }}>
          {turns.map((e) => (
            <View key={e.ts} style={[ds.tide, { opacity: e.ts < Date.now() ? 0.45 : 1 }]} accessible accessibilityLabel={`${t(e.type === 'high' ? 'tide.high' : 'tide.low')} ${formatHM(e.ts, off)}`}>
              <Text style={[ds.tideArrow, { color: e.type === 'high' ? C.ocean : C.turquoise }]}>{e.type === 'high' ? '↑' : '↓'}</Text>
              <View>
                <Text style={ds.tideLabel}>{t(e.type === 'high' ? 'tide.high' : 'tide.low')}</Text>
                <Text style={ds.tideTime}>{formatHM(e.ts, off)}</Text>
              </View>
            </View>
          ))}
        </Row>
      ) : <Muted style={{ marginTop: S.sm }}>{t('dive.tide_none')}</Muted>}
      <MoreInfo>
        <Txt>{t('dive.tide_turns_help')}</Txt>
        <Muted style={{ fontSize: 13 }}>{t('tide.computed')}</Muted>
      </MoreInfo>
    </Card>
  );
}

const ds = themed(() => StyleSheet.create({
  status: { marginTop: S.md, borderRadius: R.lg, borderWidth: 2, padding: S.lg },
  badge: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 26, fontWeight: '900', color: '#FFFFFF' },
  statusTitle: { fontSize: 22, fontWeight: '900', lineHeight: 28 },
  statusSub: { fontSize: 13, color: C.muted, marginTop: 2 },
  gaugeLabel: { fontSize: 14, fontWeight: '700', color: C.text },
  gaugeValue: { fontSize: 16, fontWeight: '900' },
  gaugeSeg: { flex: 1, borderRadius: 7 },
  when: { fontSize: 12, color: C.muted, marginTop: S.sm },
  metric: { flex: 1, minWidth: 0, paddingVertical: S.md, paddingHorizontal: S.sm, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border },
  metricLabel: { fontSize: 13, fontWeight: '700', color: C.muted, marginTop: 4 },
  metricValue: { fontSize: 24, fontWeight: '900', color: C.deep, marginTop: 2 },
  metricUnit: { fontSize: 13, fontWeight: '700', color: C.muted },
  metricNa: { fontSize: 14, fontWeight: '700', color: C.unknown, marginTop: 6 },
  metricSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  arrow: { fontSize: 18, color: C.ocean },
  cardTitle: { fontSize: 18, fontWeight: '800', color: C.deep },
  tide: { flexDirection: 'row', alignItems: 'center', gap: S.sm, flexGrow: 1, flexBasis: '45%', paddingVertical: S.sm, paddingHorizontal: S.md, borderRadius: R.md, backgroundColor: C.foam },
  tideArrow: { fontSize: 30, fontWeight: '900' },
  tideLabel: { fontSize: 13, fontWeight: '700', color: C.muted },
  tideTime: { fontSize: 20, fontWeight: '900', color: C.deep },
}));
