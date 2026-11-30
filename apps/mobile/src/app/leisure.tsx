import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { analyzeTide, assessSafety, baseLang, compass, currentHourIndex, fmt, type MarineForecast } from '@bhar/core';
import { Arrow } from '@/components/charts';
import { Button, Card, ErrorBox, H2, Loading, MoreInfo, Muted, riskLight, Row, SafetyLight, Screen, SourceNote, Txt, ValueTile } from '@/components/ui';
import { PlacePicker } from '@/components/PlacePicker';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { C, R, S } from '@/lib/theme';

type Mode = 'apnea' | 'swim' | 'surf';
const ICON: Record<Mode, string> = { apnea: '🤿', swim: '🏊', surf: '🏄' };

/** Leisure: freediving, open-water swimming, surf — live sea data, safety first, nothing invented. */
export default function Leisure() {
  const { t, place } = useApp();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'surf' || params.mode === 'apnea' ? params.mode : 'swim');
  const { data, error, loading, reload } = useForecast(place.lat, place.lon);
  return (
    <Screen title={`🌴 ${t('leisure.title')}`} refreshing={loading} onRefresh={reload}>
      <Muted>{t('leisure.subtitle')}</Muted>
      <Row style={{ gap: S.sm, marginVertical: S.md, flexWrap: 'nowrap' }}>
        {(['swim', 'surf', 'apnea'] as Mode[]).map((m) => (
          <Pressable key={m} onPress={() => setMode(m)} accessibilityRole="tab" accessibilityState={{ selected: mode === m }} style={[s.tab, mode === m && s.tabOn]}>
            <Text style={{ fontSize: 28 }}>{ICON[m]}</Text>
            <Text style={[s.tabText, mode === m && { color: C.white }]} numberOfLines={1}>{t('leisure.' + m)}</Text>
          </Pressable>
        ))}
      </Row>
      <PlacePicker />
      {loading && !data ? <Loading /> : null}
      {error && !data ? <ErrorBox message={error} onRetry={reload} /> : null}
      {data ? <Content f={data} mode={mode} /> : null}
    </Screen>
  );
}

function Content({ f, mode }: { f: MarineForecast; mode: Mode }) {
  const { t, lang, place } = useApp();
  const i = currentHourIndex(f.hours);
  const h = f.hours[i];
  const dive = useMemo(() => assessSafety(f.hours, i, 'diving'), [f, i]);
  const tide = useMemo(() => analyzeTide(f.hours, Date.now(), f.utcOffsetSeconds, f.provenance[0] ?? null), [f]);
  if (!h) return <ErrorBox message={t('common.na')} />;
  const reasons = dive.factors.filter((x) => x.impact >= 1 && x.key !== 'combination').slice(0, 2).map((x) => t(x.messageKey, x.params)).join(' ');
  const name = place.name[baseLang(lang)];

  if (mode === 'surf') {
    const next = f.hours.slice(i, i + 25).filter((_, k) => k % 3 === 0);
    return (
      <View style={{ marginTop: S.md }}>
        <Card>
          <H2>🏄 {t('leisure.surf_now', { place: name })}</H2>
          <Row style={{ marginTop: S.sm, marginHorizontal: -4, alignItems: 'stretch' }}>
            <ValueTile icon="🌊" label={t('m.swell')} value={fmt(h.swellHeight ?? h.waveHeight, 'm', lang)} sub={h.swellPeriod != null ? `${t('m.swell_period')} ${h.swellPeriod.toFixed(0)} s` : undefined} />
            <ValueTile icon="🧭" label={t('m.swell_dir')} value={compass(h.swellDirection, lang)} />
            <ValueTile icon="💨" label={t('m.wind')} value={fmt(h.windSpeed, 'km/h', lang, 0)} sub={compass(h.windDirection, lang)} />
            <ValueTile icon={tide.state === 'rising' ? '⬆️' : tide.state === 'falling' ? '⬇️' : '🌙'} label={t('short.tide')} value={tide.state === 'rising' ? t('short.rising') : tide.state === 'falling' ? t('short.falling') : t('common.na')} />
          </Row>
        </Card>
        <Card>
          <H2>{t('leisure.next_hours')}</H2>
          {next.map((x) => (
            <Row key={x.time} style={{ gap: S.md, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border, flexWrap: 'nowrap' }}>
              <Txt style={{ width: 52, fontWeight: '800' }}>{x.time.slice(11, 16)}</Txt>
              <Txt style={{ flex: 1 }}>🌊 {fmt(x.swellHeight ?? x.waveHeight, 'm', lang)} · {x.swellPeriod != null ? `${x.swellPeriod.toFixed(0)} s` : '—'}</Txt>
              <Row style={{ gap: 4, flexWrap: 'nowrap' }}><Arrow deg={x.windDirection} size={16} color={C.turquoise} /><Txt>{fmt(x.windSpeed, 'km/h', lang, 0)}</Txt></Row>
            </Row>
          ))}
          <MoreInfo text={t('leisure.surf_help')} />
        </Card>
        <Card style={{ backgroundColor: '#FFF3DD' }}><Txt>⚠️ {t('leisure.surf_safety')}</Txt></Card>
        <SourceNote provenance={f.provenance} />
      </View>
    );
  }

  return (
    <View style={{ marginTop: S.md }}>
      <SafetyLight
        light={riskLight(dive.level)}
        title={`${ICON[mode]} ${t(mode === 'swim' ? 'leisure.swim_q' : 'leisure.apnea_q')} — ${name}`}
        message={t('simple.risk.' + dive.level)}>
        {reasons ? <Txt style={{ marginTop: S.sm, fontWeight: '700' }}>{t('home.main_reason')} : {reasons}</Txt> : null}
        <Muted style={{ marginTop: S.xs }}>{t('leisure.thresholds_note')}</Muted>
      </SafetyLight>
      <Card>
        <Row style={{ marginHorizontal: -4, alignItems: 'stretch' }}>
          <ValueTile icon="🌡️" label={t('short.water')} value={fmt(h.seaTemp, '°C', lang)} />
          <ValueTile icon="🌊" label={t('short.waves')} value={fmt(h.waveHeight, 'm', lang)} />
          <ValueTile icon="↗️" label={t('m.current')} value={fmt(h.currentVelocity, 'km/h', lang)} />
          <ValueTile icon="💨" label={t('short.wind')} value={fmt(h.windSpeed, 'km/h', lang, 0)} />
        </Row>
      </Card>
      <Card style={{ backgroundColor: '#FFF3DD' }}>
        <Txt style={{ fontWeight: '800' }}>👥 {t('leisure.never_alone')}</Txt>
        <Txt style={{ marginTop: S.xs }}>⚠️ {t(mode === 'swim' ? 'leisure.swim_safety' : 'leisure.apnea_safety')}</Txt>
      </Card>
      {mode === 'apnea' ? (
        <>
          <Button icon="🤿" label={t('dive.title')} onPress={() => router.push('/diving')} />
          <View style={{ height: S.sm }} />
          <Button kind="secondary" icon="📍" label={t('leisure.apnea_spots')} onPress={() => router.push('/mesayed?mode=ghtis')} />
        </>
      ) : null}
      <SourceNote provenance={f.provenance} />
    </View>
  );
}

const s = StyleSheet.create({
  tab: { flex: 1, minHeight: 76, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabOn: { backgroundColor: C.ocean, borderColor: C.ocean },
  tabText: { fontSize: 15, fontWeight: '800', color: C.deep, marginTop: 2 },
});
