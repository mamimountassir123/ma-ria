import React, { useEffect, useState } from 'react';
import { baseLang } from '@bhar/core';
import { Image, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { reencodePhoto } from '@/lib/photos';
import * as Location from 'expo-location';
import { checkCatch, checkSpam, PLACES, TECHNIQUES, type LocationVisibility, type Species, type Technique } from '@bhar/core';
import { Button, Card, Field, Gap, Muted, Row, Screen, Switch, Txt } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { PostType } from '@/lib/backend';
import { C, S } from '@/lib/theme';

export default function NewPost() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const { t, lang, backend, place, refPlaceId } = useApp();
  const params = useLocalSearchParams<{ type?: PostType; group?: string }>();
  const [type, setType] = useState<PostType>(params.type ?? 'text');
  const [body, setBody] = useState('');
  const [species, setSpecies] = useState<Species[]>([]);
  const [speciesId, setSpeciesId] = useState<string | null>(null);
  const [technique, setTechnique] = useState<Technique | null>(null);
  const [placeId, setPlaceId] = useState(refPlaceId);
  const [vis, setVis] = useState<LocationVisibility>('region');
  const [gps, setGps] = useState<{ lat: number; lon: number } | null>(null);
  const [size, setSize] = useState('');
  const [weight, setWeight] = useState('');
  const [bait, setBait] = useState('');
  const [sea, setSea] = useState('');
  const [caughtAt, setCaughtAt] = useState(new Date().toISOString().slice(0, 16));
  const [consent, setConsent] = useState(false);
  const [delay, setDelay] = useState(false);
  const [media, setMedia] = useState<{ uri: string; kind: 'image' | 'video'; mime?: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { backend.listSpecies().then(setSpecies); }, [backend]);

  const pick = async () => {
    // photos only: they are re-encoded to drop GPS metadata (videos cannot be cleaned on the device)
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.75, exif: false, selectionLimit: 4 - media.length });
    if (r.canceled) return;
    const clean = await Promise.all(r.assets.map(reencodePhoto));
    setMedia([...media, ...clean.map((c) => ({ uri: c.uri, kind: 'image' as const, mime: c.mime }))].slice(0, 4));
  };
  // Camera: same re-encoding (drops GPS metadata) as photos from the gallery.
  const shoot = async () => {
    setErr(null);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { setErr(t('post.camera_denied')); return; }
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.75, exif: false });
      if (r.canceled) return;
      const clean = await Promise.all(r.assets.map(reencodePhoto));
      setMedia([...media, ...clean.map((c) => ({ uri: c.uri, kind: 'image' as const, mime: c.mime }))].slice(0, 4));
    } catch (e) { setErr((e as Error).message); }
  };
  const useGps = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const p = await Location.getCurrentPositionAsync({});
    setGps({ lat: p.coords.latitude, lon: p.coords.longitude });
  };

  const submit = async () => {
    setErr(null);
    const spam = checkSpam(body);
    if (spam.block) { setErr(t('ui.spam')); return; }
    if (type === 'catch') {
      const c = checkCatch(speciesId, size ? Number(size) : null, species);
      if (!c.allowed) { setErr(c.reason === 'protected' ? t('community.protected_warning') : t('post.below_size')); return; }
    }
    setBusy(true);
    try {
      const p = PLACES.find((x) => x.id === placeId)!;
      const loc = gps ?? { lat: p.lat, lon: p.lon };
      const model = type === 'catch' && consent ? await backend.catchConditions(loc.lat, loc.lon, new Date(caughtAt).toISOString()) : null;
      const id = await backend.createPost({
        type, body: body.trim(), species_id: speciesId, technique, region_id: p.region, group_id: params.group ?? null,
        location: vis === 'none' || vis === 'region' ? null : loc, location_visibility: vis,
        publish_at: delay ? new Date(Date.now() + 24 * 3600000).toISOString() : null,
        caught_at: type === 'catch' ? new Date(caughtAt).toISOString() : null,
        catch_size_cm: size ? Number(size) : null, catch_weight_kg: weight ? Number(weight) : null, bait: bait || null,
        conditions_observed: sea ? { sea_state: sea } : null, conditions_model: model, mediaUris: media,
      });
      router.replace(`/post/${id}`);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  return (
    <Screen noRefresh>
      <Picker label={t('community.filter_type')} value={type} onChange={setType} options={(['text', 'catch', 'trip', 'tip', 'question'] as PostType[]).map((x) => ({ value: x, label: t('post.type.' + x) }))} />
      <Field label={t('community.new_post')} value={body} onChangeText={setBody} multiline placeholder={t('community.write_placeholder')} maxLength={5000} />
      {type === 'catch' ? (
        <Card style={{ backgroundColor: C.foam }}>
          <Picker label={t('fish.target_species')} value={speciesId} onChange={setSpeciesId} options={[{ value: null, label: '?' }, ...species.map((s) => ({ value: s.id as string | null, label: `${baseLang(lang) === 'ar' ? s.arName : s.frName}${s.darija[0] ? ' · ' + s.darija[0].name : ''}` }))]} />
          <Row style={{ gap: S.sm }}>
            <Field label={t('logbook.size')} value={size} onChangeText={(v) => setSize(v.replace(',', '.'))} keyboardType="decimal-pad" style={{ minWidth: 110 }} />
            <Field label={t('logbook.weight')} value={weight} onChangeText={(v) => setWeight(v.replace(',', '.'))} keyboardType="decimal-pad" style={{ minWidth: 110 }} />
          </Row>
          <Field label={t('ui.date_input')} value={caughtAt} onChangeText={setCaughtAt} />
          <Field label={t('logbook.bait')} value={bait} onChangeText={setBait} />
          <Field label={t('community.conditions_observed')} value={sea} onChangeText={setSea} placeholder={t('post.sea_placeholder')} />
          <Switch label={t('community.attach_conditions')} value={consent} onChange={setConsent} />
          <Muted style={{ fontSize: 11 }}>{t('community.conditions_model')}</Muted>
        </Card>
      ) : null}
      <Picker label={t('fish.technique')} value={technique} onChange={setTechnique} options={[{ value: null, label: '—' }, ...TECHNIQUES.map((x) => ({ value: x as Technique | null, label: t('tech.' + x) }))]} />
      <Picker label={t('home.choose_spot')} value={placeId} onChange={setPlaceId} options={PLACES.map((p) => ({ value: p.id, label: p.name[baseLang(lang)] }))} />
      <Picker label={t('community.location_visibility')} value={vis} onChange={setVis} options={(['none', 'region', 'approximate', 'exact'] as LocationVisibility[]).map((x) => ({ value: x, label: t('loc.' + x) }))} />
      {vis === 'exact' || vis === 'approximate' ? (
        <Row style={{ gap: S.sm, marginBottom: S.sm }}>
          <Button small kind="ghost" label="📍 GPS" onPress={useGps} />
          <Muted>{gps ? `${gps.lat.toFixed(4)}, ${gps.lon.toFixed(4)}` : place.name[baseLang(lang)]}</Muted>
        </Row>
      ) : null}
      {vis === 'exact' ? <Muted style={{ color: C.warn, marginBottom: S.sm }}>{t('post.exact_warning')}</Muted> : null}
      <Switch label={t('community.delay_publish')} value={delay} onChange={setDelay} />
      <Row style={{ gap: S.sm, marginVertical: S.sm }}>
        <Button small kind="ghost" label={t('post.camera')} onPress={shoot} disabled={media.length >= 4} />
        <Button small kind="ghost" label={t('post.gallery')} onPress={pick} disabled={media.length >= 4} />
        {media.map((m) => m.kind === 'image' ? <Image key={m.uri} source={{ uri: m.uri }} style={{ width: 54, height: 54, borderRadius: 6 }} /> : <Txt key={m.uri}>🎬</Txt>)}
      </Row>
      {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
      <Gap h={S.sm} />
      <Button label={t('community.new_post')} onPress={submit} disabled={busy || (!body.trim() && media.length === 0 && type !== 'catch')} />
      {Platform.OS === 'web' ? null : null}
    </Screen>
  );
}
