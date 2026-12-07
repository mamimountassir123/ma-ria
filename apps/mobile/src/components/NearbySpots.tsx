import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { baseLang, feedingForDay, feedingNow, formatHM, publicPlacesNear, type PublicPlace, type PublicPlaceKind } from '@bhar/core';
import { GestureIsland } from '@/components/GestureIsland';
import { PlaceScene } from '@/components/PlaceScene';
import { publicPlaceName } from '@/components/PublicPlaces';
import { useApp } from '@/lib/app-context';
import { C, S, themed } from '@/lib/theme';

const KINDS: PublicPlaceKind[] = ['fishing', 'jetty', 'breakwater', 'port', 'beach', 'cape'];

/**
 * « Spots près de vous » : lieux publics connus (OpenStreetMap) autour du lieu choisi, en grandes cartes,
 * avec la distance et la prochaine période de nourrissage (méthode solunaire, indicative).
 * Aucune note de qualité inventée.
 */
export function NearbySpots({ utcOffsetSeconds }: { utcOffsetSeconds: number }) {
  const { t, lang, place } = useApp();
  const spots = useMemo(() => publicPlacesNear(place.lat, place.lon, 30, KINDS).filter((p) => p.name || p.nameAr).slice(0, 8), [place]);
  const next = useMemo(() => {
    const now = Date.now();
    const local = new Date(now + utcOffsetSeconds * 1000).toISOString().slice(0, 10);
    const day = feedingForDay(local, place.lat, place.lon, utcOffsetSeconds);
    const r = feedingNow(day.periods, now);
    return r.current ? { now: true, ts: r.current.end } : r.next ? { now: false, ts: r.next.start } : null;
  }, [place, utcOffsetSeconds]);
  if (!spots.length) return null;
  const name = (p: PublicPlace) => publicPlaceName(p, baseLang(lang) === 'ar' ? 'ar' : lang, t);
  return (
    <View style={{ marginTop: S.lg }}>
      <Text style={st.title}>📍 {t('near.title')}</Text>
      <GestureIsland>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.md, paddingVertical: S.sm, paddingEnd: S.lg }}>
          {spots.map((p) => (
            <Pressable key={p.id} onPress={() => router.push(`/mesayed/city/${p.cityId}`)} accessibilityRole="button" accessibilityLabel={name(p)}
              style={({ pressed }) => [st.card, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}>
              {/* illustration dessinée selon le type de lieu (pas une photo : aucune source à afficher) */}
              <PlaceScene kind={p.kind} id={p.id} />
              <View style={st.top}>
                <View style={st.pill}><Text style={st.pillText}>{t('pub.kind.' + p.kind)}</Text></View>
                <View style={[st.pill, { backgroundColor: '#F07A1A' }]}><Text style={[st.pillText, { color: '#fff' }]}>{p.km} km</Text></View>
              </View>
              <View style={st.bottom}>
                <Text style={st.name} numberOfLines={2}>{name(p)}</Text>
                {next ? <Text style={st.sub}>🐟 {next.now ? t('near.feeding_until', { t: formatHM(next.ts, utcOffsetSeconds) }) : t('near.next_feeding', { t: formatHM(next.ts, utcOffsetSeconds) })}</Text> : null}
              </View>
              <View style={st.arrow}><Text style={{ fontSize: 18, fontWeight: '900', color: '#06325A' }}>{lang === 'fr' || lang === 'en' ? '→' : '←'}</Text></View>
            </Pressable>
          ))}
        </ScrollView>
      </GestureIsland>
      <Text style={st.note}>© OpenStreetMap · {t('near.note')}</Text>
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  title: { fontSize: 20, fontWeight: '900', color: C.deep },
  card: { width: 290, height: 185, borderRadius: 20, overflow: 'hidden', backgroundColor: '#1593B8' },
  top: { flexDirection: 'row', justifyContent: 'space-between', padding: 10 },
  pill: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, fontWeight: '800', color: '#06325A' },
  bottom: { position: 'absolute', start: 14, end: 58, bottom: 14 },
  name: { fontSize: 22, fontWeight: '900', color: '#fff', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 },
  sub: { fontSize: 14, fontWeight: '800', color: '#fff', marginTop: 2, textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6 },
  arrow: { position: 'absolute', end: 12, bottom: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 11, color: C.muted },
}));
