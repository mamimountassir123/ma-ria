import React, { useMemo, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import {
  analyzeTide, assessActivity, assessSafety, baseLang, compass, currentHourIndex, findWindows, fmt, formatLocalDate, formatLocalDateTime,
  riskRank, weatherLabel, TECHNIQUES, type MarineForecast, type RiskLevel,
} from '@bhar/core';
import {
  ActionTile, Badge, Button, Card, Chip, ChipRow, ErrorBox, Gap, H2, LanguagePicker, LIGHT, Loading, MoreInfo, Muted, riskLight, Row, SafetyLight,
  IconTile, Screen, Section, SourceNote, Stat, Txt,
} from '@/components/ui';
import { Arrow, LineChart } from '@/components/charts';
import { ForecastTable } from '@/components/ForecastTable';
import { FeedingCard } from '@/components/Feeding';
import { SeaStateCard } from '@/components/TideCard';
import { PlacePicker } from '@/components/PlacePicker';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { activityColor, C, riskColor, S, weatherIcon } from '@/lib/theme';

export default function Home() {
  const { t, place } = useApp();
  const [showLang, setShowLang] = useState(false);
  const { data, error, loading, reload } = useForecast(place.lat, place.lon);

  return (
    <Screen refreshing={loading} onRefresh={reload}>
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <Row style={{ gap: S.sm, flexWrap: 'nowrap', flexShrink: 1 }}>
          <Image source={require('../../../assets/images/logo.png')} style={{ width: 48, height: 48 }} accessibilityIgnoresInvertColors />
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 28, fontWeight: '900', color: C.deep }}>{t('app.name')}</Text>
            <Muted>{t('app.slogan')}</Muted>
          </View>
        </Row>
        <Row style={{ gap: 2, flexWrap: 'nowrap' }}>
          <Pressable onPress={() => setShowLang(!showLang)} accessibilityRole="button" accessibilityLabel={t('lang.title')} style={{ padding: S.sm }}>
            <Text style={{ fontSize: 26 }}>🌐</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('alerts.in_app')} style={{ padding: S.sm }}>
            <Text style={{ fontSize: 26 }}>🔔</Text>
          </Pressable>
        </Row>
      </Row>
      {showLang ? <View style={{ marginBottom: S.md }}><LanguagePicker /></View> : null}
      <PlacePicker />
      <Gap />
      {loading && !data ? <Loading /> : null}
      {error && !data ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data ? <HomeContent f={data} /> : <QuickActions />}
    </Screen>
  );
}

function QuickActions() {
  const { t } = useApp();
  const go = (h: Href) => () => router.push(h);
  return (
    <Section title={t('home.quick')}>
      <Row style={{ marginHorizontal: -4 }}>
        <ActionTile icon="🎣" label={t('tile.fishing')} onPress={go('/fishing')} />
        <ActionTile icon="🤿" label={t('tile.diving')} onPress={go('/diving')} />
        <ActionTile icon="🌴" label={t('tile.leisure')} onPress={go('/leisure')} />
        <ActionTile icon="⏰" label={t('tile.hourly')} onPress={go('/hourly')} />
        <ActionTile icon="🗺️" label={t('tile.map')} onPress={go('/map')} />
        <ActionTile icon="🐟" label={t('tile.species')} onPress={go('/species')} />
        <ActionTile icon="📅" label={t('tile.calendar')} onPress={go('/calendar')} />
        <ActionTile icon="🔔" label={t('tile.alerts')} onPress={go('/alerts')} />
        <ActionTile icon="💬" label={t('tile.assistant')} onPress={go('/assistant')} />
      </Row>
    </Section>
  );
}

function HomeContent({ f }: { f: MarineForecast }) {
  const { t, lang, place, technique, setTechnique } = useApp();
  const [advanced, setAdvanced] = useState(false);
  const i = currentHourIndex(f.hours);
  const h = f.hours[i];
  const ctx = { lat: place.lat, lon: place.lon, utcOffsetSeconds: f.utcOffsetSeconds };
  const now = Date.now();

  const computed = useMemo(() => {
    const act = assessActivity(f.hours, i, technique, ctx);
    const dive = assessSafety(f.hours, i, 'diving');
    const tide = analyzeTide(f.hours, now, f.utcOffsetSeconds, f.provenance[0] ?? null);
    const windows = findWindows(f.hours, technique, ctx, now, 2, 1);
    // worst risk in the next 24 h for the selected technique
    let worst: { level: RiskLevel; idx: number } = { level: 'low', idx: i };
    for (let k = i; k < Math.min(f.hours.length, i + 24); k++) {
      const s = assessSafety(f.hours, k, technique);
      if (riskRank(s.level) > riskRank(worst.level)) worst = { level: s.level, idx: k };
    }
    const worstSafety = assessSafety(f.hours, worst.idx, technique);
    const days = Array.from(new Set(f.hours.map((x) => x.time.slice(0, 10)))).slice(0, 7).map((d) => {
      const hs = f.hours.map((x, k) => ({ x, k })).filter(({ x }) => x.time.startsWith(d));
      const w = hs.map(({ x }) => x.waveHeight).filter((v): v is number => v !== null);
      const wi = hs.map(({ x }) => x.windSpeed).filter((v): v is number => v !== null);
      let r: RiskLevel = 'unknown';
      for (const { k } of hs) { const s = assessSafety(f.hours, k, technique).level; if (riskRank(s) > riskRank(r)) r = s; }
      return { d, wmin: w.length ? Math.min(...w) : null, wmax: w.length ? Math.max(...w) : null, wind: wi.length ? Math.max(...wi) : null, risk: r };
    });
    return { act, dive, tide, windows, worst, worstSafety, days };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, i, technique]);

  if (!h) return <ErrorBox message={t('common.na')} />;
  const { act, dive, tide, windows, worst, worstSafety, days } = computed;
  const today = h.time.slice(0, 10);
  const curve = f.hours.filter((x) => x.time.startsWith(today)).map((x) => ({ x: x.time.slice(11, 13) + 'h', y: x.seaLevel }));
  const nowFactors = act.safety.factors.filter((x) => x.impact >= 1).sort((a, b) => b.impact - a.impact);
  const level = act.safety.level;
  const worsens = riskRank(worst.level) > riskRank(act.safety.level) && worst.idx !== i;

  return (
    <View>
      {/* 1. Risk on one line (safety first, details on demand) */}
      <RiskBar level={level} technique={technique} onTechnique={setTechnique} waveHeight={h.waveHeight}
        worsens={worsens ? { level: worst.level, time: formatLocalDateTime(f.hours[worst.idx].time, lang) } : null}>
        {nowFactors.length
          ? [...nowFactors.filter((x) => x.key !== 'combination'), ...nowFactors.filter((x) => x.key === 'combination')].map((x, k) => <Txt key={k}>• {t(x.messageKey, x.params)}</Txt>)
          : <Txt>{t('home.no_factor')}</Txt>}
        {worsens ? worstSafety.factors.filter((x) => x.impact >= 1).map((x, k) => (
          <Txt key={'w' + k} style={{ color: C.riskHigh }}>⏱ {t(x.messageKey, x.params)}</Txt>
        )) : null}
        {act.recommendation === 'not_recommended' ? <Txt style={{ fontWeight: '700' }}>{t('reco.safety_wins')}</Txt> : null}
        <Txt>{t('help.risk_scale')}</Txt>
      </RiskBar>

      {/* 2. The sea now: 4 big numbers + one weather line */}
      <Row style={{ marginTop: S.sm, marginHorizontal: -3, flexWrap: 'nowrap', alignItems: 'stretch' }}>
        <IconTile icon="🌊" label={t('short.waves')} value={fmt(h.waveHeight, 'm', lang)} />
        <IconTile icon="💨" label={t('short.wind')} value={fmt(h.windSpeed, '', lang, 0)}
          sub={h.windGusts != null ? `km/h · 🌬️${Math.round(h.windGusts)}` : 'km/h'} />
        <IconTile icon="🌡️" label={t('short.water')} value={fmt(h.seaTemp, '°', lang)} />
        <IconTile icon="🌙" label={t('short.tide')}
          value={tide.next ? `${tide.next.type === 'high' ? '▲' : '▼'} ${tide.next.time.slice(11, 16)}` : '—'}
          sub={tide.state === 'rising' ? '↗ ' + t('short.rising') : tide.state === 'falling' ? '↘ ' + t('short.falling') : undefined} />
      </Row>
      <Pressable onPress={() => router.push('/weather')} accessibilityRole="button" accessibilityLabel={`${t('weather.open')}: ${weatherLabel(h.weatherCode, lang)}`}>
        <Row style={{ gap: S.md, marginTop: S.sm, paddingVertical: S.sm, paddingHorizontal: S.md, borderRadius: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, flexWrap: 'nowrap' }}>
          <Text style={{ fontSize: 28 }}>{weatherIcon(h.weatherCode)}</Text>
          <Txt style={{ flex: 1, fontWeight: '800' }}>
            🌡 {fmt(h.airTemp, '°', lang, 0)}   🧭 {compass(h.windDirection, lang)}{h.precipitation ? `   🌧 ${h.precipitation.toFixed(1)} mm` : ''}
          </Txt>
          <Text style={{ color: C.muted, fontSize: 20 }}>›</Text>
        </Row>
      </Pressable>

      {/* 3. Colour forecast table: the whole week */}
      <Section title={`📊 ${t('home.forecast_week')}`}>
        <ChipRow>
          <Chip label={t('week.advanced')} active={advanced} onPress={() => setAdvanced(!advanced)} />
        </ChipRow>
        <ForecastTable f={f} lat={place.lat} lon={place.lon} technique={technique} stepH={3} fromIndex={i} intel={advanced}
          onSelect={(k) => router.push(`/week?ts=${f.hours[k].ts}`)} />
        <Muted style={{ marginTop: S.xs }}>{t('table.swipe')} {t('week.tap_hint')}</Muted>
        <Gap h={S.sm} />
        <Button icon="🧭" label={t('week.open')} onPress={() => router.push('/week')} />
        <Gap h={S.sm} />
        <Button kind="secondary" icon="📊" label={t('home.see_all')} onPress={() => router.push('/hourly')} />
      </Section>

      {/* 3b. Sea state: tide now, next high / low, times, curve (independent section) */}
      <SeaStateCard f={f} tide={tide} />

      {/* 4. When fish eat today */}
      <FeedingCard f={f} compact />

      {/* 5. Big picture buttons */}
      <QuickActions />

      {/* 5. Coming days, one colour per day */}
      <Section title={`📅 ${t('home.days')}`}>
        <Card>
          {days.map((d) => (
            <Row key={d.d} style={{ paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.border, gap: S.sm, flexWrap: 'nowrap' }}>
              <Text style={{ fontSize: 26 }} accessibilityLabel={t('risk.' + d.risk)}>{LIGHT[riskLight(d.risk)].emoji}</Text>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '700' }}>{formatLocalDate(d.d, lang)}</Txt>
                <Muted>
                  🌊 {d.wmin !== null ? `${d.wmin.toFixed(1)}–${d.wmax!.toFixed(1)} m` : t('common.na')}   💨 {d.wind !== null ? `${Math.round(d.wind)} km/h` : t('common.na')}
                </Muted>
              </View>
              <Badge label={t('risk.' + d.risk)} {...riskColor(d.risk)} />
            </Row>
          ))}
          <MoreInfo text={t('help.days')} />
        </Card>
      </Section>

      {/* 6. Everything else, for those who want it */}
      <Card style={{ marginTop: S.lg }}>
        <MoreInfo label={t('home.more_details')}>
          <Row>
            <Stat label={t('m.wave_height')} value={fmt(h.waveHeight, 'm', lang)} sub={h.wavePeriod != null ? `${t('m.wave_period')} ${h.wavePeriod.toFixed(0)} s` : undefined} />
            <Stat label={t('m.swell')} value={fmt(h.swellHeight, 'm', lang)} sub={`${compass(h.swellDirection, lang)} · ${h.swellPeriod != null ? h.swellPeriod.toFixed(0) + ' s' : '—'}`} />
            <Stat label={t('m.wind')} value={fmt(h.windSpeed, 'km/h', lang, 0)} sub={`${compass(h.windDirection, lang)} · ${t('m.gusts')} ${h.windGusts != null ? Math.round(h.windGusts) : '—'}`} />
            <Stat label={t('m.current')} value={fmt(h.currentVelocity, 'km/h', lang)} sub={h.currentDirection != null ? `→ ${compass(h.currentDirection, lang)}` : undefined} />
            <Stat label={t('m.pressure')} value={fmt(h.pressure, 'hPa', lang, 0)} />
          </Row>
          <Row style={{ gap: S.md, marginTop: S.sm }}>
            <Row style={{ gap: 4 }}><Arrow deg={h.swellDirection} /><Muted>{t('m.swell_dir')}</Muted></Row>
            <Row style={{ gap: 4 }}><Arrow deg={h.windDirection} color={C.turquoise} /><Muted>{t('m.wind')}</Muted></Row>
            <Row style={{ gap: 4 }}><Arrow deg={h.currentDirection} mode="to" color={C.deep} /><Muted>{t('m.current')}</Muted></Row>
          </Row>

          <Gap />
          <H2>{t('home.activity')}</H2>
          <Row style={{ gap: S.sm, marginTop: S.xs }}>
            <Badge big label={t('activity.' + act.level) + (act.score !== null ? ` · ${act.score}/100` : '')} {...activityColor(act.level)} />
          </Row>
          <Row style={{ gap: S.sm, marginTop: S.sm }}>
            <Txt>{t('home.risk_fishing')} :</Txt><Badge label={t('risk.' + act.safety.level)} {...riskColor(act.safety.level)} />
            <Txt>{t('home.risk_diving')} :</Txt><Badge label={t('risk.' + dive.level)} {...riskColor(dive.level)} />
          </Row>

          <Gap />
          <H2>{t('m.tide')}</H2>
          <Txt style={{ fontWeight: '700' }}>{t(tide.state === 'unknown' ? 'tide.unknown' : `tide.${tide.state}`)}</Txt>
          {tide.next ? (
            <Txt>{t('tide.next')} : {t(tide.next.type === 'high' ? 'tide.high' : 'tide.low')} {formatLocalDateTime(tide.next.time, lang).split(', ')[1]} ({tide.next.height.toFixed(2)} m)</Txt>
          ) : null}
          {tide.range !== null ? <Muted>{t('tide.range')} ≈ {tide.range.toFixed(2)} m</Muted> : null}
          <Row style={{ gap: S.sm, marginTop: S.xs }}>
            {tide.events.filter((e) => e.time.startsWith(today)).map((e) => (
              <Badge key={e.ts} label={`${e.type === 'high' ? '▲' : '▼'} ${e.time.slice(11, 16)} · ${e.height.toFixed(2)} m`} fg={C.deep} bg={C.foam} />
            ))}
          </Row>
          <Muted style={{ fontSize: 13, marginTop: S.sm }}>{t('tide.chart')}</Muted>
          <LineChart points={curve} />
          <Muted style={{ fontSize: 12 }}>{t('tide.not_waves')} {t('tide.datum')}</Muted>
          <Muted style={{ fontSize: 12 }}>{t('tide.computed')}</Muted>

          <SourceNote provenance={f.provenance} />
          <Muted style={{ fontSize: 12 }}>{t('help.light')}</Muted>
          {f.missingVariables.filter((v) => v !== 'visibility').length ? (
            <Muted style={{ fontSize: 12, color: C.warn }}>{t('common.na')} : {f.missingVariables.filter((v) => v !== 'visibility').join(', ')}</Muted>
          ) : null}
        </MoreInfo>
      </Card>
      <Muted style={{ fontSize: 12, marginTop: S.sm, textAlign: 'center' }}>{t('risk.computed_note')}</Muted>
    </View>
  );
}

/** Thin coloured risk bar: one line (light + level + activity + ⓘ). Reason and help open on demand. */
function RiskBar({ level, technique, onTechnique, waveHeight, worsens, children }: {
  level: RiskLevel; technique: string; onTechnique: (t: (typeof TECHNIQUES)[number]) => void;
  waveHeight: number | null; worsens: { level: RiskLevel; time: string } | null; children: React.ReactNode;
}) {
  const { t, lang } = useApp();
  const [open, setOpen] = useState<'why' | 'activity' | null>(null);
  const c = LIGHT[riskLight(level)];
  return (
    <View style={{ borderRadius: 14, borderWidth: 2, borderColor: c.fg, backgroundColor: c.bg, overflow: 'hidden' }}>
      <Row style={{ flexWrap: 'nowrap', gap: S.sm, paddingVertical: S.sm, paddingHorizontal: S.md }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.fg }} />
        <Text style={{ fontSize: 18, fontWeight: '900', color: c.fg }} numberOfLines={1}>{t('bar.' + level)}</Text>
        <Pressable onPress={() => setOpen(open === 'activity' ? null : 'activity')} accessibilityRole="button" accessibilityLabel={t('home.your_activity')} style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.deep }} numberOfLines={1}>· {t('tech.' + technique)} ▾</Text>
        </Pressable>
        {/* Hauteur des vagues maintenant (donnée du modèle ; « — » si absente) */}
        <View accessible accessibilityLabel={`${t('m.wave_height')} : ${fmt(waveHeight, 'm', lang)}`}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 2, paddingHorizontal: 8, borderRadius: 999, backgroundColor: '#FFFFFFCC' }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: C.deep }} numberOfLines={1}>🌊 {waveHeight !== null ? fmt(waveHeight, 'm', lang) : '—'}</Text>
        </View>
        <Pressable onPress={() => setOpen(open === 'why' ? null : 'why')} accessibilityRole="button" accessibilityLabel={t('home.why')} hitSlop={8}>
          <Text style={{ fontSize: 22, color: C.ocean }}>ⓘ</Text>
        </Pressable>
      </Row>
      {worsens ? (
        <Text style={{ paddingHorizontal: S.md, paddingBottom: S.sm, fontSize: 14, fontWeight: '800', color: LIGHT[riskLight(worsens.level)].fg }}>
          ⏱ {t('bar.' + worsens.level)} · {worsens.time}
        </Text>
      ) : null}
      {open === 'activity' ? (
        <View style={{ paddingHorizontal: S.md, paddingBottom: S.sm }}>
          <ChipRow>{TECHNIQUES.map((x) => <Chip key={x} label={t('tech.' + x)} active={x === technique} onPress={() => { onTechnique(x); setOpen(null); }} />)}</ChipRow>
        </View>
      ) : null}
      {open === 'why' ? <View style={{ paddingHorizontal: S.md, paddingBottom: S.md, gap: 4 }}>{children}</View> : null}
    </View>
  );
}
