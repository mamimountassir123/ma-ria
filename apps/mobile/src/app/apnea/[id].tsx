import React from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { apneaText, disciplineById, spearStyleById, SPEAR_SPECIES, type GuidePoint } from '@bhar/core';
import { Basis, DifficultyDots, GuideHeaderCard, PointList, SpeciesMini } from '@/components/ApneaGuide';
import { AdviceBox, Button, Card, Empty, H2, Muted, Row, Screen, Section, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';

/** Fiche d'une discipline d'apnée ou d'un style de chasse. */
export default function ApneaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useApp();
  const d = disciplineById(String(id));
  const s = d ? null : spearStyleById(String(id));
  if (!d && !s) return <Screen><Empty text={t('common.na')} /></Screen>;
  const item = (d ?? s)!;
  // Information d'abord ; compétences, risques et précautions dans les conseils repliés.
  const info: [string, GuidePoint[]][] = d
    ? [['what', d.what], ['how', d.how], ['equipment', d.equipment], ['environment', d.environment]]
    : [['description', s!.description], ['environment', s!.environment], ['equipment', s!.equipment], ['techniques', s!.techniques]];
  const advice: [string, GuidePoint[], boolean?][] = d
    ? [['risks', d.risks, true], ['skills', d.skills], ['physical', d.physical]]
    : [['dangers', s!.dangers, true], ['conditions', s!.conditions], ['experience', s!.experience]];

  return (
    <Screen title={`${item.icon} ${apneaText(item.name, lang)}`}>
      <GuideHeaderCard icon={item.icon} title={`${d ? d.code + ' · ' : ''}${apneaText(item.name, lang)}`}>
        <Row style={{ gap: S.sm, alignItems: 'center', marginTop: 4 }}>
          <Text style={{ color: '#E8F4FF' }}>{t('apg.difficulty')}</Text>
          <DifficultyDots level={item.difficulty} />
        </Row>
        {d ? <Text style={{ color: '#E8F4FF', marginTop: 4 }}>{t('apg.family.' + d.family)} · {t('apg.status_d.' + d.status)}</Text> : null}
        <Text style={{ color: '#BFD9EA', fontSize: 12, marginTop: 2 }}>{t('apg.difficulty_note')}</Text>
      </GuideHeaderCard>

      {item.expertOnly ? (
        <Card style={{ backgroundColor: C.dangerBg, borderColor: C.danger }}>
          <Txt style={{ fontWeight: '900', color: C.danger }}>⛔ {t('apg.expert_only')}</Txt>
        </Card>
      ) : null}
      {info.map(([k, pts]) => (
        <Section key={k} title={t('apg.s.' + k)}>
          <PointList points={pts} />
        </Section>
      ))}

      {s && s.species.length ? (
        <Section title={`🐟 ${t('apg.s.species')}`}>
          {s.species.map((x) => (
            <View key={x.speciesId}>
              <SpeciesMini id={x.speciesId} sub={apneaText(x.why, lang)} />
              {SPEAR_SPECIES.find((n) => n.speciesId === x.speciesId)?.protection.map((p, k) => (
                <Muted key={k} style={{ fontSize: 14, marginTop: -4, marginBottom: S.sm }}>ℹ️ {apneaText(p.text, lang)}</Muted>
              ))}
              <View style={{ marginTop: -6, marginBottom: S.sm }}><Basis basis={x.basis} sources={x.sources} /></View>
            </View>
          ))}
          <Muted style={{ fontSize: 12 }}>{t('apg.species_note')}</Muted>
        </Section>
      ) : null}

      <AdviceBox>
        <Txt style={{ fontWeight: '800' }}>👥 {t('apg.never_alone')}</Txt>
        {advice.map(([k, pts, warn]) => (
          <View key={k}>
            <H2>{t('apg.s.' + k)}</H2>
            <PointList points={pts} warn={warn} />
          </View>
        ))}
        <Txt style={{ fontWeight: '700' }}>📜 {t('apg.law')}</Txt>
      </AdviceBox>
      <View style={{ height: S.sm }} />
      <Button kind="secondary" icon="🌤️" label={t('apg.conditions')} onPress={() => router.push('/apnea')} />
      <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('apg.to_verify')} FFESSM · {t('apg.scope_france')}.</Muted>
    </Screen>
  );
}
