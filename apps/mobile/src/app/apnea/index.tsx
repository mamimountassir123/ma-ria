import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { apneaText, currentHourIndex, DISCIPLINES, SAFETY_RULES, SPEAR_SPECIES, SPEAR_STYLES, spearStylesForSpecies, type Difficulty, type LText } from '@bhar/core';
import { ApneaConditionsCard, Basis, DifficultyDots, GuideHeaderCard, SpeciesMini } from '@/components/ApneaGuide';
import { ClarityCard } from '@/components/Clarity';
import { PlacePicker } from '@/components/PlacePicker';
import { Card, ErrorBox, Loading, Muted, Row, Screen, Section, SourceNote, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { useForecast } from '@/lib/marine';
import { C, R, S } from '@/lib/theme';

/**
 * Guide « Apnée & chasse sous-marine » : sécurité d'abord, conditions du moment (moteur safety.ts),
 * disciplines AIDA, styles de chasse, espèces. Contenu sourcé ou marqué « conseil général ».
 */
export default function ApneaGuide() {
  const { t, lang, place } = useApp();
  // 3 jours d'historique : nécessaires à l'indice de clarté
  const { data, error, loading, reload } = useForecast(place.lat, place.lon, 7, 3);

  return (
    <Screen title={`🤿 ${t('apg.title')}`} refreshing={loading} onRefresh={reload}>
      <GuideHeaderCard icon="🌊" title={t('apg.title')}>
        <Text style={{ color: '#E8F4FF', fontSize: 15 }}>{t('apg.intro')}</Text>
      </GuideHeaderCard>

      {/* 1. Sécurité, toujours en premier */}
      <Section title={`🛟 ${t('apg.safety')}`}>
        {SAFETY_RULES.map((r) => (
          <Card key={r.id} style={{ marginBottom: S.sm, backgroundColor: r.id === 'never_alone' || r.id === 'blackout' ? C.dangerBg : C.card }}>
            <Row style={{ gap: S.sm, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
              <Text style={{ fontSize: 24 }}>{r.icon}</Text>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: r.id === 'never_alone' ? '900' : '600' }}>{apneaText(r.text, lang)}</Txt>
                <Basis basis={r.basis} sources={r.sources} />
              </View>
            </Row>
          </Card>
        ))}
      </Section>

      {/* 2. Conditions du moment */}
      <Section title={`🌤️ ${t('apg.conditions')}`}>
        <PlacePicker />
        <View style={{ height: S.sm }} />
        {loading && !data ? <Loading /> : null}
        {error && !data ? <ErrorBox message={error} onRetry={reload} /> : null}
        {data ? (
          <>
            <ApneaConditionsCard hours={data.hours} index={currentHourIndex(data.hours)} />
            <View style={{ height: S.sm }} />
            <ClarityCard hours={data.hours} region={place.region} />
            <SourceNote provenance={data.provenance} />
          </>
        ) : null}
      </Section>

      {/* 3. Disciplines d'apnée */}
      <Section title={`🧜 ${t('apg.disciplines')}`}>
        <View style={st.grid}>
          {DISCIPLINES.map((d) => (
            <GuideTile key={d.id} id={d.id} icon={d.icon} code={d.code} name={d.name} difficulty={d.difficulty} expert={d.expertOnly}
              sub={t('apg.family.' + d.family)} />
          ))}
        </View>
      </Section>

      {/* 4. Styles de chasse */}
      <Section title={`🎯 ${t('apg.styles')}`}>
        <View style={st.grid}>
          {SPEAR_STYLES.map((s) => (
            <GuideTile key={s.id} id={s.id} icon={s.icon} name={s.name} difficulty={s.difficulty} expert={s.expertOnly} />
          ))}
        </View>
      </Section>

      {/* 5. Espèces */}
      <Section title={`🐟 ${t('apg.species')}`}>
        {SPEAR_SPECIES.map((n) => (
          <SpeciesMini key={n.speciesId} id={n.speciesId}
            sub={`${apneaText(n.points[0].text, lang)}${spearStylesForSpecies(n.speciesId).length ? '\n🎯 ' + spearStylesForSpecies(n.speciesId).map((s) => apneaText(s.name, lang)).join(' · ') : ''}`} />
        ))}
        <Muted style={{ fontSize: 12 }}>{t('apg.species_note')}</Muted>
      </Section>

      <Card style={{ marginTop: S.md, backgroundColor: C.warmBg }}>
        <Txt style={{ fontWeight: '700' }}>📜 {t('apg.law')}</Txt>
      </Card>
      <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('apg.to_verify')} FFESSM · {t('apg.scope_france')}.</Muted>
    </Screen>
  );
}

function GuideTile({ id, icon, code, name, difficulty, expert, sub }: { id: string; icon: string; code?: string; name: LText; difficulty: Difficulty; expert: boolean; sub?: string }) {
  const { t, lang } = useApp();
  return (
    <Pressable onPress={() => router.push(`/apnea/${id}`)} accessibilityRole="button" accessibilityLabel={apneaText(name, lang)}
      style={({ pressed }) => [st.tile, expert && { borderColor: C.danger }, pressed && { opacity: 0.85 }]}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 30 }}>{icon}</Text>
        {code ? <Text style={st.code}>{code}</Text> : null}
      </Row>
      <Text style={st.name} numberOfLines={2}>{apneaText(name, lang)}</Text>
      {sub ? <Muted style={{ fontSize: 13 }}>{sub}</Muted> : null}
      <View style={{ marginTop: 6 }}><DifficultyDots level={difficulty} /></View>
      {expert ? <Text style={{ color: C.danger, fontSize: 12, fontWeight: '800', marginTop: 4 }}>⛔ {t('apg.expert_short')}</Text> : null}
    </Pressable>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  tile: { flexBasis: '46%', flexGrow: 1, maxWidth: '50%', margin: 5, padding: S.sm, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border },
  code: { fontSize: 13, fontWeight: '900', color: C.ocean, backgroundColor: C.foam, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  name: { fontSize: 16, fontWeight: '900', color: C.deep, marginTop: 4 },
});
