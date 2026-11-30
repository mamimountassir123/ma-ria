import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { baseLang, guideById, guideSource, type GuideItem, type GuideText } from '@bhar/core';
import { Badge, Button, Card, Gap, Muted, Row, Screen, Section, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { RigDiagram } from '@/components/RigDiagram';
import { C, S } from '@/lib/theme';

/** Guide d'une technique : montages, conseils, sécurité. Chaque élément affiche ses sources. */
export default function GuideScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useApp();
  const g = guideById(String(id));
  const L = baseLang(lang);
  if (!g) return <Screen><Muted>{t('guide.not_found')}</Muted></Screen>;

  const tx = (x: GuideText) => x[L];
  const refs = (ids: string[]) => (
    <Muted style={{ fontSize: 11, marginTop: 2 }}>{t('common.source')} : {ids.join(', ')}</Muted>
  );
  const list = (items: GuideItem[], bullet: string) => items.map((it, i) => (
    <View key={i} style={{ paddingVertical: S.xs }}>
      <Txt>{bullet} {tx(it.text)}</Txt>
      {refs(it.sources)}
    </View>
  ));
  const usedSources = Array.from(new Set([
    ...g.intro.sources, ...g.rigs.flatMap((r) => r.sources), ...g.tips.flatMap((x) => x.sources), ...g.safety.flatMap((x) => x.sources),
  ])).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

  return (
    <Screen title={tx(g.title)}>
      <Card>
        <Txt>{tx(g.intro.text)}</Txt>
        {refs(g.intro.sources)}
        {g.verification !== 'verified' ? (
          <Row style={{ gap: 6, marginTop: S.sm, flexWrap: 'wrap' }}>
            <Badge label={t('guide.to_validate')} fg={C.warn} bg={C.warnBg} />
            <Muted style={{ fontSize: 12, flex: 1 }}>{t('guide.to_validate_note')}</Muted>
          </Row>
        ) : null}
      </Card>

      <Card style={{ backgroundColor: C.warnBg, borderColor: C.warnBg, marginTop: S.md }}>
        <Txt style={{ fontWeight: '700' }}>⚠️ {t('guide.safety_first')}</Txt>
        <Gap h={S.sm} />
        <Button kind="secondary" label={t('guide.check_safety')} onPress={() => router.push('/')} />
      </Card>

      <Section title={`🪝 ${t('guide.rigs')}`}>
        {g.rigs.map((r, i) => (
          <Card key={i} style={{ marginBottom: S.sm }}>
            <Txt style={{ fontWeight: '700', fontSize: 17 }}>{tx(r.name)}</Txt>
            <RigDiagram id={r.diagram} title={tx(r.name)} />
            <Txt style={{ marginTop: 8 }}>{tx(r.what)}</Txt>
            {r.when ? <><Muted style={{ marginTop: S.sm, fontWeight: '700' }}>{t('guide.when')}</Muted><Txt>{tx(r.when)}</Txt></> : null}
            {r.parts ? <><Muted style={{ marginTop: S.sm, fontWeight: '700' }}>{t('guide.parts')}</Muted><Txt>{tx(r.parts)}</Txt></> : null}
            {refs(r.sources)}
          </Card>
        ))}
      </Section>

      <Section title={`💡 ${t('guide.tips')}`}>
        <Card>{list(g.tips, '•')}</Card>
      </Section>

      <Section title={`🛟 ${t('guide.safety')}`}>
        <Card>{list(g.safety, '⚠️')}</Card>
      </Section>

      <Section title={`📚 ${t('guide.sources')}`}>
        <Card>
          {usedSources.map((sid) => {
            const s = guideSource(sid);
            return s ? (
              <Pressable key={sid} accessibilityRole="link" onPress={() => { Linking.openURL(s.url).catch(() => {}); }} style={{ paddingVertical: 4 }}>
                <Txt style={{ color: C.ocean, fontSize: 13 }}>{sid} — {s.title} ↗</Txt>
                <Muted style={{ fontSize: 11 }}>{t('guide.accessed', { date: s.accessed })}</Muted>
              </Pressable>
            ) : null;
          })}
          <Gap h={S.sm} />
          <Muted style={{ fontSize: 12 }}>{t('guide.no_rules')}</Muted>
        </Card>
      </Section>
    </Screen>
  );
}
