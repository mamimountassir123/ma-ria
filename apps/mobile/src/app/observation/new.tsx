import React, { useState } from 'react';
import { baseLang } from '@bhar/core';
import { router } from 'expo-router';
import { PLACES, type LocationVisibility } from '@bhar/core';
import { Button, Field, Muted, Screen, Txt } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import { C } from '@/lib/theme';

export default function NewObservation() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const { t, lang, backend, place, refPlaceId } = useApp();
  const [placeId, setPlaceId] = useState(refPlaceId);
  const [vis, setVis] = useState<LocationVisibility>('region');
  const [sea, setSea] = useState<string | null>(null);
  const [visib, setVisib] = useState('');
  const [current, setCurrent] = useState<string | null>(null);
  const [activity, setActivity] = useState<string | null>(null);
  const [presence, setPresence] = useState('');
  const [access, setAccess] = useState('');
  const [body, setBody] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    try {
      const p = PLACES.find((x) => x.id === placeId)!;
      await backend.createObservation({
        region_id: p.region, place_id: p.id, location_visibility: vis, location: { lat: p.lat, lon: p.lon }, observed_at: new Date().toISOString(),
        sea_state: sea, visibility_m: visib ? Number(visib.replace(',', '.')) : null, current_strength: current, fish_presence: presence || null,
        fish_activity: activity, access_state: access || null, body: body || null,
      });
      router.back();
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Screen noRefresh>
      <Muted>{t('community.observation_note')}</Muted>
      <Picker label={t('home.choose_spot')} value={placeId} onChange={setPlaceId} options={PLACES.map((p) => ({ value: p.id, label: p.name[baseLang(lang)] }))} />
      <Picker label={t('community.location_visibility')} value={vis} onChange={setVis} options={(['none', 'region', 'approximate'] as LocationVisibility[]).map((x) => ({ value: x, label: t('loc.' + x) }))} />
      <Picker label={t('obs.sea_state')} value={sea} onChange={setSea} options={[null, 'calm', 'slight', 'moderate', 'rough', 'very_rough'].map((x) => ({ value: x, label: x ? t('sea.' + x) : '—' }))} />
      <Field label={`${t('obs.visibility')} (m)`} value={visib} onChangeText={setVisib} keyboardType="decimal-pad" />
      <Picker label={t('obs.current')} value={current} onChange={setCurrent} options={[null, 'none', 'weak', 'moderate', 'strong'].map((x) => ({ value: x, label: x ? t('level.' + x) : '—' }))} />
      <Picker label={t('obs.fish_activity')} value={activity} onChange={setActivity} options={[null, 'none', 'low', 'moderate', 'high'].map((x) => ({ value: x, label: x ? t('level.' + x) : '—' }))} />
      <Field label={t('obs.fish_presence')} value={presence} onChangeText={setPresence} />
      <Field label={t('obs.access')} value={access} onChangeText={setAccess} />
      <Field label={t('common.details')} value={body} onChangeText={setBody} multiline />
      {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
      <Button label={t('common.send')} onPress={submit} />
    </Screen>
  );
}
