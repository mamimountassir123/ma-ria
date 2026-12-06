import React, { useCallback, useEffect, useState } from 'react';
import { baseLang } from '@bhar/core';
import { PLACES, TECHNIQUES, type Technique } from '@bhar/core';
import { Badge, Button, Card, Empty, Field, Gap, H2, Muted, Row, Screen, Switch, Txt } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { StoredAlertRule } from '@/lib/backend';
import { evaluateRulesLocally } from '@/lib/notifications';
import { C, S } from '@/lib/theme';

const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));

export default function Alerts() { return <RequireAuth><AlertsInner /></RequireAuth>; }

function AlertsInner() {
  const { t, lang, backend, place, technique } = useApp();
  const [rules, setRules] = useState<StoredAlertRule[]>([]);
  const [edit, setEdit] = useState<StoredAlertRule | null>(null);
  const [f, setF] = useState({ waveMax: '', waveMin: '', windMax: '', ws: '', we: '', qs: '22', qe: '7' });
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const load = useCallback(() => backend.listAlertRules().then(setRules), [backend]);
  useEffect(() => { load(); }, [load]);

  const startNew = (kind: 'safety' | 'preference') => {
    setEdit({ id: 'new', kind, locationName: place.name[baseLang(lang)], place_id: place.id, lat: place.lat, lon: place.lon, technique, enabled: true, daysAhead: 2, tide: null, minActivity: kind === 'preference' ? 'moderate' : null });
    setF(kind === 'safety' ? { waveMax: '0.9', waveMin: '0.7', windMax: '', ws: '', we: '', qs: '22', qe: '7' } : { waveMax: '0.9', waveMin: '', windMax: '25', ws: '5', we: '10', qs: '22', qe: '7' });
  };
  const startEdit = (r: StoredAlertRule) => {
    setEdit(r);
    setF({ waveMax: str(r.waveMax), waveMin: str(r.waveMin), windMax: str(r.windMax), ws: str(r.windowStartHour), we: str(r.windowEndHour), qs: str(r.quietStartHour), qe: str(r.quietEndHour) });
  };
  const save = async () => {
    if (!edit) return;
    setErr(null);
    const r: StoredAlertRule = {
      ...edit, waveMax: num(f.waveMax), waveMin: num(f.waveMin), windMax: num(f.windMax),
      windowStartHour: num(f.ws) ?? undefined, windowEndHour: num(f.we) ?? undefined, quietStartHour: num(f.qs), quietEndHour: num(f.qe),
    };
    if ([r.waveMax, r.waveMin, r.windMax].some((x) => x !== null && x !== undefined && (Number.isNaN(x) || x < 0))) { setErr(t('ui.invalid_values')); return; }
    try { await backend.saveAlertRule(r); setEdit(null); load(); } catch (e) { setErr((e as Error).message); }
  };

  return (
    <Screen noRefresh title={t('alerts.title')}>
      <Card style={{ backgroundColor: C.foam }}><Txt>{t('alerts.kind_note')}</Txt><Muted>{t('risk.computed_note')}</Muted></Card>
      {!edit ? (
        <Row style={{ gap: S.sm }}>
          <Button label={`+ ${t('alerts.kind_safety')}`} kind="danger" onPress={() => startNew('safety')} />
          <Button label={`+ ${t('alerts.kind_pref')}`} onPress={() => startNew('preference')} />
        </Row>
      ) : (
        <Card>
          <H2>{edit.kind === 'safety' ? `⚠ ${t('alerts.kind_safety')}` : `🎣 ${t('alerts.kind_pref')}`}</H2>
          <Gap h={S.sm} />
          <Picker label={t('home.choose_spot')} value={edit.place_id ?? null} onChange={(v) => { const p = PLACES.find((x) => x.id === v)!; setEdit({ ...edit, place_id: p.id, locationName: p.name[baseLang(lang)], lat: p.lat, lon: p.lon }); }} options={PLACES.map((p) => ({ value: p.id as string | null, label: p.name[baseLang(lang)] }))} />
          <Picker label={t('fish.technique')} value={(edit.technique ?? null) as Technique | null} onChange={(v) => setEdit({ ...edit, technique: v })} options={TECHNIQUES.map((x) => ({ value: x as Technique | null, label: t('tech.' + x) }))} />
          <Row style={{ gap: S.sm }}>
            <Field label={edit.kind === 'safety' ? `${t('alerts.wave_max')} ↑` : t('alerts.wave_max')} value={f.waveMax} onChangeText={(v) => setF({ ...f, waveMax: v })} keyboardType="decimal-pad" style={{ minWidth: 110 }} />
            <Field label={edit.kind === 'safety' ? `${t('alerts.wave_min')} ↓` : t('alerts.wave_min')} value={f.waveMin} onChangeText={(v) => setF({ ...f, waveMin: v })} keyboardType="decimal-pad" style={{ minWidth: 110 }} />
            <Field label={t('alerts.wind_max')} value={f.windMax} onChangeText={(v) => setF({ ...f, windMax: v })} keyboardType="decimal-pad" style={{ minWidth: 110 }} />
          </Row>
          {edit.kind === 'safety' ? <Muted style={{ fontSize: 12, marginBottom: 8 }}>{t('alerts.safety_example')}</Muted> : (
            <>
              <Row style={{ gap: S.sm }}>
                <Field label={`${t('alerts.window')} ${t('ui.start_h')}`} value={f.ws} onChangeText={(v) => setF({ ...f, ws: v })} keyboardType="number-pad" style={{ minWidth: 110 }} />
                <Field label={`${t('alerts.window')} ${t('ui.end_h')}`} value={f.we} onChangeText={(v) => setF({ ...f, we: v })} keyboardType="number-pad" style={{ minWidth: 110 }} />
              </Row>
              <Picker label={t('alerts.tide')} value={edit.tide ?? null} onChange={(v) => setEdit({ ...edit, tide: v })} options={[{ value: null, label: t('common.all') }, { value: 'rising', label: t('tide.rising') }, { value: 'falling', label: t('tide.falling') }]} />
              <Picker label={t('home.activity')} value={edit.minActivity ?? null} onChange={(v) => setEdit({ ...edit, minActivity: v })} options={[{ value: null, label: t('common.all') }, { value: 'moderate', label: t('activity.moderate') }, { value: 'favorable', label: t('activity.favorable') }]} />
            </>
          )}
          <Picker label={t('alerts.days')} value={String(edit.daysAhead ?? 2)} onChange={(v) => setEdit({ ...edit, daysAhead: Number(v) })} options={['1', '2', '3', '4', '5', '6'].map((d) => ({ value: d, label: d }))} />
          <Row style={{ gap: S.sm }}>
            <Field label={`${t('alerts.quiet')} ${t('ui.start_h')}`} value={f.qs} onChangeText={(v) => setF({ ...f, qs: v })} keyboardType="number-pad" style={{ minWidth: 110 }} />
            <Field label={`${t('alerts.quiet')} ${t('ui.end_h')}`} value={f.qe} onChangeText={(v) => setF({ ...f, qe: v })} keyboardType="number-pad" style={{ minWidth: 110 }} />
          </Row>
          <Switch label={t('ui.active')} value={edit.enabled} onChange={(v) => setEdit({ ...edit, enabled: v })} />
          {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
          <Row style={{ gap: S.sm }}><Button label={t('common.save')} onPress={save} /><Button kind="ghost" label={t('common.cancel')} onPress={() => setEdit(null)} /></Row>
        </Card>
      )}
      <Gap />
      {rules.length === 0 ? <Empty text={t('alerts.empty')} /> : rules.map((r) => (
        <Card key={r.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={t(r.kind === 'safety' ? 'alerts.kind_safety' : 'alerts.kind_pref')} fg={r.kind === 'safety' ? C.danger : C.ocean} bg={r.kind === 'safety' ? C.dangerBg : C.foam} />
            <Muted>{r.enabled ? '●' : '○'}</Muted>
          </Row>
          <Txt style={{ fontWeight: '700', marginTop: 4 }}>{r.locationName} · {r.technique ? t('tech.' + r.technique) : ''}</Txt>
          <Muted>{[r.waveMax != null ? `↑ ${r.waveMax} m` : null, r.waveMin != null ? `↓ ${r.waveMin} m` : null, r.windMax != null ? `💨 ≤ ${r.windMax} km/h` : null, r.windowStartHour != null ? `${r.windowStartHour}h–${r.windowEndHour}h` : null, `${r.daysAhead ?? 2} j`].filter(Boolean).join(' · ')}</Muted>
          <Gap h={S.sm} />
          <Row style={{ gap: S.sm }}>
            <Button small kind="ghost" label={t('common.edit')} onPress={() => startEdit(r)} />
            <Button small kind="ghost" label={t('common.delete')} onPress={() => backend.deleteAlertRule(r.id).then(load)} />
          </Row>
        </Card>
      ))}
      {backend.mode === 'demo' && rules.length ? (
        <Button kind="secondary" label={t('alerts.demo_eval')} onPress={async () => setInfo(`${await evaluateRulesLocally(backend, lang)} notification(s)`)} />
      ) : null}
      {info ? <Muted>{info}</Muted> : null}
      <Muted style={{ fontSize: 11, marginTop: S.sm }}>{t('alerts.server_note')}</Muted>
    </Screen>
  );
}
