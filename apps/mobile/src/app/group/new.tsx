import React, { useState } from 'react';
import { baseLang } from '@bhar/core';
import { router } from 'expo-router';
import { REGIONS, TECHNIQUES, type Technique } from '@bhar/core';
import { Button, Field, Screen, Switch, Txt } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { Group } from '@/lib/backend';
import { C } from '@/lib/theme';

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export default function NewGroup() { return <RequireAuth><Inner /></RequireAuth>; }
function Inner() {
  const { t, lang, backend } = useApp();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<Group['kind']>('city');
  const [region, setRegion] = useState<string | null>(null);
  const [technique, setTechnique] = useState<Technique | null>(null);
  const [priv, setPriv] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async () => {
    try {
      const id = await backend.createGroup({ name, slug: slugify(name), description, kind, region_id: region, technique, species_id: null, is_private: priv });
      router.replace(`/group/${id}`);
    } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Screen noRefresh>
      <Field label={t('ui.name')} value={name} onChangeText={setName} maxLength={80} />
      <Field label={t('common.details')} value={description} onChangeText={setDescription} multiline />
      <Picker label={t('community.filter_type')} value={kind} onChange={setKind} options={(['city', 'region', 'technique', 'species', 'type'] as Group['kind'][]).map((k) => ({ value: k, label: t('group.kind.' + k) }))} />
      <Picker label={t('community.filter_region')} value={region} onChange={setRegion} options={[{ value: null, label: '—' }, ...REGIONS.map((r) => ({ value: r.id as string | null, label: baseLang(lang) === 'ar' ? r.ar : r.fr }))]} />
      <Picker label={t('fish.technique')} value={technique} onChange={setTechnique} options={[{ value: null, label: '—' }, ...TECHNIQUES.map((x) => ({ value: x as Technique | null, label: t('tech.' + x) }))]} />
      <Switch label={t('group.private')} value={priv} onChange={setPriv} />
      {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
      <Button label={t('community.create_group')} onPress={submit} disabled={name.trim().length < 3} />
    </Screen>
  );
}
