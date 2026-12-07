import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { router } from 'expo-router';
import { baseLang, feedingForDay, feedingNow, formatHM, placePhoto, publicPlacesNear, type PublicPlace, type PublicPlaceKind } from '@bhar/core';
import { GestureIsland } from '@/components/GestureIsland';
import { publicPlaceName } from '@/components/PublicPlaces';
import { useApp } from '@/lib/app-context';
import { C, S, themed } from '@/lib/theme';

// Photos par type de lieu, livrées avec l'app (hors ligne) ; crédits dans core/place_photos.ts.
const PHOTO_FILES = {
  port: require('../../assets/places/port.jpg'), beach: require('../../assets/places/beach.jpg'), cape: require('../../assets/places/cape.jpg'),
  rocks: require('../../assets/places/rocks.jpg'), harbour: require('../../assets/places/harbour.jpg'),
};

/** Photo du type de lieu + dégradé sombre en bas (texte toujours lisible) ; sinon l'illustration. */
function Background({ kind, id }: { kind: PublicPlaceKind; id: string }) {
  const ph = placePhoto(kind);
  if (!ph) return <Scene kind={kind} id={id} />;
  const g = `ph-${id.replace(/\W/g, '')}`;
  return (
    <>
      <Image source={PHOTO_FILES[ph.file]} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} />
      <Svg width="100%" height="100%" viewBox="0 0 10 10" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs><LinearGradient id={g} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000" stopOpacity="0.25" /><Stop offset="0.4" stopColor="#000" stopOpacity="0" /><Stop offset="0.55" stopColor="#000" stopOpacity="0.15" /><Stop offset="1" stopColor="#000" stopOpacity="0.8" /></LinearGradient></Defs>
        <Rect width="10" height="10" fill={`url(#${g})`} />
      </Svg>
    </>
  );
}

const KINDS: PublicPlaceKind[] = ['fishing', 'jetty', 'breakwater', 'port', 'beach', 'cape'];

/** Fond illustré selon le type de lieu (plage, port, cap, jetée…) : une illustration, pas une photo du lieu. */
function Scene({ kind, id }: { kind: PublicPlaceKind; id: string }) {
  const pal: Record<string, [string, string, string]> = {
    beach: ['#FF9A5A', '#FFD59A', '#1FA3C8'],
    port: ['#3A7BD5', '#9FD3F5', '#0F5E9C'],
    cape: ['#F58A4B', '#FDC37A', '#137FA6'],
    jetty: ['#5B8DEF', '#BFE3FF', '#1386B5'],
    breakwater: ['#4B79C9', '#AEDBF7', '#0E6E9C'],
    fishing: ['#F07A3A', '#FFC98B', '#1593B8'],
  };
  const [top, bottom, sea] = pal[kind] ?? pal.fishing;
  const g = `sky-${id.replace(/\W/g, '')}`;
  const shade = `shade-${id.replace(/\W/g, '')}`;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={g} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={top} /><Stop offset="1" stopColor={bottom} /></LinearGradient>
        <LinearGradient id={shade} x1="0" y1="0" x2="0" y2="1"><Stop offset="0.35" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#000" stopOpacity="0.62" /></LinearGradient>
      </Defs>
      <Rect width="300" height="170" fill={`url(#${g})`} />
      <Circle cx="225" cy="62" r="24" fill="#FFF3C4" opacity="0.9" />
      <Rect y="88" width="300" height="82" fill={sea} />
      <Path d="M0 100 Q25 94 50 100 T100 100 T150 100 T200 100 T250 100 T300 100 V108 H0Z" fill="#fff" opacity="0.25" />
      <Path d="M0 122 Q30 115 60 122 T120 122 T180 122 T240 122 T300 122 V128 H0Z" fill="#fff" opacity="0.18" />
      {kind === 'beach' ? <Path d="M0 140 Q90 118 180 134 T300 128 V170 H0Z" fill="#F2D59B" /> : null}
      {kind === 'cape' ? <Path d="M0 170 V96 L30 78 L58 92 L84 70 L118 98 L130 170Z" fill="#7A5A44" /> : null}
      {kind === 'port' ? (
        <>
          <Rect x="40" y="52" width="12" height="44" fill="#fff" /><Rect x="40" y="62" width="12" height="7" fill="#E0463B" /><Rect x="40" y="78" width="12" height="7" fill="#E0463B" />
          <Path d="M36 52 H56 L46 42Z" fill="#E0463B" />
          <Path d="M150 112 H200 L192 124 H158Z" fill="#fff" /><Rect x="172" y="92" width="3" height="20" fill="#fff" /><Path d="M175 94 L192 108 H175Z" fill="#fff" opacity="0.9" />
        </>
      ) : null}
      {kind === 'jetty' || kind === 'breakwater' ? (
        <>
          <Path d="M0 110 L170 96 L172 102 L0 120Z" fill={kind === 'jetty' ? '#8B6B4E' : '#9AA3AD'} />
          {kind === 'jetty' ? [20, 60, 100, 140].map((x) => <Rect key={x} x={x} y={104 - x * 0.08} width="4" height="22" fill="#6B4F38" />) : null}
        </>
      ) : null}
      {kind === 'fishing' ? <Path d="M20 170 L95 60 M95 60 Q150 70 160 120" stroke="#2B2B2B" strokeWidth="3" fill="none" /> : null}
      <Rect width="300" height="170" fill={`url(#${shade})`} />
    </Svg>
  );
}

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
              <Background kind={p.kind} id={p.id} />
              <View style={st.top}>
                <View style={st.pill}><Text style={st.pillText}>{t('pub.kind.' + p.kind)}</Text></View>
                <View style={[st.pill, { backgroundColor: '#F07A1A' }]}><Text style={[st.pillText, { color: '#fff' }]}>{p.km} km</Text></View>
              </View>
              <View style={st.bottom}>
                <Text style={st.name} numberOfLines={2}>{name(p)}</Text>
                {next ? <Text style={st.sub}>🐟 {next.now ? t('near.feeding_until', { t: formatHM(next.ts, utcOffsetSeconds) }) : t('near.next_feeding', { t: formatHM(next.ts, utcOffsetSeconds) })}</Text> : null}
              </View>
              {placePhoto(p.kind) ? <Text style={st.credit} numberOfLines={1}>📷 {placePhoto(p.kind)!.artist} · {placePhoto(p.kind)!.license}</Text> : null}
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
  credit: { position: 'absolute', top: 44, end: 12, fontSize: 9, color: 'rgba(255,255,255,0.85)', maxWidth: 160, textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 3 },
  arrow: { position: 'absolute', end: 12, bottom: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 11, color: C.muted },
}));
