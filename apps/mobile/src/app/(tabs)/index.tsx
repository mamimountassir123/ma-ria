import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { analyzeTide, currentHourIndex, formatLocalDate, type MarineForecast } from '@bhar/core';
import { ActionTile, Button, Card, ErrorBox, Gap, LanguagePicker, Loading, MoreInfo, Muted, Row, Screen, Section, SourceNote, Txt } from '@/components/ui';
import { ForecastTable } from '@/components/ForecastTable';
import { BestTimeCard } from '@/components/Feeding';
import { NearbySpots } from '@/components/NearbySpots';
import { SeaStateCard } from '@/components/TideCard';
import { PlacePicker } from '@/components/PlacePicker';
import { ThemeToggle } from '@/components/ThemeSwitch';
import { useApp } from '@/lib/app-context';
import { onHomeTap } from '@/lib/homeRefresh';
import { useForecast } from '@/lib/marine';
import { C, IS_DARK, S } from '@/lib/theme';

/**
 * Accueil (choix du propriétaire, 04/12/2026) : uniquement les informations, sans verdict
 * « dangereux ou non ». Ordre : tableau des prévisions de la semaine, marée, « Que voulez-vous faire ? »,
 * « Quand les poissons mangent », puis prévisions sur 6 jours (vagues et vent, sans couleur de risque).
 * Les niveaux de risque restent dans les écrans dédiés (Pêche, Plongée, Semaine en mer, Guide malin).
 * Appui sur l'onglet « Accueil » : prévisions rechargées (sans cache) et retour en haut.
 */
export default function Home() {
  const { t, place } = useApp();
  const [showLang, setShowLang] = useState(false);
  const { data, error, loading, updatedAt, reload } = useForecast(place.lat, place.lon);
  const [screenKey, setScreenKey] = useState(0);
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  useEffect(() => onHomeTap(() => { setScreenKey((k) => k + 1); reloadRef.current(); }), []);

  return (
    <Screen key={screenKey} refreshing={loading} onRefresh={reload}>
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <Row style={{ gap: S.sm, flexWrap: 'nowrap', flexShrink: 1 }}>
          <Image source={require('../../../assets/images/logo.png')} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: IS_DARK ? '#E8F4FF' : 'transparent' }} accessibilityIgnoresInvertColors />
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 28, fontWeight: '900', color: C.deep }}>{t('app.name')}</Text>
            <Muted>{t('app.slogan')}</Muted>
          </View>
        </Row>
        <Row style={{ gap: 2, flexWrap: 'nowrap' }}>
          <ThemeToggle />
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
      {data ? <HomeContent f={data} updatedAt={updatedAt} updating={loading} /> : <QuickActions />}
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
        <ActionTile icon="🪱" label={t('bait.title')} onPress={go('/baits')} />
        <ActionTile icon="📅" label={t('tile.calendar')} onPress={go('/calendar')} />
        <ActionTile icon="🔔" label={t('tile.alerts')} onPress={go('/alerts')} />
        <ActionTile icon="💬" label={t('tile.assistant')} onPress={go('/assistant')} />
      </Row>
    </Section>
  );
}

/** Âge des prévisions affichées (gardées sur le téléphone au lancement, puis mises à jour). */
function UpdatedLine({ at, updating }: { at: number | null; updating: boolean }) {
  const { t } = useApp();
  if (updating) return <Muted style={{ fontSize: 12 }}>{t('table.updating')}</Muted>;
  if (!at) return null;
  const min = Math.round((Date.now() - at) / 60000);
  if (min < 2) return null;
  return <Muted style={{ fontSize: 12 }}>{min < 120 ? t('table.updated_ago', { min }) : t('table.updated_h', { h: Math.round(min / 60) })}</Muted>;
}

function HomeContent({ f, updatedAt, updating }: { f: MarineForecast; updatedAt: number | null; updating: boolean }) {
  const { t, lang, place, technique } = useApp();
  const i = currentHourIndex(f.hours);
  const tide = useMemo(() => analyzeTide(f.hours, Date.now(), f.utcOffsetSeconds, f.provenance[0] ?? null), [f]);
  const days = useMemo(() => Array.from(new Set(f.hours.map((x) => x.time.slice(0, 10)))).slice(0, 7).map((d) => {
    const hs = f.hours.filter((x) => x.time.startsWith(d));
    const w = hs.map((x) => x.waveHeight).filter((v): v is number => v !== null);
    const wi = hs.map((x) => x.windSpeed).filter((v): v is number => v !== null);
    return { d, wmin: w.length ? Math.min(...w) : null, wmax: w.length ? Math.max(...w) : null, wind: wi.length ? Math.max(...wi) : null };
  }), [f]);

  return (
    <View>
      {/* 1. Tableau des prévisions de la semaine (données seulement, pas de ligne « risque ») */}
      <Section title={`📊 ${t('home.forecast_week')}`}>
        <ForecastTable f={f} lat={place.lat} lon={place.lon} technique={technique} stepH={3} fromIndex={i} showRisk={false}
          onSelect={(k) => router.push(`/week?ts=${f.hours[k].ts}`)} />
        <Muted style={{ marginTop: S.xs }}>{t('table.swipe')}</Muted>
        <UpdatedLine at={updatedAt} updating={updating} />
        <Gap h={S.sm} />
        <Button kind="secondary" icon="📊" label={t('home.see_all')} onPress={() => router.push('/hourly')} />
      </Section>

      {/* 2. Marée (المد والجزر) */}
      <SeaStateCard f={f} tide={tide} />

      {/* 3. Que voulez-vous faire ? */}
      <QuickActions />

      {/* 4. Quand les poissons mangent aujourd'hui */}
      <BestTimeCard f={f} />

      {/* 4 bis. Spots près de vous (lieux publics OpenStreetMap) */}
      <NearbySpots utcOffsetSeconds={f.utcOffsetSeconds} />

      {/* 5. Prévisions sur 6 jours : vagues et vent seulement (pas de verdict de risque à l'accueil) */}
      <Section title={`📅 ${t('home.days')}`}>
        <Card>
          {days.map((d) => (
            <Row key={d.d} style={{ paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.border, gap: S.sm, flexWrap: 'nowrap' }}>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '700' }}>{formatLocalDate(d.d, lang)}</Txt>
                <Muted>
                  🌊 {d.wmin !== null ? `${d.wmin.toFixed(1)}–${d.wmax!.toFixed(1)} m` : t('common.na')}   💨 {d.wind !== null ? `${Math.round(d.wind)} km/h` : t('common.na')}
                </Muted>
              </View>
            </Row>
          ))}
          <MoreInfo text={t('help.days_info')} />
        </Card>
      </Section>

      <SourceNote provenance={f.provenance} />
    </View>
  );
}
