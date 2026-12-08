import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { baseLang, citiesByDistance, currentSeason, publicPlacesForCity, searchSpotCities } from '@bhar/core';
import { Button, Card, Chip, ChipRow, ErrorBox, Field, Gap, H2, LinkRow, Muted, Reminders, Screen, Section, Txt } from '@/components/ui';
import { cityName, speciesName } from '@/components/spots';
import type { FishingSpotSummary } from '@/lib/backend';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';

export default function MesayedHome() {
  const { t, lang, backend, session, place } = useApp();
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
  const [showAll, setShowAll] = useState(false);
  const nearest = useMemo(() => citiesByDistance(place.lat, place.lon), [place]);
  const searching = q.trim().length > 0;
  const matches = useMemo(() => (searching ? searchSpotCities(q) : []), [q, searching]);
  // Spots des membres trouvés par leur nom (publiés et validés), en plus des villes et lieux publics.
  const [memberSpots, setMemberSpots] = useState<FishingSpotSummary[]>([]);
  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) { setMemberSpots([]); return; }
    let live = true;
    const timer = setTimeout(() => {
      backend.searchFishingSpots({ q: text }, { limit: 10 }).then((p) => { if (live) setMemberSpots(p.items); }).catch(() => { if (live) setMemberSpots([]); });
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [q, backend]);
  const openCity = (id: string) => router.push(mode === 'ghtis' ? `/mesayed/city/${id}?technique=ghtis` : `/mesayed/city/${id}`);
  const citySub = (id: string) => t('spots.count', { n: counts[id] ?? 0 }) + (publicPlacesForCity(id).length ? ' · ' + t('pub.count', { n: publicPlacesForCity(id).length }) : '');

  return (
    <Screen title={t('spots.title')} refreshing={loading} onRefresh={load}>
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
          )) : memberSpots.length ? null : <Muted>{t('spots.search_none')}</Muted>}
          {memberSpots.length ? <Muted style={{ marginTop: S.sm, fontWeight: '700' }}>🎣 {t('spots.search_members')}</Muted> : null}
          {memberSpots.map((sp) => (
            <LinkRow key={sp.id} icon="🎣" label={sp.name} sub={`${cityName(sp.city_id, lang)} · ${sp.username}`} onPress={() => router.push(`/mesayed/${sp.id}`)} />
          ))}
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

      {/* Les villes les plus proches du lieu choisi (position GPS ou ville mentionnée) d'abord */}
      {searching ? null : (
        <Section title={`📍 ${t('spots.nearest', { place: place.name[baseLang(lang)] })}`}>
          <Card>
            {nearest.slice(0, showAll ? nearest.length : 6).map((c) => (
              <LinkRow key={c.id} icon="📍" label={`${c.name[baseLang(lang)]} · ${c.km} km`} sub={citySub(c.id)} onPress={() => openCity(c.id)} />
            ))}
          </Card>
          {!showAll ? <Button kind="secondary" small label={t('spots.all_cities')} onPress={() => setShowAll(true)} /> : null}
        </Section>
      )}
      <Muted style={{ fontSize: 13, marginTop: S.md }}>{t('spots.community_note')}</Muted>
      {mode === 'ghtis' ? <Reminders lines={[t('spots.ghtis_intro')]} /> : null}
    </Screen>
  );
}
