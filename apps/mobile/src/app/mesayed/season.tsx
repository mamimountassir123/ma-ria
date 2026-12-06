import React, { useCallback, useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { baseLang, currentSeason, SEASON_MONTHS, SEASONS, SPECIES, MONTHS_LONG, type CalendarEntry, type FishingSeason } from '@bhar/core';
import { Button, Card, Chip, ChipRow, ErrorBox, Gap, H2, Loading, Muted, Row, Screen, Section, SourcesLink, Txt } from '@/components/ui';
import { speciesName } from '@/components/spots';
import { useApp } from '@/lib/app-context';
import { speciesImage } from '@/lib/speciesImages';
import type { SpeciesBait } from '@/lib/backend';
import { C, S } from '@/lib/theme';

/**
 * Poissons par saison. Deux sources, jamais mélangées :
 *  1. calendrier VÉRIFIÉ (présence, avec source) et appâts de référence VÉRIFIÉS ;
 *  2. signalements de la communauté sur les spots publiés (comptés, étiquetés comme tels).
 */
export default function SeasonScreen() {
  const params = useLocalSearchParams<{ s?: string }>();
  const { t, lang, backend } = useApp();
  const now = currentSeason();
  const [season, setSeason] = useState<FishingSeason>(SEASONS.includes(params.s as FishingSeason) ? (params.s as FishingSeason) : now);
  const [calendar, setCalendar] = useState<CalendarEntry[]>([]);
  const [baits, setBaits] = useState<SpeciesBait[]>([]);
  const [reports, setReports] = useState<{ species_id: string; spot_count: number }[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null); setReports(null);
    try {
      const [c, b, r] = await Promise.all([backend.listCalendar(), backend.listSpeciesBaits(), backend.seasonSpeciesReports(season)]);
      setCalendar(c); setBaits(b); setReports(r);
    } catch (e) { setErr((e as Error).message); setReports([]); }
  }, [backend, season]);
  useEffect(() => { load(); }, [load]);

  const months = SEASON_MONTHS[season];
  const verified = calendar.filter((c) => c.verification === 'verified' && c.kind === 'presence' && c.months.some((m) => months.includes(m)));
  const verifiedSpecies = Array.from(new Set(verified.map((c) => c.speciesId)));
  const seasonBaits = baits.filter((b) => b.seasons.length === 0 || b.seasons.includes(season));
  const ar = baseLang(lang) === 'ar';

  return (
    <Screen title={t('season.title')}>
      <ChipRow>
        {SEASONS.map((s) => <Chip key={s} label={`${t('season.' + s)}${s === now ? ' •' : ''}`} active={s === season} onPress={() => setSeason(s)} />)}
      </ChipRow>
      <Muted>{months.map((m) => MONTHS_LONG[lang][m - 1]).join(' · ')}</Muted>
      {err ? <ErrorBox message={err} onRetry={load} /> : null}

      <Section title={`✓ ${t('season.verified')}`}>
        <Card>
          {verifiedSpecies.length ? verifiedSpecies.map((id) => {
            const sb = seasonBaits.filter((b) => b.species_id === id);
            return (
              <View key={id} style={{ paddingVertical: S.xs }}>
                <Txt style={{ fontWeight: '700' }}>🐟 {speciesName(id, lang)}</Txt>
                {sb.map((b) => <Muted key={b.id}>🪱 {ar ? b.bait_ar : b.bait_fr}{(ar ? b.explanation_ar : b.explanation_fr) ? ` — ${ar ? b.explanation_ar : b.explanation_fr}` : ''}</Muted>)}
              </View>
            );
          }) : <Txt>{t('season.verified_none')}</Txt>}
          <SourcesLink items={[
            ...verified.flatMap((c) => c.sources.map((s) => ({ title: s.title, url: s.url, detail: s.accessed }))),
            ...seasonBaits.filter((b) => verifiedSpecies.includes(b.species_id)).flatMap((b) => b.sources.map((s) => ({ title: s.title, url: s.url, detail: b.verified_at }))),
          ]} />
        </Card>
      </Section>

      <Section title={`👥 ${t('season.community')}`}>
        <Card>
          {reports === null ? <Loading /> : reports.length ? reports.map((r) => {
            const sp = SPECIES.find((x) => x.id === r.species_id);
            // Photo embarquée (assets/species) : Wikimedia refuse les requêtes Android (user agent générique).
            const photo = sp ? speciesImage(sp.id, sp.photoUrl) : null;
            return (
              <Row key={r.species_id} style={{ gap: S.sm, paddingVertical: S.xs, flexWrap: 'nowrap' }}>
                {photo ? <Image source={photo} style={{ width: 48, height: 48, borderRadius: 8, backgroundColor: C.foam }} accessibilityLabel={speciesName(r.species_id, lang)} /> : <Txt style={{ fontSize: 28 }}>🐟</Txt>}
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '700' }}>{speciesName(r.species_id, lang)}</Txt>
                  {sp ? <Muted style={{ fontStyle: 'italic' }}>{sp.scientificName}</Muted> : null}
                  <Muted>{t('season.spots_n', { n: r.spot_count })}</Muted>
                </View>
                <Button kind="ghost" small label={t('fish.species_db')} onPress={() => router.push(`/species/${r.species_id}`)} />
              </Row>
            );
          }) : <Txt>{t('season.community_none')}</Txt>}
          <Gap h={S.sm} />
          <Muted style={{ fontSize: 13 }}>{t('spots.community_note')}</Muted>
        </Card>
      </Section>
    </Screen>
  );
}
