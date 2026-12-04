import React, { useMemo } from 'react';
import { ClarityCard } from '@/components/Clarity';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { assessDiving, baseLang, compass, currentHourIndex, diveDays, DIVE_KINDS, publicPlacesNear, fmt, formatHM, formatLocalDate, getSunTimes, localDayStart } from '@bhar/core';
import { Button, Card, ErrorBox, H2, LIGHT, Loading, MoreInfo, Muted, riskLight, Row, SafetyLight, Screen, Section, SourceNote, Txt, ValueTile } from '@/components/ui';
import { PlacePicker } from '@/components/PlacePicker';
import { PublicPlaceCard, PublicPlacesNote } from '@/components/PublicPlaces';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { C, S } from '@/lib/theme';

/** Divers' screen: dive risk now, dive windows of the week, tide turns, community visibility. */
export default function Diving() {
  const { t, lang, place } = useApp();
  // 3 jours d'historique : nécessaires à l'indice de clarté (l'eau met du temps à s'éclaircir).
  const { data, error, loading, reload } = useForecast(place.lat, place.lon, 7, 3);
  const week = useMemo(() => {
    if (!data) return [];
    const today = localDayStart(Date.now(), data.utcOffsetSeconds);
    return diveDays(data.hours.filter((x) => x.ts >= today), data.utcOffsetSeconds, place.lat, place.lon, Date.now(), 1);
  }, [data, place]);

  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!data) return <Screen><ErrorBox message={error ?? ''} onRetry={reload} /></Screen>;
  const i = currentHourIndex(data.hours);
  const h = data.hours[i];
  if (!h) return <Screen><ErrorBox message={t('common.na')} onRetry={reload} /></Screen>;
  const d = assessDiving(data.hours, i);
  const off = data.utcOffsetSeconds;
  const sun = getSunTimes(localDayStart(h.ts, off) + 12 * 3600000, place.lat, place.lon);
  const reasons = d.safety.factors.filter((x) => x.impact >= 1 && x.key !== 'combination').slice(0, 2).map((x) => t(x.messageKey, x.params)).join(' ');
  const today = week[0];
  const nearDive = publicPlacesNear(place.lat, place.lon, 60, DIVE_KINDS).slice(0, 6);

  return (
    <Screen title={`🤿 ${t('dive.title')}`} refreshing={loading} onRefresh={reload}>
      <PlacePicker />

      {/* 1. Can I dive now? */}
      <View style={{ marginTop: S.md }}>
        <SafetyLight light={riskLight(d.safety.level)} title={`${t('leisure.apnea_q')} — ${place.name[baseLang(lang)]}`} message={t('simple.risk.' + d.safety.level)}>
          {reasons ? <Txt style={{ marginTop: S.sm, fontWeight: '700' }}>{t('home.main_reason')} : {reasons}</Txt> : null}
          <Txt style={{ marginTop: S.sm, fontWeight: '800' }}>👥 {t('leisure.never_alone')}</Txt>
        </SafetyLight>
      </View>

      {/* 2. Conditions now */}
      <Row style={{ marginHorizontal: -4, alignItems: 'stretch' }}>
        <ValueTile icon="🌡️" label={t('short.water')} value={fmt(h.seaTemp, '°C', lang)} sub={d.wetsuitHintMm ? t('dive.wetsuit', { mm: d.wetsuitHintMm }) : undefined} />
        <ValueTile icon="🌊" label={t('m.swell')} value={fmt(h.swellHeight ?? h.waveHeight, 'm', lang)} sub={`${compass(h.swellDirection, lang)} · ${h.swellPeriod != null ? h.swellPeriod.toFixed(0) + ' s' : '—'}`} />
        <ValueTile icon="↗️" label={t('m.current')} value={fmt(h.currentVelocity, 'km/h', lang)} />
        <ValueTile icon="💨" label={t('short.wind')} value={fmt(h.windSpeed, 'km/h', lang, 0)} sub={compass(h.windDirection, lang)} />
      </Row>
      <Muted style={{ marginTop: S.xs }}>🌅 {formatHM(sun.sunrise, off)}   🌇 {formatHM(sun.sunset, off)}</Muted>

      {/* 3. Tide turns today (often less current) */}
      {today?.tideTurns.length ? (
        <Card style={{ marginTop: S.md }}>
          <H2>🔄 {t('dive.tide_turns')}</H2>
          <Row style={{ gap: S.sm, marginTop: S.sm }}>
            {today.tideTurns.map((e) => (
              <View key={e.ts} style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.foam, opacity: e.ts < Date.now() ? 0.45 : 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.deep }}>{e.type === 'high' ? '▲' : '▼'} {e.time.slice(11, 16)}</Text>
              </View>
            ))}
          </Row>
          <MoreInfo text={t('dive.tide_turns_help')} />
        </Card>
      ) : null}

      {/* 5. Water clarity: computed estimate (never metres) + divers' observations, separately */}
      <Section title={`👁 ${t('m.visibility')}`}>
        <ClarityCard hours={data.hours} region={place.region} />
      </Section>

      {/* 6. Dive clubs and dive sites nearby (OpenStreetMap) */}
      <Section title={'🐠 ' + t('dive.nearby')}>
        {nearDive.length ? nearDive.map((p) => <PublicPlaceCard key={p.id} p={p} />) : <Muted>{t('dive.nearby_none')}</Muted>}
        {nearDive.length ? <PublicPlacesNote /> : null}
      </Section>

      {/* 7. Community & safety */}
      <Section title={`👥 ${t('dive.community')}`}>
        <Button icon="📘" label={t('apg.guide_link')} onPress={() => router.push('/apnea')} />
        <View style={{ height: S.sm }} />
        <Button icon="📍" label={t('leisure.apnea_spots')} onPress={() => router.push('/mesayed?mode=ghtis')} />
        <View style={{ height: S.sm }} />
        <Button kind="secondary" icon="👥" label={t('dive.groups')} onPress={() => router.push('/community')} />
        <Card style={{ marginTop: S.md, backgroundColor: C.warmBg }}>
          <Txt style={{ fontWeight: '800' }}>⚠️ {t('dive.safety_title')}</Txt>
          <Txt style={{ marginTop: 4 }}>{t('leisure.apnea_safety')}</Txt>
          <Txt style={{ marginTop: 4 }}>{t('dive.spearfishing_reg')}</Txt>
        </Card>
      </Section>

      <Muted>{t('dive.limits')} {t('risk.computed_note')}</Muted>
      <SourceNote provenance={data.provenance} />
    </Screen>
  );
}
