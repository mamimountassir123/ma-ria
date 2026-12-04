import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { analyzeTide, currentHourIndex, type MarineForecast } from '@bhar/core';
import { Button, ErrorBox, Gap, LanguagePicker, Loading, Muted, Row, Screen, Section, SourceNote } from '@/components/ui';
import { ForecastTable } from '@/components/ForecastTable';
import { SeaStateCard } from '@/components/TideCard';
import { PlacePicker } from '@/components/PlacePicker';
import { ThemeToggle } from '@/components/ThemeSwitch';
import { useApp } from '@/lib/app-context';
import { onHomeTap } from '@/lib/homeRefresh';
import { useForecast } from '@/lib/marine';
import { C, IS_DARK, S } from '@/lib/theme';

/**
 * Accueil (choix du propriétaire, 04/12/2026) : uniquement les informations, sans verdict
 * « dangereux ou non ». D'abord le tableau des prévisions de la semaine, ensuite la marée.
 * Les niveaux de risque restent dans les écrans dédiés (Pêche, Plongée, Semaine en mer, Guide malin).
 * Appui sur l'onglet « Accueil » : prévisions rechargées (sans cache) et retour en haut.
 */
export default function Home() {
  const { t, place } = useApp();
  const [showLang, setShowLang] = useState(false);
  const { data, error, loading, reload } = useForecast(place.lat, place.lon);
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
      {data ? <HomeContent f={data} /> : null}
    </Screen>
  );
}

function HomeContent({ f }: { f: MarineForecast }) {
  const { t, place, technique } = useApp();
  const i = currentHourIndex(f.hours);
  const tide = useMemo(() => analyzeTide(f.hours, Date.now(), f.utcOffsetSeconds, f.provenance[0] ?? null), [f]);

  return (
    <View>
      {/* 1. Tableau des prévisions de la semaine (données seulement, pas de ligne « risque ») */}
      <Section title={`📊 ${t('home.forecast_week')}`}>
        <ForecastTable f={f} lat={place.lat} lon={place.lon} technique={technique} stepH={3} fromIndex={i} showRisk={false}
          onSelect={(k) => router.push(`/week?ts=${f.hours[k].ts}`)} />
        <Muted style={{ marginTop: S.xs }}>{t('table.swipe')}</Muted>
        <Gap h={S.sm} />
        <Button kind="secondary" icon="📊" label={t('home.see_all')} onPress={() => router.push('/hourly')} />
      </Section>

      {/* 2. Marée (المد والجزر) */}
      <SeaStateCard f={f} tide={tide} />

      <SourceNote provenance={f.provenance} />
    </View>
  );
}
