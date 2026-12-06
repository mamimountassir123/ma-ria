import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { baseLang, type TechniqueGuide } from '@bhar/core';
import { Badge, H2, Muted, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S, themed } from '@/lib/theme';

const ICON: Record<string, string> = { spinning: '🪝', surfcasting: '🎣' };

/** "Adapted rigs": the rig names of the matching technique guides, with a link to each full guide. */
export function RigsSection({ guides, note }: { guides: TechniqueGuide[]; note?: string }) {
  const { t, lang } = useApp();
  if (!guides.length) return null;
  const L = baseLang(lang);
  return (
    <View style={{ marginTop: S.md }}>
      <H2>🎣 {t('rigs.title')}</H2>
      {note ? <Muted style={{ marginTop: 2 }}>{note}</Muted> : null}
      {guides.map((g) => (
        <Pressable key={g.id} onPress={() => router.push(`/guide/${g.id}`)} accessibilityRole="button" style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
            <Text style={{ fontSize: 26 }}>{ICON[g.id] ?? '🎣'}</Text>
            <Txt style={{ fontWeight: '800', flex: 1 }}>{g.title[L]}</Txt>
            {g.verification !== 'verified' ? <Badge label={t('rigs.to_validate')} fg={C.riskModerate} bg={C.riskModerateBg} /> : null}
          </View>
          {g.rigs.map((r, k) => <Txt key={k} style={{ marginTop: 4 }}>• {r.name[L]}</Txt>)}
          <Text style={s.link}>{t('rigs.see_guide')} ›</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  card: { marginTop: S.sm, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.foam },
  link: { marginTop: S.sm, fontSize: 15, fontWeight: '800', color: C.ocean },
}));
