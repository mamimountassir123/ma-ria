import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { guideById, PUBLIC_PLACES, type Species } from '@bhar/core';
import { Screen, Section } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S, themed } from '@/lib/theme';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function Fishing() {
  const { t, backend } = useApp();
  const [species, setSpecies] = useState<Species[]>([]);
  useEffect(() => { backend.listSpecies().then(setSpecies).catch(() => {}); }, [backend]);

  return (
    <Screen title={t('tab.fishing')}>
      <Section title={'📍 ' + t('fishtile.where')}>
        <View style={st.grid}>
          <FeatureTile icon="📍" title={t('fish.mesayed')} desc={t('fishtile.mesayed', { n: PUBLIC_PLACES.length })} onPress={() => router.push('/mesayed')} />
          <FeatureTile icon="🗺️" title={t('tile.map')} desc={t('fishtile.map')} onPress={() => router.push('/map')} />
        </View>
      </Section>
      <Section title={'🌊 ' + t('fishtile.at_sea')}>
        <View style={st.grid}>
          <FeatureTile icon="🚤" title={t('fish.guide_boat')} desc={t('fishtile.boat', { n: guideById('boat')?.rigs.length ?? 0 })} onPress={() => router.push('/guide/boat')} />
          <FeatureTile icon="🤿" title={t('fish.diving')} desc={t('fishtile.diving')} onPress={() => router.push('/diving')} />
          <FeatureTile icon="🧭" title={t('week.title')} desc={t('week.tile')} onPress={() => router.push('/week')} />
        </View>
      </Section>
      <Section title={'📚 ' + t('fishtile.learn')}>
        <View style={st.grid}>
          <FeatureTile icon="🪱" title={t('bait.title')} desc={t('bait.tile')} onPress={() => router.push('/baits')} />
          <FeatureTile icon="🐟" title={t('fish.species_db')} desc={t('fishtile.species', { n: species.length || '—' })} onPress={() => router.push('/species')} />
          <FeatureTile icon="🪝" title={t('fish.guide_spinning')} desc={t('fishtile.guide', { n: guideById('spinning')?.rigs.length ?? 0 })} onPress={() => router.push('/guide/spinning')} />
          <FeatureTile icon="🏖️" title={t('fish.guide_surfcasting')} desc={t('fishtile.guide', { n: guideById('surfcasting')?.rigs.length ?? 0 })} onPress={() => router.push('/guide/surfcasting')} />
          <FeatureTile icon="⚖️" title={t('fish.regulation')} desc={t('fishtile.regulation')} onPress={() => router.push('/regulation')} />
          <FeatureTile icon="📅" title={t('fish.calendar')} desc={t('fishtile.calendar')} onPress={() => router.push('/calendar')} />
          <FeatureTile icon="🧠" title={t('fishtile.smart_guide_title')} desc={t('fishtile.smart_guide')} onPress={() => router.push('/smart-guide')} />
          <FeatureTile icon="🤿" title={t('apg.title')} desc={t('apg.tile')} onPress={() => router.push('/apnea')} />
        </View>
      </Section>
      <Section title={'🧰 ' + t('fishtile.tools')}>
        <View style={st.grid}>
          <FeatureTile icon="🌙" title={t('fish.solunar_cal')} desc={t('fishtile.solunar')} onPress={() => router.push('/solunar')} />
          <FeatureTile icon="📓" title={t('fish.logbook')} desc={t('fishtile.logbook')} onPress={() => router.push('/logbook')} />
          <FeatureTile icon="🔔" title={t('alerts.title')} desc={t('fishtile.alerts')} onPress={() => router.push('/alerts')} />
          <FeatureTile icon="💬" title={t('assistant.title')} desc={t('fishtile.assistant')} onPress={() => router.push('/assistant')} />
        </View>
      </Section>
    </Screen>
  );
}

/** Tile with icon, title and a short sentence saying what you get there. */
function FeatureTile({ icon, title, desc, onPress }: { icon: string; title: string; desc: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title + '. ' + desc}
      style={({ pressed }) => [st.tile, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
      <Text style={{ fontSize: 34 }}>{icon}</Text>
      <Text style={st.tileTitle} numberOfLines={2}>{title}</Text>
      <Text style={st.tileDesc} numberOfLines={3}>{desc}</Text>
    </Pressable>
  );
}

const st = themed(() => StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  tile: { flexBasis: '46%', flexGrow: 1, minHeight: 132, margin: 5, padding: S.md, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  tileTitle: { fontSize: 16, fontWeight: '900', color: C.deep, marginTop: 4 },
  tileDesc: { fontSize: 13, color: C.muted, marginTop: 2, lineHeight: 18 },
}));
