import React, { useEffect, useState } from 'react';
import { baseLang } from '@bhar/core';
import { Image, Linking, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { guidesForSpeciesTechniques, isDisplayableFact, speciesPhoto, type Species, type VerifiedField } from '@bhar/core';
import { Badge, Button, Card, Gap, H2, Loading, Muted, Row, Screen, Section, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { speciesImage } from '@/lib/speciesImages';
import { RigsSection } from '@/components/Rigs';
import { C, S } from '@/lib/theme';

export default function SpeciesDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, backend } = useApp();
  const [s, setS] = useState<Species | null | undefined>(undefined);
  useEffect(() => { backend.listSpecies().then((l) => setS(l.find((x) => x.id === id) ?? null)); }, [backend, id]);
  if (s === undefined) return <Screen><Loading /></Screen>;
  if (!s) return <Screen><Muted>{t('species.no_data')}</Muted></Screen>;
  const img = speciesImage(s.id, s.photoUrl);
  const photo = speciesPhoto(s.id);

  const verifiedOnly = (label: string, f: VerifiedField<unknown>, render: (v: never) => string) => (
    <Row style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.border, justifyContent: 'space-between' }}>
      <Txt style={{ fontWeight: '600', flex: 1 }}>{label}</Txt>
      <Txt style={{ flex: 1.4 }}>{isDisplayableFact(f) ? `${render(f.value as never)} (${t('species.verified')}${f.verifiedAt ? ' ' + f.verifiedAt : ''})` : t('species.to_verify')}</Txt>
    </Row>
  );
  const general = (label: string, f: VerifiedField<{ fr: string; ar: string }>) => f.value ? (
    <Section title={label}>
      <Txt>{f.value[baseLang(lang)]}</Txt>
      {f.verification !== 'verified' ? <Row style={{ gap: 6, marginTop: 4 }}><Badge label={t('species.unverified')} fg={C.warn} bg={C.warnBg} /><Muted style={{ fontSize: 11 }}>{f.sources.map((x) => x.title).join(' · ')}</Muted></Row> : null}
    </Section>
  ) : null;

  return (
    <Screen>
      <Card>
        {img ? (
          <>
            <Image source={img} style={{ width: '100%', height: 240, borderRadius: 10, backgroundColor: C.foam }} resizeMode="cover" accessibilityLabel={s.frName} />
            {photo ? (
              <Pressable onPress={() => { Linking.openURL(photo.sourceUrl).catch(() => {}); }} accessibilityRole="link">
                <Muted style={{ fontSize: 12, marginTop: 2, marginBottom: S.sm }}>📷 {photo.author ?? '—'} · {photo.license ?? ''} · Wikimedia Commons ↗</Muted>
              </Pressable>
            ) : null}
          </>
        ) : null}
        <Txt style={{ fontSize: 24, fontWeight: '900', color: C.deep }}>{baseLang(lang) === 'ar' ? s.arName : s.frName}</Txt>
        <Txt>{t('species.fr')} : {s.frName}</Txt>
        <Txt>{t('species.scientific')} : <Txt style={{ fontStyle: 'italic' }}>{s.scientificName}</Txt>{s.altScientificNames?.length ? ` (${s.altScientificNames.join(', ')})` : ''}</Txt>
        <Txt>العربية : {s.arName}</Txt>
        <Section title={t('species.darija')}>
          {s.darija.length ? s.darija.map((d) => (
            <Card key={d.name} style={{ backgroundColor: C.foam, padding: S.md }}>
              <Txt style={{ fontWeight: '700' }}>{d.name}{d.arabic ? ` — ${d.arabic}` : ''}{d.region ? ` (${d.region})` : ''}</Txt>
              <Row style={{ gap: 6 }}><Badge label={t('species.unverified')} fg={C.warn} bg={C.warnBg} /></Row>
              {d.note ? <Muted>{d.note}</Muted> : null}
              {d.sources.map((src) => <Muted key={src.url} style={{ fontSize: 11 }} >↗ {src.title}</Muted>)}
            </Card>
          )) : <Muted>{t('species.no_data')}</Muted>}
          <Muted style={{ fontSize: 11 }}>{t('species.darija_variants')}</Muted>
        </Section>
      </Card>
      <Card>
        {general(t('species.habitat'), s.habitat)}
        {general(t('species.feeding'), s.feeding)}
        <Section title={t('species.techniques')}>
          <Row style={{ gap: 6 }}>{s.techniques.map((x) => <Badge key={x} label={t('tech.' + x)} fg={C.ocean} bg={C.foam} />)}</Row>
        </Section>
        <RigsSection guides={guidesForSpeciesTechniques(s.techniques)} note={t('rigs.species_note')} />
      </Card>
      <Card>
        <H2>{t('fish.regulation')}</H2>
        <Gap h={S.sm} />
        {verifiedOnly(t('species.legal_size'), s.legalMinSize, (v: { value: number; unit: string }) => `${v.value} ${v.unit}`)}
        {verifiedOnly(t('species.protection'), s.protectionStatus, (v: string) => v)}
        {verifiedOnly(t('species.closures'), s.closures, (v: string) => v)}
        {verifiedOnly(t('species.spawning'), s.spawning, (v: string) => v)}
        {verifiedOnly(t('species.distribution'), s.distribution, (v: string) => v)}
        {verifiedOnly(t('species.depth'), s.depthRangeM, (v: { min: number; max: number }) => `${v.min}–${v.max} m`)}
        <Gap h={S.sm} />
        <Muted style={{ fontSize: 11 }}>{t('reg.disclaimer')}</Muted>
      </Card>
      <Button kind="ghost" label="FishBase ↗" onPress={() => { Linking.openURL(s.fishbaseUrl).catch(() => {}); }} />
    </Screen>
  );
}
