import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { reencodePhoto } from '@/lib/photos';
import {
  baseLang, citiesByDistance, cityById, SEASONS, SPECIES, SPOT_LIMITS, SPOT_PLACE_TYPES, SPOT_TECHNIQUES, spotCities, validateSpot,
  type FishingSeason, type SpotLocationVisibility, type SpotPlaceType, type SpotSpeciesInput, type SpotTechnique,
} from '@bhar/core';
import { Button, Card, Chip, ChipRow, ErrorBox, Field, Gap, H2, Loading, Muted, Row, Screen, Txt } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import LeafletView, { type LeafletHandle } from '@/components/LeafletView';
import { buildMapHtml, mapCommand, type MapEvent } from '@/components/mapHtml';
import { speciesName } from '@/components/spots';
import { useApp } from '@/lib/app-context';
import type { Media } from '@/lib/backend';
import { C, S } from '@/lib/theme';

const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
export default function NewSpotScreen() {
  return <RequireAuth><SpotForm /></RequireAuth>;
}

function SpotForm() {
  const params = useLocalSearchParams<{ id?: string; city?: string }>();
  const editId = params.id;
  const { t, lang, rtl, backend, place, session, refPlaceId, roles } = useApp();
  const isStaff = roles.includes('admin') || roles.includes('moderator');
  /** Équipe qui corrige le spot d'un membre : texte et type seulement (position exacte, photos et poissons restent à l'auteur). */
  const [staffMode, setStaffMode] = useState(false);
  const [loading, setLoading] = useState(!!editId);
  const [name, setName] = useState('');
  const [cityId, setCityId] = useState(params.city && cityById(params.city) ? params.city : refPlaceId);
  const [placeType, setPlaceType] = useState<SpotPlaceType | null>(null);
  const [techniques, setTechniques] = useState<SpotTechnique[]>([]);
  const [description, setDescription] = useState('');
  const [access, setAccess] = useState('');
  const [dangers, setDangers] = useState('');
  const [bestTime, setBestTime] = useState('');
  const [loc, setLoc] = useState<{ lat: number; lon: number } | null>(null);
  /** Ville choisie automatiquement d'après le point placé (la plus proche) ; reste modifiable. */
  const [autoCity, setAutoCity] = useState(false);
  const [visibility, setVisibility] = useState<SpotLocationVisibility>('approximate');
  const [species, setSpecies] = useState<SpotSpeciesInput[]>([]);
  const [photos, setPhotos] = useState<Media[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [newPhotos, setNewPhotos] = useState<{ uri: string; mime?: string }[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // ---- édition : préremplissage (auteur uniquement) ----
  useEffect(() => {
    if (!editId) return;
    backend.getFishingSpot(editId).then((s) => {
      const mine = !!s && s.author_id === session?.userId;
      if (!s || (!mine && !isStaff)) { setServerErr(t('spots.not_found')); setLoading(false); return; }
      setStaffMode(!mine);
      setName(s.name); setCityId(s.city_id); setPlaceType(s.place_type); setTechniques(s.techniques);
      setDescription(s.description); setAccess(s.access_info ?? ''); setDangers(s.dangers ?? ''); setBestTime(s.best_time ?? '');
      setLoc(s.exact); setVisibility(s.location_visibility); setSpecies(s.species); setPhotos(s.photos);
      setLoading(false);
    }).catch((e) => { setServerErr((e as Error).message); setLoading(false); });
  }, [editId, backend, session, t, isStaff]);

  // ---- carte : toucher pour placer le spot ----
  const map = useRef<LeafletHandle>(null);
  const city = cityById(cityId);
  const html = useMemo(() => buildMapHtml([], city ?? place, 11, rtl, t('map.unavailable'), { interactive: true }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rtl, loading]);
  useEffect(() => { if (city) map.current?.post(mapCommand({ type: 'center', lat: loc?.lat ?? city.lat, lon: loc?.lon ?? city.lon, zoom: 11 })); }, [cityId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (loc) map.current?.post(mapCommand({ type: 'pick', lat: loc.lat, lon: loc.lon })); }, [loc]);
  // Placer le spot : la ville la plus proche du point devient sa ville (le spot apparaît dans la
  // liste et la recherche de cette ville une fois validé). L'utilisateur peut encore la changer.
  const setPoint = (lat: number, lon: number) => {
    setLoc({ lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)) });
    const nearest = citiesByDistance(lat, lon)[0];
    if (nearest) { setCityId(nearest.id); setAutoCity(true); }
  };
  const onMapEvent = (e: MapEvent) => {
    if (e.type === 'click') setPoint(e.lat, e.lon);
    // quand la carte est prête, réaffiche le point déjà choisi
    if (e.type === 'bounds' && loc) map.current?.post(mapCommand({ type: 'pick', lat: loc.lat, lon: loc.lon }));
  };
  const useGps = async () => {
    setServerErr(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setServerErr(t('spots.gps_denied')); return; }
      const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setPoint(p.coords.latitude, p.coords.longitude);
      map.current?.post(mapCommand({ type: 'center', lat: p.coords.latitude, lon: p.coords.longitude, zoom: 14 }));
    } catch { setServerErr(t('spots.gps_denied')); }
  };

  // ---- photos ----
  const photoCount = photos.filter((p) => !removed.includes(p.path)).length + newPhotos.length;
  const pickPhotos = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.7, exif: false, selectionLimit: SPOT_LIMITS.photosMax - photoCount });
    if (r.canceled) return;
    let ok: { uri: string; mime: string }[];
    try { ok = await Promise.all(r.assets.filter((a) => !a.mimeType || IMAGE_MIME.includes(a.mimeType) || a.mimeType === 'image/heic').map(reencodePhoto)); }
    catch { setServerErr(t('spots.err.photos')); return; } // jamais d'envoi de l'original non nettoyé
    setNewPhotos([...newPhotos, ...ok].slice(0, SPOT_LIMITS.photosMax - (photoCount - newPhotos.length)));
  };

  // ---- poissons ----
  const toggleTech = (x: SpotTechnique) => setTechniques(techniques.includes(x) ? techniques.filter((y) => y !== x) : [...techniques, x]);
  const updateSpecies = (i: number, patch: Partial<SpotSpeciesInput>) => setSpecies(species.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  const toggleSeason = (i: number, x: FishingSeason) => {
    const cur = species[i].seasons;
    updateSpecies(i, { seasons: cur.includes(x) ? cur.filter((y) => y !== x) : [...cur, x] });
  };

  const submit = async () => {
    setServerErr(null); setInfo(null);
    const draft = {
      name, city_id: cityId, place_type: placeType, techniques, description, access_info: access, dangers, best_time: bestTime,
      location: loc, location_visibility: visibility, species, photoCount, newPhotos, removePhotoPaths: removed,
    };
    // Mode équipe : la position n'est pas chargée (privée) ; on ne valide que le texte et le type.
    const errs = validateSpot(staffMode ? { ...draft, location: city ? { lat: city.lat, lon: city.lon } : null, species: [] } : draft);
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    try {
      if (staffMode && editId) {
        await backend.updateFishingSpotInfo(editId, { name, place_type: placeType!, techniques, description, access_info: access, dangers, best_time: bestTime });
        setInfo(t('spots.staff_saved'));
        setTimeout(() => router.replace(`/mesayed/${editId}`), 1000);
        setBusy(false);
        return;
      }
      const sid = await backend.saveFishingSpot(draft, editId);
      setInfo(t('spots.submitted'));
      setTimeout(() => router.replace(`/mesayed/${sid}`), 1200);
    } catch (e) {
      const m = (e as Error).message;
      setServerErr(m.startsWith('spots.') ? t(m) : m);
    }
    setBusy(false);
  };

  if (loading) return <Screen noRefresh><Loading /></Screen>;
  const b = baseLang(lang);
  const available = SPECIES.filter((s) => !species.some((x) => x.species_id === s.id));

  return (
    <Screen noRefresh>
      <Stack.Screen options={{ title: editId ? t('spots.edit') : t('spots.add') }} />
      <Card>
        <Field label={t('spots.name')} value={name} onChangeText={setName} maxLength={SPOT_LIMITS.nameMax} />
        {staffMode ? <Muted>📍 {city?.name[b] ?? cityId} · {t('spots.staff_edit_note')}</Muted> : null}
        {staffMode ? null : <Picker label={t('spots.city')} value={cityId} onChange={(v) => { setCityId(v); setAutoCity(false); }} options={spotCities().map((c) => ({ value: c.id, label: c.name[b] }))} />}
        {autoCity && city ? <Muted style={{ marginTop: -4 }}>📍 {t('spots.city_auto', { city: city.name[b] })}</Muted> : null}
        <Picker label={t('spots.place_type')} value={placeType} onChange={setPlaceType}
          options={SPOT_PLACE_TYPES.map((x) => ({ value: x as SpotPlaceType | null, label: t('spots.place.' + x) }))} />
        <Muted style={{ fontWeight: '600' }}>{t('spots.techniques')}</Muted>
        <ChipRow>{SPOT_TECHNIQUES.map((x) => <Chip key={x} label={t('spots.tech.' + x)} active={techniques.includes(x)} onPress={() => toggleTech(x)} />)}</ChipRow>
      </Card>

      {staffMode ? null : <Card>
        <H2>📍 {t('spots.position')}</H2>
        <Muted>{t('spots.pick_on_map')}</Muted>
        <View style={{ height: 300, borderRadius: 12, overflow: 'hidden', marginVertical: S.sm }}>
          <LeafletView ref={map} html={html} onEvent={onMapEvent} />
        </View>
        <Button kind="secondary" icon="🎯" label={t('spots.use_gps')} onPress={useGps} />
        {loc ? <Muted style={{ marginTop: S.xs }}>{t('spots.position_set', { lat: loc.lat.toFixed(5), lon: loc.lon.toFixed(5) })}</Muted> : null}
        {autoCity && city ? <Muted>📍 {t('spots.city_auto', { city: city.name[b] })}</Muted> : null}
        <Gap h={S.sm} />
        <Picker label={t('spots.visibility')} value={visibility} onChange={setVisibility}
          options={[{ value: 'approximate' as SpotLocationVisibility, label: t('spots.vis.approximate') }, { value: 'exact' as SpotLocationVisibility, label: t('spots.vis.exact') }]} />
        {visibility === 'exact' ? <Txt style={{ color: C.warn }}>⚠️ {t('spots.vis.exact_warning')}</Txt> : null}
      </Card>}

      <Card>
        <Field label={t('spots.description')} value={description} onChangeText={setDescription} multiline maxLength={SPOT_LIMITS.descriptionMax} />
        <Field label={t('spots.access')} value={access} onChangeText={setAccess} multiline maxLength={SPOT_LIMITS.accessMax} />
        <Field label={t('spots.dangers')} value={dangers} onChangeText={setDangers} multiline maxLength={SPOT_LIMITS.dangersMax} />
        <Field label={t('spots.best_time')} value={bestTime} onChangeText={setBestTime} multiline maxLength={SPOT_LIMITS.bestTimeMax} />
      </Card>

      {staffMode ? null : <>
      <Card>
        <H2>🐟 {t('spots.species_section')}</H2>
        <Muted>{t('spots.community_note')}</Muted>
        {species.map((s, i) => (
          <View key={s.species_id} style={{ paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Txt style={{ fontWeight: '800' }}>{speciesName(s.species_id, lang)}</Txt>
              <Button kind="ghost" small label={`✕ ${t('common.delete')}`} onPress={() => setSpecies(species.filter((_, k) => k !== i))} />
            </Row>
            <Muted style={{ fontWeight: '600' }}>{t('spots.seasons')}</Muted>
            <ChipRow>{SEASONS.map((x) => <Chip key={x} label={t('season.' + x)} active={s.seasons.includes(x)} onPress={() => toggleSeason(i, x)} />)}</ChipRow>
            <Field label={t('spots.baits')} value={s.baits ?? ''} onChangeText={(v) => updateSpecies(i, { baits: v })} maxLength={SPOT_LIMITS.baitsMax} />
            <Field label={t('spots.bait_note')} value={s.bait_note ?? ''} onChangeText={(v) => updateSpecies(i, { bait_note: v })} multiline maxLength={SPOT_LIMITS.baitNoteMax} />
          </View>
        ))}
        {species.length < SPOT_LIMITS.speciesMax ? (
          <>
            <Muted style={{ fontWeight: '600', marginTop: S.sm }}>+ {t('spots.add_species')}</Muted>
            <ChipRow>{available.map((s) => <Chip key={s.id} label={speciesName(s.id, lang)} onPress={() => setSpecies([...species, { species_id: s.id, seasons: [], baits: null, bait_note: null }])} />)}</ChipRow>
          </>
        ) : null}
      </Card>

      <Card>
        <H2>📷 {t('spots.photos', { n: photoCount })}</H2>
        <Row style={{ gap: S.sm, marginVertical: S.sm }}>
          {photos.filter((p) => !removed.includes(p.path)).map((p) => (
            <Pressable key={p.path} onPress={() => setRemoved([...removed, p.path])} accessibilityRole="button" accessibilityLabel={t('common.delete')}>
              <Image source={{ uri: p.url }} style={{ width: 72, height: 72, borderRadius: 8 }} /><Muted style={{ textAlign: 'center' }}>✕</Muted>
            </Pressable>
          ))}
          {newPhotos.map((p, i) => (
            <Pressable key={p.uri} onPress={() => setNewPhotos(newPhotos.filter((_, k) => k !== i))} accessibilityRole="button" accessibilityLabel={t('common.delete')}>
              <Image source={{ uri: p.uri }} style={{ width: 72, height: 72, borderRadius: 8 }} /><Muted style={{ textAlign: 'center' }}>✕</Muted>
            </Pressable>
          ))}
        </Row>
        {photoCount < SPOT_LIMITS.photosMax ? <Button kind="secondary" icon="📷" label={t('spots.add_photo')} onPress={pickPhotos} /> : null}
      </Card>
      </>}

      {errors.length ? <Card style={{ borderColor: C.danger, borderWidth: 1 }}>{errors.map((e) => <Txt key={e} style={{ color: C.danger }}>• {t(e)}</Txt>)}</Card> : null}
      {serverErr ? <ErrorBox message={serverErr} /> : null}
      {info ? <Txt style={{ color: C.ok, fontWeight: '700', marginBottom: S.sm }}>{info}</Txt> : null}
      {editId && !staffMode ? <Muted style={{ fontSize: 13 }}>{t('spots.edit_review_note')}</Muted> : null}
      <Button label={editId ? t('common.save') : t('spots.submit')} onPress={submit} disabled={busy} />
      <Gap h={S.xl} />
    </Screen>
  );
}
