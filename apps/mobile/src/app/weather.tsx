import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { baseLang, compass, fmt, formatLocalDate, upcomingHours, weatherHints, weatherLabel, WEATHER_HINT_THRESHOLDS, type WeatherDay, type WeatherHint } from '@bhar/core';
import { Button, Card, ErrorBox, IconTile, Loading, MoreInfo, Muted, Row, Screen, Section, SourceNote, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useWeather } from '@/lib/weather';
import { C, R, S, weatherIcon, themed } from '@/lib/theme';

const DGM_URL = 'https://www.marocmeteo.ma';
const HINT_ICON: Record<WeatherHint, string> = { storm: '⛈️', strong_gusts: '💨', rain_likely: '🌧️', uv_very_high: '🧴' };
const HINT_PARAM: Record<WeatherHint, number | undefined> = {
  storm: undefined, uv_very_high: undefined,
  strong_gusts: WEATHER_HINT_THRESHOLDS.gustsStrong, rain_likely: WEATHER_HINT_THRESHOLDS.rainLikely,
};
const hm = (iso: string | null) => (iso ? iso.slice(11, 16) : '—');
const r0 = (v: number | null) => (v === null ? '—' : String(Math.round(v)));

/** Short value shown next to a hint icon (the full sentence stays in « plus d'infos » and for screen readers). */
function hintValue(h: WeatherHint, d: WeatherDay): string {
  if (h === 'strong_gusts') return `${r0(d.gustMax)} km/h`;
  if (h === 'rain_likely') return `${r0(d.rainChanceMax)} %`;
  if (h === 'uv_very_high') return `UV ${r0(d.uvMax)}`;
  return '';
}

export default function Weather() {
  const { t, lang, place, rtl } = useApp();
  const { data, error, loading, reload } = useWeather(place.lat, place.lon);
  if (loading && !data) return <Screen><Loading /></Screen>;
  if (!data) return <Screen><ErrorBox message={error ?? ''} onRetry={reload} /></Screen>;

  const n = data.now;
  const today = data.days[0] ?? null;
  const hints = today ? weatherHints(today) : [];
  const hintText = (h: WeatherHint) => t('weather.hint.' + h, HINT_PARAM[h] !== undefined ? { v: HINT_PARAM[h]! } : undefined);
  const next = upcomingHours(data, 24);

  return (
    <Screen title={`🌤️ ${place.name[baseLang(lang)]}`} refreshing={loading} onRefresh={reload}>
      {/* 1. Maintenant : grande icône + température, puis 4 tuiles icône/valeur */}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }} accessible accessibilityLabel={`${t('weather.now')}: ${weatherLabel(n?.weatherCode ?? null, lang)}, ${fmt(n?.temp, '°C', lang, 0)}`}>
          <Text style={{ fontSize: 64 }}>{weatherIcon(n?.weatherCode ?? null)}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.big}>{fmt(n?.temp, '°', lang, 0)}</Text>
            <Muted>{t('weather.feels', { v: fmt(n?.feelsLike, '°', lang, 0) })}</Muted>
          </View>
          <Muted style={{ alignSelf: 'flex-start' }}>🕒 {n ? n.time.slice(11, 16) : '—'}</Muted>
        </View>
        <Row style={{ marginTop: S.sm, marginHorizontal: -3, flexWrap: 'nowrap', alignItems: 'stretch' }}>
          <IconTile icon="💨" label={t('short.wind')} value={fmt(n?.windSpeed, '', lang, 0)}
            sub={n?.windDirection != null ? `km/h · ${compass(n.windDirection, lang)}` : 'km/h'} />
          <IconTile icon="🌬️" label={t('m.gusts')} value={fmt(n?.windGusts, '', lang, 0)} sub="km/h" />
          <IconTile icon="💧" label={t('weather.humidity')} value={fmt(n?.humidity, '%', lang, 0)} />
          <IconTile icon="🌧️" label={t('weather.rain')} value={fmt(n?.precipitation, '', lang, 1)} sub="mm" />
        </Row>
        {today ? (
          <Row style={{ marginTop: S.sm, justifyContent: 'space-around' }}>
            <Txt accessibilityLabel={`${t('weather.sunrise')} ${hm(today.sunrise)}`}>🌅 {hm(today.sunrise)}</Txt>
            <Txt accessibilityLabel={`${t('weather.sunset')} ${hm(today.sunset)}`}>🌇 {hm(today.sunset)}</Txt>
            <Txt accessibilityLabel={`${t('weather.uv')} ${r0(today.uvMax)}`}>☀️ UV {r0(today.uvMax)}</Txt>
          </Row>
        ) : null}
      </Card>

      {/* 2. Aujourd'hui : pastilles d'alerte (icônes), détails repliés */}
      <Card>
        <Row style={{ gap: S.sm }}>
          {today && hints.length ? hints.map((h) => (
            <View key={h} style={s.chip} accessible accessibilityLabel={hintText(h)}>
              <Text style={{ fontSize: 22 }}>{HINT_ICON[h]}</Text>
              {hintValue(h, today) ? <Txt style={{ fontWeight: '800', color: C.danger }}>{hintValue(h, today)}</Txt> : null}
            </View>
          )) : (
            <View style={[s.chip, { backgroundColor: C.okBg }]} accessible accessibilityLabel={t('weather.no_hint')}>
              <Text style={{ fontSize: 22 }}>✅</Text>
            </View>
          )}
        </Row>
        <Row style={{ gap: S.sm, marginTop: S.sm, flexWrap: 'nowrap' }}>
          <View style={{ flex: 1 }}><Button small kind="secondary" icon="🏛️" label={t('weather.official_short')} onPress={() => { Linking.openURL(DGM_URL).catch(() => {}); }} /></View>
          <View style={{ flex: 1 }}><Button small kind="secondary" icon="🚦" label={t('weather.sea_short')} onPress={() => router.push('/')} /></View>
        </Row>
        <MoreInfo>
          {hints.length ? hints.map((h) => <Txt key={h}>{HINT_ICON[h]} {hintText(h)}</Txt>) : <Txt>✅ {t('weather.no_hint')}</Txt>}
          <Txt>🚦 {t('weather.sea_note')}</Txt>
          <Muted style={{ fontSize: 13 }}>{t('weather.hints_note')}</Muted>
        </MoreInfo>
      </Card>

      {/* 3. Prochaines heures */}
      <Section title={`🕒 ${t('weather.next_hours')}`}>
        {next.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>
            {next.map((h) => (
              <View key={h.time} style={s.hour} accessible accessibilityLabel={`${hm(h.time)} ${weatherLabel(h.weatherCode, lang)} ${fmt(h.temp, '°C', lang, 0)}`}>
                <Muted style={{ fontWeight: '700' }}>{h.time.slice(11, 13)}h</Muted>
                <Text style={{ fontSize: 26 }}>{weatherIcon(h.weatherCode)}</Text>
                <Txt style={{ fontWeight: '800' }}>{fmt(h.temp, '°', lang, 0)}</Txt>
                <Muted style={{ fontSize: 12 }}>💧{r0(h.rainChance)}%</Muted>
                <Muted style={{ fontSize: 12 }}>💨{r0(h.windSpeed)}</Muted>
              </View>
            ))}
          </ScrollView>
        ) : <Muted>{t('common.na')}</Muted>}
      </Section>

      {/* 4. 7 jours : une ligne par jour */}
      <Section title={`📅 ${t('weather.days')}`}>
        <Card style={{ paddingVertical: S.xs }}>
          {data.days.map((d, i) => {
            const dh = weatherHints(d);
            return (
              <View key={d.date} style={[s.day, i > 0 && s.dayBorder]} accessible
                accessibilityLabel={`${formatLocalDate(d.date, lang)}, ${weatherLabel(d.weatherCode, lang)}, ${fmt(d.tempMin, '°C', lang, 0)} / ${fmt(d.tempMax, '°C', lang, 0)}`}>
                <Txt style={[s.dayName, i === 0 && { color: C.ocean }]} numberOfLines={1}>{formatLocalDate(d.date, lang).split(' ').slice(0, 2).join(' ')}</Txt>
                <Text style={{ fontSize: 26 }}>{weatherIcon(d.weatherCode)}</Text>
                <Muted style={s.dayVal}>💧{r0(d.rainChanceMax)}%</Muted>
                <Muted style={s.dayVal}>💨{r0(d.gustMax ?? d.windMax)}</Muted>
                <Txt style={[s.dayTemp, { textAlign: rtl ? 'left' : 'right' }]} numberOfLines={1}>{r0(d.tempMin)}° / {r0(d.tempMax)}°</Txt>
                {dh.length ? <Text style={{ fontSize: 13 }}>{dh.map((h) => HINT_ICON[h]).join('')}</Text> : null}
              </View>
            );
          })}
        </Card>
        <Muted style={{ fontSize: 12, marginTop: 4 }}>💧 % · 💨 {t('m.gusts')} km/h</Muted>
      </Section>

      <SourceNote provenance={data.provenance} />
    </Screen>
  );
}

const s = themed(() => StyleSheet.create({
  big: { fontSize: 52, fontWeight: '900', color: C.deep },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: S.sm, borderRadius: R.md, backgroundColor: C.dangerBg },
  hour: { alignItems: 'center', gap: 2, paddingVertical: S.sm, paddingHorizontal: S.sm, borderRadius: R.md, backgroundColor: C.foam, minWidth: 64 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: S.sm },
  dayBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border },
  dayName: { width: 88, fontWeight: '800', fontSize: 15 },
  dayVal: { width: 44, fontSize: 12 },
  dayTemp: { flex: 1, fontWeight: '800', fontSize: 15 },
}));
