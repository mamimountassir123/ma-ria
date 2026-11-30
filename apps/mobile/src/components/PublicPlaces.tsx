import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { baseLang, customPlace, directionsUrl, osmUrl, PUBLIC_PLACE_ICON, PUBLIC_PLACES_SOURCE, type PublicPlace } from '@bhar/core';
import { Muted, Row, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S } from '@/lib/theme';

export const publicPlaceName = (p: PublicPlace, lang: string, t: (k: string) => string) =>
  (lang === 'ar' || lang === 'dar' ? p.nameAr ?? p.name : p.name) ?? t('pub.kind.' + p.kind);

/** A publicly known place (OpenStreetMap): name, type, access, "see the sea here", directions. */
export function PublicPlaceCard({ p }: { p: PublicPlace }) {
  const { t, lang, setCustomPlace } = useApp();
  const name = publicPlaceName(p, baseLang(lang) === 'ar' ? 'ar' : lang, t);
  const seeSea = () => { setCustomPlace(customPlace(name, p.lat, p.lon)); router.push('/'); };
  return (
    <View style={s.card}>
      <Row style={{ gap: S.md, flexWrap: 'nowrap' }}>
        <View style={s.icon}><Text style={{ fontSize: 28 }}>{PUBLIC_PLACE_ICON[p.kind]}</Text></View>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontWeight: '800', fontSize: 17 }} numberOfLines={2}>{name}</Txt>
          <Muted>
            {t('pub.kind.' + p.kind)}
            {p.access === 'private' || p.access === 'no' ? ` · 🚫 ${t('pub.access_private')}` : p.access ? ` · ✅ ${t('pub.access_public')}` : ''}
          </Muted>
        </View>
      </Row>
      <Row style={{ gap: S.sm, marginTop: S.sm, flexWrap: 'nowrap' }}>
        <Pressable onPress={seeSea} accessibilityRole="button" style={({ pressed }) => [s.btn, s.btnMain, pressed && { opacity: 0.85 }]}>
          <Text style={[s.btnText, { color: C.white }]} numberOfLines={1}>🌊 {t('pub.see_sea')}</Text>
        </Pressable>
        <Pressable onPress={() => { Linking.openURL(directionsUrl(p.lat, p.lon)).catch(() => {}); }} accessibilityRole="link" style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]}>
          <Text style={s.btnText} numberOfLines={1}>🧭 {t('spots.directions')}</Text>
        </Pressable>
      </Row>
      <Pressable onPress={() => { Linking.openURL(osmUrl(p)).catch(() => {}); }} accessibilityRole="link">
        <Muted style={{ fontSize: 12, marginTop: S.xs }}>© OpenStreetMap ↗</Muted>
      </Pressable>
    </View>
  );
}

export function PublicPlacesNote() {
  const { t } = useApp();
  return <Muted style={{ fontSize: 13 }}>{t('pub.note', { date: PUBLIC_PLACES_SOURCE.fetched })}</Muted>;
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, borderLeftWidth: 5, borderLeftColor: C.turquoise, padding: S.md, marginBottom: S.sm },
  icon: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.foam, alignItems: 'center', justifyContent: 'center' },
  btn: { flex: 1, minHeight: 44, borderRadius: R.sm, borderWidth: 2, borderColor: C.ocean, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.sm },
  btnMain: { backgroundColor: C.ocean },
  btnText: { fontSize: 15, fontWeight: '800', color: C.ocean },
});
