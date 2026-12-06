import React, { useEffect, useState } from 'react';
import { baseLang } from '@bhar/core';
import { Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { REGIONS, TECHNIQUES, type Technique } from '@bhar/core';
import { Button, Card, Chip, ChipRow, Field, Gap, H2, Muted, Screen, Switch, Txt, LanguagePicker } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { Profile } from '@/lib/backend';
import { C, S } from '@/lib/theme';

export default function Settings() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const { t, lang, setLang, backend, profile, refreshProfile } = useApp();
  const [p, setP] = useState<Profile | null>(profile);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => setP(profile), [profile]);
  if (!p) return <Screen noRefresh><Muted>{t('common.loading')}</Muted></Screen>;
  const save = async () => {
    try { await backend.updateMyProfile(p); await refreshProfile(); setMsg('✓'); } catch (e) { setMsg((e as Error).message); }
  };
  const toggleTech = (x: Technique) => setP({ ...p, techniques: p.techniques.includes(x) ? p.techniques.filter((y) => y !== x) : [...p.techniques, x] });
  const confirmDelete = () => {
    const go = async () => { await backend.deleteMyAccount(); router.replace('/'); };
    if (Platform.OS === 'web') { if (globalThis.confirm?.(t('profile.delete_account') + ' ?')) go(); }
    else Alert.alert(t('profile.delete_account'), '', [{ text: t('common.cancel'), style: 'cancel' }, { text: t('common.delete'), style: 'destructive', onPress: go }]);
  };
  const exportData = async () => {
    const data = await backend.exportMyData();
    const json = JSON.stringify(data, null, 2);
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = 'bhar-mes-donnees.json'; a.click();
    } else Alert.alert(t('profile.export_data'), json.slice(0, 1500));
  };
  return (
    <Screen noRefresh>
      <Card>
        <H2>{t('profile.title')}</H2>
        <Gap h={S.sm} />
        <Field label={t('profile.username')} value={p.username} onChangeText={(v) => setP({ ...p, username: v.toLowerCase() })} autoCapitalize="none" />
        <Field label={t('profile.display_name')} value={p.display_name ?? ''} onChangeText={(v) => setP({ ...p, display_name: v })} />
        <Field label={t('profile.bio')} value={p.bio ?? ''} onChangeText={(v) => setP({ ...p, bio: v })} multiline />
        <Field label={t('profile.city')} value={p.city ?? ''} onChangeText={(v) => setP({ ...p, city: v })} />
        <Picker label={t('community.filter_region')} value={p.region_id} onChange={(v) => setP({ ...p, region_id: v })} options={REGIONS.map((r) => ({ value: r.id as string | null, label: baseLang(lang) === 'ar' ? r.ar : r.fr }))} />
        <Muted style={{ fontWeight: '600' }}>{t('profile.techniques')}</Muted>
        <ChipRow>{TECHNIQUES.map((x) => <Chip key={x} label={t('tech.' + x)} active={p.techniques.includes(x)} onPress={() => toggleTech(x)} />)}</ChipRow>
        <Picker label={t('profile.level')} value={p.experience_level} onChange={(v) => setP({ ...p, experience_level: v })} options={[{ value: null, label: '—' }, ...(['beginner', 'intermediate', 'advanced', 'expert'] as const).map((x) => ({ value: x as Profile['experience_level'], label: t('exp.' + x) }))]} />
      </Card>
      <Card>
        <H2>{t('profile.privacy')}</H2>
        <Switch label={t('profile.private_account')} value={p.is_private} onChange={(v) => setP({ ...p, is_private: v })} />
        <Switch label={t('profile.show_catches')} value={p.show_catch_stats} onChange={(v) => setP({ ...p, show_catch_stats: v })} />
        <Picker label={t('profile.allow_dm')} value={p.allow_dm} onChange={(v) => setP({ ...p, allow_dm: v })} options={(['everyone', 'followers', 'nobody'] as const).map((x) => ({ value: x, label: t('dm.' + x) }))} />
        <Muted style={{ fontSize: 12 }}>{t('profile.privacy_note')}</Muted>
      </Card>
      <Card>
        <H2>{t('profile.language')}</H2>
        <LanguagePicker />
      </Card>
      <Button label={t('common.save')} onPress={save} />
      {msg ? <Txt style={{ color: msg === '✓' ? C.ok : C.danger }}>{msg}</Txt> : null}
      <Gap />
      <Button kind="ghost" label={t('profile.export_data')} onPress={exportData} />
      <Gap h={S.sm} />
      <Button kind="danger" label={t('profile.delete_account')} onPress={confirmDelete} />
    </Screen>
  );
}
