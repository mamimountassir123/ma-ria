import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { baitSource, BAITS, baseLang, searchBaits, SPECIES, type Bait, type BaitKind } from '@bhar/core';
import { BaitIcon } from '@/components/BaitIcon';
import { Chip, ChipRow, Field, Muted, Screen, SourcesLink } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S, themed } from '@/lib/theme';

type Filter = 'all' | BaitKind;
const FILTERS: { id: Filter; icon: string }[] = [
  { id: 'all', icon: '' }, { id: 'natural', icon: '🐟' }, { id: 'live', icon: '🪱' }, { id: 'artificial', icon: '✨' },
];
const KIND_COLOR: Record<BaitKind, string> = { natural: '#0E7C9E', live: '#C0392B', artificial: '#B26A00' };

/**
 * Appâts (الطعوم) : liste claire avec grandes icônes, recherche fr / ar / darija et filtres par type.
 * Appui sur un appât : les poissons cités pour cet appât. Usages relevés chez des pêcheurs marocains.
 */
export default function Baits() {
  const { t, lang } = useApp();
  const ar = baseLang(lang) === 'ar';
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => searchBaits(q).filter((b) => filter === 'all' || b.kind === filter), [q, filter]);
  const spName = (id: string) => { const s = SPECIES.find((x) => x.id === id); return s ? (ar ? s.arName : s.frName) : id; };
  const usedSources = Array.from(new Set(list.flatMap((b) => [...b.sources, ...b.darija.map((d) => d.source)])));

  return (
    <Screen title={`🪱 ${t('bait.title')}`}>
      <Field label={`🔎 ${t('common.search')}`} value={q} onChangeText={setQ} placeholder={t('bait.search_ph')} autoCorrect={false} autoCapitalize="none" />
      <ChipRow>
        {FILTERS.map((f) => <Chip key={f.id} label={`${f.icon ? f.icon + ' ' : ''}${t('bait.' + f.id)}`} active={filter === f.id} onPress={() => setFilter(f.id)} />)}
      </ChipRow>
      {list.map((b) => <BaitCard key={b.id} b={b} ar={ar} open={open === b.id} onPress={() => setOpen(open === b.id ? null : b.id)} spName={spName} />)}
      {list.length === 0 ? <Muted>{t('bait.none')}</Muted> : null}
      <Muted style={{ fontSize: 12, marginTop: S.sm }}>ℹ️ {t('bait.note')}</Muted>
      <SourcesLink items={usedSources.map((id) => baitSource(id)).filter((s) => s !== null).map((s) => ({ title: `${s.title} — ${s.publisher}`, url: s.url, detail: s.accessed }))} />
    </Screen>
  );
}

function BaitCard({ b, ar, open, onPress, spName }: { b: Bait; ar: boolean; open: boolean; onPress: () => void; spName: (id: string) => string }) {
  const { t } = useApp();
  const main = ar ? b.name.ar ?? b.name.fr : b.name.fr;
  const second = ar ? (b.name.ar ? b.name.fr : null) : b.name.ar;
  const darija = Array.from(new Set(b.darija.filter((d) => d.name !== b.name.ar).map((d) => d.name)));
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={main}
      style={({ pressed }) => [st.card, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}>
      <View style={st.row}>
        <BaitIcon id={b.icon} kind={b.kind} size={76} />
        <View style={{ flex: 1 }}>
          <Text style={st.name}>{main}</Text>
          {second ? <Text style={st.second}>{second}</Text> : null}
          {darija.length ? <Text style={st.darija}>🗣 {darija.join(' · ')}</Text> : null}
          <Text style={st.desc} numberOfLines={open ? undefined : 2}>{ar ? b.desc.ar : b.desc.fr}</Text>
          <View style={[st.kind, { backgroundColor: KIND_COLOR[b.kind] + '1F' }]}>
            <Text style={[st.kindText, { color: KIND_COLOR[b.kind] }]}>{t('bait.' + b.kind)}</Text>
          </View>
        </View>
        <Text style={st.chev}>{open ? '⌃' : '⌄'}</Text>
      </View>
      {open && b.species.length ? (
        <View style={{ marginTop: S.sm }}>
          <Text style={st.for}>🎣 {t('bait.for_species')}</Text>
          <View style={st.spRow}>
            {b.species.map((id) => (
              <Pressable key={id} onPress={() => router.push(`/species/${id}`)} accessibilityRole="link" style={({ pressed }) => [st.sp, pressed && { opacity: 0.8 }]}>
                <Text style={st.spText}>{spName(id)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const st = themed(() => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: S.md, marginBottom: S.md, borderWidth: 1, borderColor: C.border, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  row: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start' },
  name: { fontSize: 21, fontWeight: '900', color: C.deep },
  second: { fontSize: 14, color: C.muted, fontStyle: 'italic' },
  darija: { fontSize: 15, color: C.ocean, fontWeight: '800', marginTop: 2 },
  desc: { fontSize: 15, color: C.text, marginTop: 4, lineHeight: 21 },
  kind: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6 },
  kindText: { fontSize: 13, fontWeight: '800' },
  chev: { fontSize: 22, color: C.muted, marginTop: 4 },
  for: { fontSize: 14, fontWeight: '800', color: C.deep, marginBottom: 4 },
  spRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sp: { backgroundColor: C.foam, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  spText: { fontSize: 14, fontWeight: '700', color: C.deep },
}));
