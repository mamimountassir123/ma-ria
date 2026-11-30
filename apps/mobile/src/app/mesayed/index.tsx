import React, { useCallback, useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { baseLang, currentSeason, publicPlacesForCity, REGIONS, spotCities } from '@bhar/core';
import { Button, Card, Chip, ChipRow, ErrorBox, Gap, H2, LinkRow, Muted, Screen, Section, Txt } from '@/components/ui';
import { speciesName } from '@/components/spots';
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

  return (
    <Screen title={t('spots.title')} refreshing={loading} onRefresh={load}>
      <Muted>{t('spots.subtitle')}</Muted>
      <ChipRow>
        <Chip label={`🎣 ${t('spots.mode_fishing')}`} active={mode === 'fishing'} onPress={() => setMode('fishing')} />
        <Chip label={`🤿 ${t('spots.mode_ghtis')}`} active={mode === 'ghtis'} onPress={() => setMode('ghtis')} />
      </ChipRow>
      {mode === 'ghtis' ? <Card style={{ backgroundColor: '#FFF3DD' }}><Txt>🤿 {t('spots.ghtis_intro')}</Txt></Card> : null}
      <Gap h={S.sm} />
      <Button icon="📍" label={t('spots.add')} onPress={add} />
      <Gap h={S.sm} />
      {err ? <ErrorBox message={err} onRetry={load} /> : null}

      <Card style={{ borderColor: C.ocean, borderWidth: 1 }}>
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

      {REGIONS.map((reg) => {
        const cities = spotCities().filter((c) => c.region === reg.id);
        if (!cities.length) return null;
        return (
          <Section key={reg.id} title={baseLang(lang) === 'ar' ? reg.ar : reg.fr}>
            <Card>
              {cities.map((c) => (
                <LinkRow key={c.id} icon="📍" label={c.name[baseLang(lang)]} sub={t('spots.count', { n: counts[c.id] ?? 0 }) + (publicPlacesForCity(c.id).length ? ' · ' + t('pub.count', { n: publicPlacesForCity(c.id).length }) : '')}
                  onPress={() => router.push(mode === 'ghtis' ? `/mesayed/city/${c.id}?technique=ghtis` : `/mesayed/city/${c.id}`)} />
              ))}
            </Card>
          </Section>
        );
      })}
      <Muted style={{ fontSize: 13, marginTop: S.md }}>{t('spots.community_note')}</Muted>
    </Screen>
  );
}
