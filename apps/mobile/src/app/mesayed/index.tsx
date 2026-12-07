import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { baseLang, currentSeason, publicPlacesForCity, REGIONS, searchSpotCities, spotCities } from '@bhar/core';
import { Button, Card, Chip, ChipRow, ErrorBox, Field, Gap, H2, LinkRow, Muted, Reminders, Screen, Section, Txt } from '@/components/ui';
import { speciesName } from '@/components/spots';
import { NearbySpots } from '@/components/NearbySpots';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';

export default function MesayedHome() {
  const { t, lang, backend, session } = useApp();
  const season = currentSeason();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<'fishing' | 'ghtis'>(params.mode === 'ghtis' ? 'ghtis' : 'fishing');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [reports, setReports] = useState<{ species_id: string; spot_count: number }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setErr(null);
    try {
      const [c, r] = await Promise.all([backend.listSpotCityCounts(), backend.seasonSpeciesReports(season)]);
      setCounts(c); setReports(r);
    } catch (e) { setErr((e as Error).message); }
    setLoading(false);
  }, [backend, season]);
  useEffect(() => { load(); }, [load]);

  const add = () => router.push(session ? '/mesayed/new' : '/auth');
  const [q, setQ] = useState('');
  const searching = q.trim().length > 0;
  const matches = useMemo(() => (searching ? searchSpotCities(q) : []), [q, searching]);
  const openCity = (id: string) => router.push(mode === 'ghtis' ? `/mesayed/city/${id}?technique=ghtis` : `/mesayed/city/${id}`);
  const citySub = (id: string) => t('spots.count', { n: counts[id] ?? 0 }) + (publicPlacesForCity(id).length ? ' · ' + t('pub.count', { n: publicPlacesForCity(id).length }) : '');

  return (
    <Screen title={t('spots.title')} refreshing={loading} onRefresh={load}>
      {/* En haut : les lieux publics proches de la position choisie (heure locale du téléphone) */}
      <NearbySpots utcOffsetSeconds={-new Date().getTimezoneOffset() * 60} />
      <Gap h={S.sm} />
      <Muted>{t('spots.subtitle')}</Muted>
      <ChipRow>
        <Chip label={`🎣 ${t('spots.mode_fishing')}`} active={mode === 'fishing'} onPress={() => setMode('fishing')} />
        <Chip label={`🤿 ${t('spots.mode_ghtis')}`} active={mode === 'ghtis'} onPress={() => setMode('ghtis')} />
      </ChipRow>
      {/* Recherche : ville, plage ou port (fr / ar / darija) */}
      <Field label={`🔎 ${t('common.search')}`} value={q} onChangeText={setQ} placeholder={t('spots.search_ph')}
        autoCorrect={false} autoCapitalize="none" returnKeyType="search" clearButtonMode="while-editing" />
      {searching ? (
        <Card>
          {matches.length ? matches.map(({ city: c, places }) => (
            <LinkRow key={c.id} icon="📍" label={c.name[baseLang(lang)]}
              sub={places.length ? places.slice(0, 4).map((p) => (baseLang(lang) === 'ar' && p.nameAr) || p.name).join(' · ') : citySub(c.id)}
              onPress={() => openCity(c.id)} />
          )) : <Muted>{t('spots.search_none')}</Muted>}
        </Card>
      ) : null}
      <Gap h={S.sm} />
      <Button icon="📍" label={t('spots.add')} onPress={add} />
      <Gap h={S.sm} />
      {err ? <ErrorBox message={err} onRetry={load} /> : null}

      <Card>
        <H2>🗓️ {t('season.current', { season: t('season.' + season) })}</H2>
        <Muted style={{ marginTop: 2 }}>{t('season.community')}</Muted>
        {reports.length
          ? reports.slice(0, 6).map((r) => (
            <Txt key={r.species_id}>🐟 {speciesName(r.species_id, lang)} — <Muted>{t('season.spots_n', { n: r.spot_count })}</Muted></Txt>
          ))
          : <Txt>{t('season.community_none')}</Txt>}
        <Gap h={S.sm} />
        <Button kind="secondary" small label={t('season.other')} onPress={() => router.push(`/mesayed/season?s=${season}`)} />
      </Card>

      {session ? <Card><LinkRow icon="📌" label={t('spots.mine')} onPress={() => router.push('/mesayed/city/mine')} /></Card> : null}

      {searching ? null : REGIONS.map((reg) => {
        const cities = spotCities().filter((c) => c.region === reg.id);
        if (!cities.length) return null;
        return (
          <Section key={reg.id} title={baseLang(lang) === 'ar' ? reg.ar : reg.fr}>
            <Card>
              {cities.map((c) => (
                <LinkRow key={c.id} icon="📍" label={c.name[baseLang(lang)]} sub={citySub(c.id)} onPress={() => openCity(c.id)} />
              ))}
            </Card>
          </Section>
        );
      })}
      <Muted style={{ fontSize: 13, marginTop: S.md }}>{t('spots.community_note')}</Muted>
      {mode === 'ghtis' ? <Reminders lines={[t('spots.ghtis_intro')]} /> : null}
    </Screen>
  );
}
