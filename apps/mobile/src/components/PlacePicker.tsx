import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { baseLang, customPlace, PLACES, searchPlaces, type GeoResult, type Place } from '@bhar/core';
import { Muted, Row, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S, themed } from '@/lib/theme';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/**
 * Choix du lieu (04/12/2026) : un seul champ de recherche, sans boutons de villes proposées.
 * Résultats : d'abord les lieux de référence MOUJA qui correspondent, puis la recherche libre
 * (n'importe quel lieu du Maroc). Bouton « ma position » conservé.
 */
export function PlacePicker() {
  const { t, lang, place, setPlaceId, setCustomPlace } = useApp();
  const L = baseLang(lang);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<GeoResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const local = useMemo<Place[]>(() => {
    const k = norm(q);
    if (k.length < 2) return [];
    return PLACES.filter((p) => [p.name.fr, p.name.ar, ...p.aliases].some((x) => norm(x).includes(k))).slice(0, 6);
  }, [q]);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) { setResults(null); return; }
    timer.current = setTimeout(async () => {
      setBusy(true); setMsg(null);
      try { setResults(await searchPlaces(q, lang)); }
      catch { setResults([]); setMsg(t('common.offline_data')); }
      setBusy(false);
    }, 400);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [q, lang, t]);

  const reset = () => { setQ(''); setResults(null); };
  const choose = (name: string, lat: number, lon: number) => { setCustomPlace(customPlace(name, lat, lon)); reset(); };

  const gps = async () => {
    setMsg(null); setBusy(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') { setMsg(t('place.location_denied')); return; }
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      choose(t('place.my_position'), p.coords.latitude, p.coords.longitude);
    } catch { setMsg(t('place.location_denied')); }
    finally { setBusy(false); }
  };

  const remote = (results ?? []).filter((r) => !local.some((p) => Math.abs(p.lat - r.lat) < 0.05 && Math.abs(p.lon - r.lon) < 0.05));
  const searching = q.trim().length >= 2;

  return (
    <View>
      <Txt style={{ fontWeight: '800', fontSize: 18, color: C.deep, marginBottom: S.xs }} numberOfLines={1}>📍 {place.name[L]}</Txt>
      <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t('place.search_placeholder')}
          placeholderTextColor={C.muted}
          style={s.input}
          accessibilityLabel={t('place.search')}
          returnKeyType="search"
        />
        <Pressable onPress={gps} accessibilityRole="button" accessibilityLabel={t('place.my_position')} style={({ pressed }) => [s.icon, pressed && { opacity: 0.8 }]}>
          <Text style={{ fontSize: 20 }}>🎯</Text>
        </Pressable>
      </Row>
      {searching ? (
        <View style={s.panel}>
          {local.map((p) => (
            <Pressable key={p.id} onPress={() => { setPlaceId(p.id); reset(); }} accessibilityRole="button" style={({ pressed }) => [s.result, pressed && { backgroundColor: C.foam }]}>
              <Text style={{ fontSize: 22 }}>🌊</Text>
              <Txt style={{ flex: 1, fontWeight: '800' }}>{p.name[L]}</Txt>
            </Pressable>
          ))}
          {busy ? <ActivityIndicator color={C.ocean} style={{ marginTop: S.sm }} /> : null}
          {remote.map((r) => (
            <Pressable key={`${r.lat},${r.lon}`} onPress={() => choose(r.name, r.lat, r.lon)} accessibilityRole="button" style={({ pressed }) => [s.result, pressed && { backgroundColor: C.foam }]}>
              <Text style={{ fontSize: 22 }}>📍</Text>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '800' }}>{r.name}</Txt>
                <Muted>{[r.admin, r.country].filter(Boolean).join(' · ')}</Muted>
              </View>
            </Pressable>
          ))}
          {!busy && results && !local.length && !remote.length ? <Muted style={{ marginTop: S.sm }}>{t('place.no_result')}</Muted> : null}
          <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('place.custom_note')}</Muted>
        </View>
      ) : null}
      {msg ? <Muted style={{ color: C.riskHigh, marginTop: S.xs }}>{msg}</Muted> : null}
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  icon: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: C.ocean, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  panel: { marginTop: S.sm, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  input: { flex: 1, minHeight: 48, borderWidth: 1, borderColor: C.border, borderRadius: R.sm, paddingHorizontal: S.md, fontSize: 17, color: C.text, backgroundColor: C.card },
  result: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: S.sm, paddingHorizontal: S.xs, borderBottomWidth: 1, borderBottomColor: C.border, minHeight: 52 },
}));
