import React, { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import {
  baseLang, compass, daySummaries, formatLocalDate, weekComparison, weekSlots, WEEK_ACTIVITIES,
  type DaySummary, type Period, type RiskLevel, type SlotIndicators, type WeekActivity,
} from '@bhar/core';
import { Card, Chip, ChipRow, ErrorBox, Gap, H2, LIGHT, Loading, MoreInfo, Muted, riskLight, Row, Screen, SourceNote, Txt } from '@/components/ui';
import { ForecastTable } from '@/components/ForecastTable';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { C, S } from '@/lib/theme';

const ICON: Record<WeekActivity, string> = { rock_fishing: '🪨', boat: '🚤', diving: '🤿', swimming: '🏊' };
const n = (v: number | null | undefined, d = 0) => (v == null ? '—' : v.toFixed(d));

function Dot({ level }: { level: RiskLevel | null }) {
  const l = LIGHT[riskLight(level ?? 'unknown')];
  return <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: l.fg, borderWidth: 2, borderColor: l.bg }} />;
}

function Line({ icon, label, value, note }: { icon: string; label: string; value: string; note?: string }) {
  return (
    <View style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.lineSoft }}>
      <Row style={{ gap: S.sm, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <Text style={{ fontSize: 18, width: 24, textAlign: 'center' }}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '700' }}>{label}</Txt>
          {note ? <Muted style={{ fontSize: 12 }}>{note}</Muted> : null}
        </View>
        <Txt style={{ fontWeight: '900', color: C.deep, maxWidth: '50%', textAlign: 'right' }}>{value}</Txt>
      </Row>
    </View>
  );
}

/**
 * "Semaine en mer": the 7-day marine indicators of week.ts, for any day and any forecast hour.
 * Every value is a forecast or a labelled calculation; difficulty = safety engine level.
 */
export default function Week() {
  const { t, lang, place, technique } = useApp();
  const params = useLocalSearchParams<{ ts?: string }>();
  // 3 past days: the water-clarity estimate needs the last 72 h of waves
  const { data, error, loading, reload } = useForecast(place.lat, place.lon, 7, 3);
  const [now] = useState(() => Date.now());
  const slots = useMemo(() => (data ? weekSlots(data, now) : []), [data, now]);
  const ctx = useMemo(() => ({ lat: place.lat, lon: place.lon, utcOffsetSeconds: data?.utcOffsetSeconds ?? 0 }), [place, data]);
  const days = useMemo(() => (data ? daySummaries(data, technique, ctx, now, {}, slots) : []), [data, technique, ctx, now, slots]);
  const cmp = useMemo(() => weekComparison(slots, days, now), [slots, days, now]);

  const initial = useMemo(() => {
    if (!slots.length) return null;
    const want = params.ts ? Number(params.ts) : now;
    return slots.reduce((b, s) => (Math.abs(s.ts - want) < Math.abs(b.ts - want) ? s : b), slots[0]).index;
  }, [slots, params.ts, now]);
  const [sel, setSel] = useState<number | null>(null);
  const [step, setStep] = useState<1 | 3>(3);
  const selIdx = sel ?? initial;
  const slot = slots.find((s) => s.index === selIdx) ?? null;
  const date = slot?.time.slice(0, 10) ?? days[0]?.date;
  const day = days.find((d) => d.date === date) ?? null;
  const daySlots = slots.filter((s) => s.time.startsWith(date ?? '~'));

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!data) return <Screen><ErrorBox message={error ?? t('common.offline_data')} onRetry={reload} /></Screen>;

  const dayName = (d: string, k: number) => (k === 0 ? t('common.today') : k === 1 ? t('common.tomorrow') : formatLocalDate(d, lang));
  const conf = (c: string) => t('week.conf.' + c);
  const period = (p: Period) => `${formatLocalDate(p.startTime.slice(0, 10), lang)} ${p.startTime.slice(11, 16)}–${String((Number(p.endTime.slice(11, 13)) + 1) % 24).padStart(2, '0')}:00 (${p.hours} h)`;
  const fetched = data.provenance[0]?.fetchedAt ? new Date(data.provenance[0].fetchedAt) : null;
  const pickDay = (d: DaySummary) => {
    const ss = slots.filter((s) => s.time.startsWith(d.date));
    const target = ss.find((s) => s.ts >= now - 3600000 && s.time.slice(11, 13) >= '06') ?? ss.find((s) => s.time.slice(11, 13) === '12') ?? ss[0];
    if (target) setSel(target.index);
  };

  return (
    <Screen title={`🧭 ${place.name[baseLang(lang)]}`} refreshing={loading} onRefresh={reload}>
      {fetched ? <Muted>{t('week.updated', { time: fetched.toLocaleString() })}</Muted> : null}
      <Muted style={{ color: C.riskModerate }}>{t('week.not_safe')}</Muted>

      {/* 1. day */}
      <Muted style={{ marginTop: S.sm, fontWeight: '700' }}>{t('week.pick_day')}</Muted>
      <ChipRow>
        {days.map((d, k) => (
          <Chip key={d.date} label={`${dayName(d.date, k)}`} active={d.date === date} onPress={() => pickDay(d)} />
        ))}
      </ChipRow>
      {/* 2. hour (source resolution: hourly) */}
      <Muted style={{ fontWeight: '700' }}>{t('week.pick_time')}</Muted>
      <ChipRow>
        {daySlots.map((s) => (
          <Chip key={s.index} label={s.time.slice(11, 16)} active={s.index === selIdx} onPress={() => setSel(s.index)} />
        ))}
      </ChipRow>

      {slot ? <SlotCard s={slot} /> : null}
      {day ? <DayCard d={day} /> : null}

      {/* 3. table */}
      <Gap h={S.md} />
      <H2>📊 {t('home.hourly')}</H2>
      <ChipRow>
        <Chip label={t('table.step3')} active={step === 3} onPress={() => setStep(3)} />
        <Chip label={t('table.step1')} active={step === 1} onPress={() => setStep(1)} />
      </ChipRow>
      <Muted style={{ fontSize: 12 }}>{t('week.tap_hint')}</Muted>
      <ForecastTable
        f={data} lat={place.lat} lon={place.lon} technique={technique} intel
        stepH={step}
        fromIndex={step === 1 ? (daySlots[0]?.index ?? 0) : (slots.find((s) => s.ts + 3600000 > now)?.index ?? 0)}
        maxCols={step === 1 ? 24 : undefined}
        onSelect={setSel} selected={selIdx ?? undefined}
      />

      {/* 4. weekly comparison */}
      <Card style={{ marginTop: S.md }}>
        <H2>📈 {t('week.compare')}</H2>
        {WEEK_ACTIVITIES.map((a) => (
          <View key={a} style={{ marginTop: S.sm }}>
            <Txt style={{ fontWeight: '800' }}>{ICON[a]} {t('week.act.' + a)}</Txt>
            <Muted style={{ fontSize: 13 }}>{t('week.least')} :</Muted>
            {cmp.activities[a].least.length ? cmp.activities[a].least.map((p) => (
              <Row key={p.startTs} style={{ gap: 6 }}><Dot level={p.level} /><Txt style={{ fontSize: 14 }}>{period(p)} · {t('risk.' + p.level)}</Txt></Row>
            )) : <Muted style={{ fontSize: 13 }}>{t('week.none')}</Muted>}
            <Muted style={{ fontSize: 13 }}>{t('week.most')} :</Muted>
            {cmp.activities[a].most.length ? cmp.activities[a].most.map((p) => (
              <Row key={p.startTs} style={{ gap: 6 }}><Dot level={p.level} /><Txt style={{ fontSize: 14 }}>{period(p)} · {t('risk.' + p.level)}</Txt></Row>
            )) : <Muted style={{ fontSize: 13 }}>{t('week.none')}</Muted>}
          </View>
        ))}
        <Txt style={{ fontWeight: '800', marginTop: S.md }}>{t('week.trend')}</Txt>
        {cmp.trend.map((d, k) => {
          const prev = cmp.trend[k - 1];
          const arrow = (a: number | null, b: number | null | undefined) => (a == null || b == null ? '' : a > b ? ' ↑' : a < b ? ' ↓' : ' =');
          return (
            <Muted key={d.date} style={{ fontSize: 13 }}>
              {dayName(d.date, k)} · 🌊 {n(d.waveMax, 1)} m{arrow(d.waveMax, prev?.waveMax)} · 💨 {n(d.windMax)} km/h{arrow(d.windMax, prev?.windMax)} · 🌀 {n(d.currentMax, 1)} km/h{arrow(d.currentMax, prev?.currentMax)}
            </Muted>
          );
        })}
        <Txt style={{ fontWeight: '800', marginTop: S.md }}>{t('week.insufficient_periods')}</Txt>
        {cmp.insufficient.length ? cmp.insufficient.map((p) => <Muted key={p.startTs} style={{ fontSize: 13 }}>⚪ {period(p)}</Muted>) : <Muted style={{ fontSize: 13 }}>{t('week.none')}</Muted>}
      </Card>

      <Card style={{ marginTop: S.md }}>
        <MoreInfo text={t('week.calc_note')}>
          <Muted>{t('week.swim_note')}</Muted>
          <Muted>{t('week.surf_note')}</Muted>
          <Muted>{t('week.visibility')}</Muted>
        </MoreInfo>
      </Card>
      <SourceNote provenance={data.provenance} />
    </Screen>
  );
}

function SlotCard({ s }: { s: SlotIndicators }) {
  const { t, lang } = useApp();
  const horizon = s.leadHours < 0 ? t('week.past') : t('week.horizon', { h: s.leadHours, c: t('week.conf.' + s.confidence) });
  return (
    <Card style={{ marginTop: S.sm }}>
      <H2>{t('week.slot_title', { time: `${formatLocalDate(s.time.slice(0, 10), lang)} ${s.time.slice(11, 16)}` })}</H2>
      <Muted>{horizon}</Muted>
      {s.insufficient ? <Txt style={{ color: C.danger, marginTop: S.xs }}>⚪ {t('week.insufficient')}</Txt> : null}

      <Txt style={{ fontWeight: '800', marginTop: S.sm }}>{t('week.difficulty')}</Txt>
      {WEEK_ACTIVITIES.map((a) => {
        const r = s.reasons[a];
        return (
          <View key={a} style={{ paddingVertical: 4 }}>
            <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
              <Text style={{ fontSize: 18 }}>{ICON[a]}</Text>
              <Txt style={{ flex: 1 }}>{t('week.act.' + a)}</Txt>
              <Dot level={s.difficulty[a]} />
              <Txt style={{ fontWeight: '800', minWidth: 90 }}>{t('risk.' + s.difficulty[a])}</Txt>
            </Row>
            {r ? <Muted style={{ fontSize: 12, marginLeft: 30 }}>{t(r.messageKey, r.params)}</Muted> : null}
          </View>
        );
      })}

      <Gap h={S.sm} />
      <Line icon="🌊" label={t('row.waves').replace(/\s*(m|م)$/u, '')} value={`${n(s.waveHeight, 1)} m · ${n(s.wavePeriod)} s`} />
      <Line icon="⚡" label={t('week.energy')} value={`${n(s.waveEnergy, 1)}`} note={t('week.energy_unit')} />
      <Line icon="📏" label={t('week.wavelength')} value={`${n(s.wavelength)} m`} />
      <Line icon="📐" label={t('week.steepness')} value={s.steepness ? `1/${Math.round(1 / s.steepness)}` : '—'} />
      <Line icon="💨" label={t('week.wind')} value={`${n(s.windSpeed)} / ${n(s.windGusts)} km/h ${compass(s.windDirection, lang)}`} />
      <Line icon="🌀" label={t('week.current_surface')} value={`${n(s.currentSpeed, 1)} km/h ${s.currentDirection != null ? '→ ' + compass(s.currentDirection, lang) : ''}`} />
      <Line icon="⬇️" label={t('week.current_sub')} value={t('common.na')} note={t('week.current_sub_na')} />
      <Line icon="💧" label={t('week.clarity')} value={t('clarity.level.' + s.clarity.level)} note={s.clarity.level !== 'unavailable' ? t('clarity.confidence.' + s.clarity.confidence) : undefined} />
      <Line icon="🏖️" label={t('week.resuspension')} value={t('week.resusp.' + s.resuspension)} />
      <Line icon="🏄" label={t('week.surf')} value={`${n(s.surf.swellHeight, 1)} m · ${n(s.surf.swellPeriod)} s · ${compass(s.surf.swellDirection, lang)}`} note={t('week.surf_note')} />
      <Line icon="👁️" label={t('week.visibility_label')} value={t('common.na')} note={t('week.visibility')} />
      {s.missing.length ? <Muted style={{ fontSize: 12, marginTop: S.xs }}>{t('week.missing', { list: s.missing.map((k) => t('week.var.' + k)).join(', ') })}</Muted> : null}
    </Card>
  );
}

function DayCard({ d }: { d: DaySummary }) {
  const { t, lang, technique } = useApp();
  const range = (a: { best: RiskLevel | null; worst: RiskLevel | null; unknownSlots: number }) =>
    a.best === null ? t('risk.unknown') : a.best === a.worst ? t('risk.' + a.best) : `${t('risk.' + a.best)} → ${t('risk.' + a.worst)}`;
  return (
    <Card style={{ marginTop: S.md }}>
      <H2>📅 {t('week.day_summary')} · {formatLocalDate(d.date, lang)}</H2>
      <Muted>{t('week.coverage', { n: d.dataSlots, t: d.slots })} · {t('week.conf_label')} {t('week.conf.' + d.confidence)}</Muted>
      <Row style={{ gap: S.sm, marginTop: S.sm, flexWrap: 'nowrap' }}>
        <Dot level={d.general.worst} />
        <Txt style={{ fontWeight: '800', flex: 1 }}>{t('week.general')} : {range(d.general)}</Txt>
      </Row>
      <Muted>{t('week.waves_range', { min: n(d.waveMin, 1), max: n(d.waveMax, 1), p: n(d.periodMax) })}</Muted>
      <Muted>{t('week.wind_max', { w: n(d.windMax), g: n(d.gustMax) })}</Muted>
      <Muted>{t('week.current_max', { c: n(d.currentMax, 1) })}</Muted>
      <Muted>⚡ {t('week.energy')} max : {n(d.energyMax, 1)} kW/m</Muted>

      <Txt style={{ fontWeight: '800', marginTop: S.sm }}>{t('week.difficulty')}</Txt>
      {WEEK_ACTIVITIES.map((a) => (
        <Row key={a} style={{ gap: S.sm, flexWrap: 'nowrap', paddingVertical: 2 }}>
          <Text style={{ fontSize: 16 }}>{ICON[a]}</Text>
          <Txt style={{ flex: 1, fontSize: 14 }}>{t('week.act.' + a)}</Txt>
          <Dot level={d.activities[a].worst} />
          <Txt style={{ fontSize: 14, fontWeight: '700' }}>{range(d.activities[a])}</Txt>
        </Row>
      ))}

      <Txt style={{ fontWeight: '800', marginTop: S.sm }}>🎣 {t('week.fishing_windows')} ({t('tech.' + technique)})</Txt>
      {d.fishingWindows.length ? d.fishingWindows.map((w) => (
        <Muted key={w.start}>🟢 {w.startTime.slice(11, 16)}–{String((Number(w.endTime.slice(11, 13)) + 1) % 24).padStart(2, '0')}:00 · {w.avgScore}/100</Muted>
      )) : <Muted>{t('week.no_windows')}</Muted>}

      <Muted style={{ marginTop: S.sm }}>💧 {t('week.clarity')} : {t('clarity.level.' + d.clarity)}{d.clarity !== 'unavailable' ? ` · ${t('clarity.confidence.' + d.clarityConfidence)}` : ''}</Muted>
      <Muted>👁️ {t('week.visibility')}</Muted>
      <Muted>🏄 {t('week.surf')} : {n(d.surf.swellMax, 1)} m · {n(d.surf.periodAtMax)} s · {compass(d.surf.directionAtMax, lang)}</Muted>

      <Txt style={{ fontWeight: '800', marginTop: S.sm }}>⚠️ {t('week.warnings')}</Txt>
      {d.warnings.length ? d.warnings.map((w) => <Muted key={w.key} style={{ color: C.danger }}>• {t(w.messageKey, w.params)}</Muted>) : <Muted>{t('week.no_warnings')}</Muted>}
    </Card>
  );
}
