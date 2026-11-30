import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { baseLang, searchSpecies, type Species } from '@bhar/core';
import { speciesImage } from '@/lib/speciesImages';
import { Field, Loading, Muted, Screen } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S } from '@/lib/theme';

export default function SpeciesList() {
  const { t, lang, backend } = useApp();
  const [list, setList] = useState<Species[] | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { backend.listSpecies().then(setList).catch(() => setList([])); }, [backend]);
  if (!list) return <Screen><Loading /></Screen>;
  const shown = searchSpecies(q, list);
  const ar = baseLang(lang) === 'ar';
  return (
    <Screen title={`🐟 ${t('tile.species')}`}>
      <Field label={`🔎 ${t('common.search')}`} value={q} onChangeText={setQ} placeholder={t('species.search_placeholder')} />
      <View style={s.grid}>
        {shown.map((sp) => {
          const photo = speciesImage(sp.id, sp.photoUrl);
          return (
            <Pressable key={sp.id} onPress={() => router.push(`/species/${sp.id}`)} accessibilityRole="button" accessibilityLabel={ar ? sp.arName : sp.frName}
              style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}>
              {photo ? <Image source={photo} style={s.photo} resizeMode="cover" /> : <View style={[s.photo, s.noPhoto]}><Text style={{ fontSize: 44 }}>🐟</Text></View>}
              <View style={{ padding: S.sm }}>
                <Text style={s.name} numberOfLines={1}>{ar ? sp.arName : sp.frName}</Text>
                <Text style={s.sub} numberOfLines={1}>{ar ? sp.frName : sp.arName}</Text>
                {sp.darija[0] ? <Text style={s.darija} numberOfLines={1}>🗣 {sp.darija[0].arabic ?? sp.darija[0].name}</Text> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      {shown.length === 0 ? <Muted>{t('species.no_data')}</Muted> : null}
    </Screen>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  card: { flexBasis: '46%', flexGrow: 1, maxWidth: '50%', margin: 5, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, overflow: 'hidden' },
  photo: { width: '100%', height: 120, backgroundColor: C.foam },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 17, fontWeight: '900', color: C.deep },
  sub: { fontSize: 14, color: C.muted },
  darija: { fontSize: 14, color: C.ocean, fontWeight: '700', marginTop: 2 },
});
