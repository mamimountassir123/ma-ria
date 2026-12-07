import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  baseLang, EDITORIAL_ORDER, editorialTier, profileCoasts, profileFor, searchSpecies, sortByEditorialOrder,
  type GuideTechnique, type Species,
} from '@bhar/core';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { speciesImage } from '@/lib/speciesImages';
import { Chip, ChipRow, Field, Loading, Muted, Screen } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S, themed } from '@/lib/theme';

/** Filtres : uniquement à partir des informations sourcées des fiches (fishing_profiles). */
type Filter = 'popular' | 'all' | 'surfcasting' | 'spinning' | 'shore_jigging' | 'lrf' | 'float' | 'bottom' | 'boat' | 'atlantic' | 'mediterranean';
const FILTERS: Filter[] = ['all', 'popular', 'surfcasting', 'spinning', 'shore_jigging', 'lrf', 'float', 'bottom', 'boat', 'atlantic', 'mediterranean'];
const TECH_FILTER: Partial<Record<Filter, GuideTechnique[]>> = {
  surfcasting: ['surfcasting'], spinning: ['spinning', 'popping'], shore_jigging: ['shore_jigging'], lrf: ['lrf'],
  float: ['float', 'pelote'], bottom: ['bottom_rocks', 'boat_bottom'], boat: ['boat_bottom', 'boat_jigging', 'slow_jigging', 'trolling'],
};

export default function SpeciesList() {
  const { t, lang, backend } = useApp();
  const [list, setList] = useState<Species[] | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  useEffect(() => { backend.listSpecies().then(setList).catch(() => setList([])); }, [backend]);

  const label = (f: Filter) => {
    if (f === 'popular') return `⭐ ${t('sl.popular')}`;
    if (f === 'all') return t('sl.all');
    if (f === 'atlantic' || f === 'mediterranean') return `🌍 ${t('sl.coast.' + f)}`;
    if (f === 'bottom') return t('sl.tech.bottom');
    if (f === 'boat') return `🚤 ${t('sl.tech.boat')}`;
    return t('sg.tech.' + f);
  };

  const groups = useMemo(() => {
    if (!list) return [];
    const keep = (sp: Species) => {
      const p = profileFor(sp.id);
      if (q.trim()) return true; // une recherche porte sur toutes les espèces
      if (filter === 'popular') return EDITORIAL_ORDER.some((x) => x.speciesId === sp.id);
      if (filter === 'all') return true;
      if (filter === 'atlantic' || filter === 'mediterranean') return profileCoasts(p).includes(filter);
      const techs = TECH_FILTER[filter] ?? [];
      return (p?.techniques ?? []).some((x) => techs.includes(x.technique));
    };
    const { fish, cephalopods } = sortByEditorialOrder(searchSpecies(q, list).filter(keep));
    const tier = (n: 1 | 2 | 3) => fish.filter((x) => editorialTier(x.id) === n);
    return [
      { title: t('sl.tier.1'), items: tier(1) },
      { title: t('sl.tier.2'), items: tier(2) },
      { title: t('sl.tier.3'), items: tier(3) },
      { title: t('sl.others'), items: fish.filter((x) => editorialTier(x.id) === null) },
      { title: t('sl.cephalopods'), items: cephalopods },
    ].filter((g) => g.items.length);
  }, [list, q, filter, t]);

  if (!list) return <Screen><Loading /></Screen>;
  const ar = baseLang(lang) === 'ar';
  return (
    <Screen title={`🐟 ${t('tile.species')}`}>
      <Field label={`🔎 ${t('common.search')}`} value={q} onChangeText={setQ} placeholder={t('species.search_placeholder')} />
      <ChipRow>{FILTERS.map((f) => <Chip key={f} label={label(f)} active={filter === f} onPress={() => setFilter(f)} />)}</ChipRow>
      <Muted style={{ fontSize: 12 }}>{t('sl.order_note')} {t('sl.filter_note')}</Muted>
      {groups.map((g) => (
        <View key={g.title}>
          <Text style={s.group}>{g.title}</Text>
          <View style={s.grid}>
            {g.items.map((sp) => {
              const photo = speciesImage(sp.id, sp.photoUrl);
              return (
                <Pressable key={sp.id} onPress={() => router.push(`/species/${sp.id}`)} accessibilityRole="button" accessibilityLabel={ar ? sp.arName : sp.frName}
                  style={({ pressed }) => [s.card, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}>
                  {photo ? <Image source={photo} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" /> : <SeaBg />}
                  {/* Dégradé sombre en bas : le nom reste lisible sur toutes les photos */}
                  <Svg style={StyleSheet.absoluteFill} viewBox="0 0 10 10" preserveAspectRatio="none">
                    <Defs><LinearGradient id="spshade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.3" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#000" stopOpacity="0.78" /></LinearGradient></Defs>
                    <Rect width="10" height="10" fill="url(#spshade)" />
                  </Svg>
                  {!photo ? <Text style={s.noPhotoIcon}>🐟</Text> : null}
                  <View style={s.label}>
                    <Text style={s.name} numberOfLines={1}>{ar ? sp.arName : sp.frName}</Text>
                    <Text style={s.sub} numberOfLines={1}>{ar ? sp.frName : sp.scientificName}</Text>
                    {sp.darija[0] ? <Text style={s.darija} numberOfLines={1}>🗣 {sp.darija[0].arabic ?? sp.darija[0].name}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      {groups.length === 0 ? <Muted>{t('species.no_data')}</Muted> : null}
    </Screen>
  );
}

const s = themed(() => StyleSheet.create({
  group: { fontSize: 15, fontWeight: '900', color: C.deep, marginTop: S.md, marginBottom: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  card: { flexBasis: '46%', flexGrow: 1, maxWidth: '50%', aspectRatio: 1.35, margin: 5, backgroundColor: '#0E5F86', borderRadius: R.lg, overflow: 'hidden' },
  noPhotoIcon: { position: 'absolute', top: 30, alignSelf: 'center', fontSize: 56 },
  label: { position: 'absolute', left: 10, right: 10, bottom: 10 },
  name: { fontSize: 18, fontWeight: '900', color: '#fff', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 },
  sub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', fontStyle: 'italic' },
  darija: { fontSize: 14, color: '#FFD27A', fontWeight: '800', marginTop: 2 },
}));

/** Fond « mer » pour une espèce sans photo. */
function SeaBg() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs><LinearGradient id="seabg" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#3FB6D9" /><Stop offset="1" stopColor="#0B4F7A" /></LinearGradient></Defs>
      <Rect width="100" height="100" fill="url(#seabg)" />
      <Path d="M0 30 Q25 24 50 30 T100 30 V34 Q75 28 50 34 T0 34Z" fill="#fff" opacity="0.18" />
    </Svg>
  );
}
