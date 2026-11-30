import React from 'react';
import { Alert, Image, Platform, View } from 'react-native';
import { router } from 'expo-router';
import {
  baseLang, cityById, SEASONS, SPECIES, SPOT_PLACE_TYPES, SPOT_TECHNIQUES,
  type FishingSeason, type Lang, type SpotFilters, type SpotStatus,
} from '@bhar/core';
import type { FishingSpotSummary } from '@/lib/backend';
import { useApp } from '@/lib/app-context';
import { C, S } from '@/lib/theme';
import { Picker } from './Picker';
import { Badge, Card, Muted, Row, Txt } from './ui';

export const speciesName = (id: string, lang: Lang) => {
  const s = SPECIES.find((x) => x.id === id);
  return s ? (baseLang(lang) === 'ar' ? s.arName : s.frName) : id;
};
export const cityName = (id: string, lang: Lang) => cityById(id)?.name[baseLang(lang)] ?? id;

export const statusColor = (s: SpotStatus) =>
  s === 'published' ? { fg: C.ok, bg: '#E3F5EA' } : s === 'rejected' ? { fg: C.danger, bg: '#FDE7E7' } : { fg: C.warn, bg: '#FFF3DD' };

/** Confirmation that works on Android, iOS and Web. */
export function confirmAction(title: string, okLabel: string, cancelLabel: string, onOk: () => void) {
  if (Platform.OS === 'web') { if (globalThis.confirm?.(title)) onOk(); return; }
  Alert.alert(title, '', [{ text: cancelLabel, style: 'cancel' }, { text: okLabel, style: 'destructive', onPress: onOk }]);
}

export function SpotCard({ s, showStatus }: { s: FishingSpotSummary; showStatus?: boolean }) {
  const { t, lang } = useApp();
  return (
    <Card onPress={() => router.push(`/mesayed/${s.id}`)} accessibilityLabel={s.name}>
      <Row style={{ gap: S.md, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        {s.cover_url
          ? <Image source={{ uri: s.cover_url }} style={{ width: 72, height: 72, borderRadius: 10, backgroundColor: C.foam }} accessibilityIgnoresInvertColors />
          : <View style={{ width: 72, height: 72, borderRadius: 10, backgroundColor: C.foam, alignItems: 'center', justifyContent: 'center' }}><Txt style={{ fontSize: 30 }}>🎣</Txt></View>}
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '800' }} numberOfLines={2}>{s.name}</Txt>
          <Muted>{cityName(s.city_id, lang)} · {t('spots.place.' + s.place_type)}</Muted>
          <Txt numberOfLines={1} style={{ fontSize: 14, color: C.muted }}>{s.techniques.map((x) => t('spots.tech.' + x)).join(' · ')}</Txt>
          {s.species_ids.length ? <Txt numberOfLines={1} style={{ fontSize: 14, color: C.muted }}>🐟 {s.species_ids.map((x) => speciesName(x, lang)).join(', ')}</Txt> : null}
          {showStatus ? <Row style={{ marginTop: 4 }}><Badge label={t('spots.status.' + s.status)} {...statusColor(s.status)} /></Row> : null}
        </View>
      </Row>
    </Card>
  );
}

export type FilterState = Required<Pick<SpotFilters, 'place_type' | 'technique' | 'species_id' | 'season'>>;
export const NO_FILTERS: FilterState = { place_type: null, technique: null, species_id: null, season: null };

export function SpotFilterBar({ value, onChange }: { value: FilterState; onChange: (f: FilterState) => void }) {
  const { t, lang } = useApp();
  const set = <K extends keyof FilterState>(k: K) => (v: FilterState[K]) => onChange({ ...value, [k]: v });
  const any = t('spots.any');
  return (
    <View>
      <Picker label={t('spots.place_type')} value={value.place_type} onChange={set('place_type')}
        options={[{ value: null, label: any }, ...SPOT_PLACE_TYPES.map((x) => ({ value: x, label: t('spots.place.' + x) }))]} />
      <Picker label={t('spots.techniques')} value={value.technique} onChange={set('technique')}
        options={[{ value: null, label: any }, ...SPOT_TECHNIQUES.map((x) => ({ value: x, label: t('spots.tech.' + x) }))]} />
      <Picker label={t('spots.season')} value={value.season} onChange={set('season')}
        options={[{ value: null, label: any }, ...SEASONS.map((x: FishingSeason) => ({ value: x, label: t('season.' + x) }))]} />
      <Picker label={t('spots.species')} value={value.species_id} onChange={set('species_id')}
        options={[{ value: null, label: any }, ...SPECIES.map((x) => ({ value: x.id, label: speciesName(x.id, lang) }))]} />
    </View>
  );
}
