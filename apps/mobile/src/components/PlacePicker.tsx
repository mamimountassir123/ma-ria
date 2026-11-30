import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Location from 'expo-location';
import { baseLang, customPlace, isCustomPlace, PLACES, searchPlaces, type GeoResult } from '@bhar/core';
import { Chip, ChipRow, Muted, Row, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { C, R, S } from '@/lib/theme';

/** Place choice: built-in coastal places, free search (any Moroccan place) and "my position". */
export function PlacePicker() {
  const { t, lang, place, setPlaceId, customPlace: saved, setCustomPlace } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<GeoResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const choose = (name: string, lat: number, lon: number) => {
    setCustomPlace(customPlace(name, lat, lon));
    setOpen(false); setQ(''); setResults(null);
  };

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

  return (
    <View>
      {/* one line: current place + search + my position */}
      <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
        <Txt style={{ flex: 1, fontWeight: '800', fontSize: 18, color: C.deep }} numberOfLines={1}>📍 {place.name[baseLang(lang)]}</Txt>
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={t('place.search')} style={({ pressed }) => [s.icon, open && s.actionOn, pressed && { opacity: 0.8 }]}>
          <Text style={{ fontSize: 20 }}>🔎</Text>
        </Pressable>
        <Pressable onPress={gps} accessibilityRole="button" accessibilityLabel={t('place.my_position')} style={({ pressed }) => [s.icon, pressed && { opacity: 0.8 }]}>
          <Text style={{ fontSize: 20 }}>🎯</Text>
        </Pressable>
      </Row>
      {open ? (
        <View style={s.panel}>
          <TextInput
            value={q}
            onChangeText={setQ}
            autoFocus
            placeholder={t('place.search_placeholder')}
            placeholderTextColor={C.muted}
            style={s.input}
            accessibilityLabel={t('place.search')}
            returnKeyType="search"
          />
          {busy ? <ActivityIndicator color={C.ocean} style={{ marginTop: S.sm }} /> : null}
          {results && !busy && results.length === 0 ? <Muted style={{ marginTop: S.sm }}>{t('place.no_result')}</Muted> : null}
          {results?.map((r) => (
            <Pressable key={`${r.lat},${r.lon}`} onPress={() => choose(r.name, r.lat, r.lon)} accessibilityRole="button" style={({ pressed }) => [s.result, pressed && { backgroundColor: C.foam }]}>
              <Text style={{ fontSize: 22 }}>📍</Text>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '800' }}>{r.name}</Txt>
                <Muted>{[r.admin, r.country].filter(Boolean).join(' · ')}</Muted>
              </View>
            </Pressable>
          ))}
          <Muted style={{ fontSize: 12, marginTop: S.sm }}>{t('place.custom_note')}</Muted>
        </View>
      ) : null}
      {msg ? <Muted style={{ color: C.riskHigh, marginTop: S.xs }}>{msg}</Muted> : null}
      <ChipRow>
        {saved ? <Chip label={`⭐ ${saved.name.fr}`} active={isCustomPlace(place.id)} onPress={() => setCustomPlace(saved)} /> : null}
        {PLACES.map((p) => <Chip key={p.id} label={p.name[baseLang(lang)]} active={p.id === place.id} onPress={() => setPlaceId(p.id)} />)}
      </ChipRow>
    </View>
  );
}

const s = StyleSheet.create({
  icon: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: C.ocean, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card },
  action: { flex: 1, minHeight: 46, borderRadius: R.sm, borderWidth: 2, borderColor: C.ocean, alignItems: 'center', justifyContent: 'center', paddingHorizontal: S.sm, backgroundColor: C.card },
  actionOn: { backgroundColor: C.ocean },
  actionText: { fontSize: 15, fontWeight: '800', color: C.ocean },
  panel: { marginTop: S.sm, padding: S.md, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.border, borderRadius: R.sm, paddingHorizontal: S.md, fontSize: 17, color: C.text, backgroundColor: C.white },
  result: { flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingVertical: S.sm, paddingHorizontal: S.xs, borderBottomWidth: 1, borderBottomColor: C.border, minHeight: 52 },
});
