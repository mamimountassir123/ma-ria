import React, { useCallback, useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { baseLang } from '@bhar/core';
import { REGIONS, type CalendarEntry, type RegulationRecord, type Species, type SourceRef } from '@bhar/core';
import { Badge, Button, Card, Chip, ChipRow, Empty, Field, Gap, H2, Muted, Row, Screen, Txt } from '@/components/ui';
import { Picker } from '@/components/Picker';
import { useApp } from '@/lib/app-context';
import { SpotCard } from '@/components/spots';
import type { FishingSpotSummary } from '@/lib/backend';
import type { DataSource, Report, ReportTarget } from '@/lib/backend';
import { C, S } from '@/lib/theme';

type Tab = 'reports' | 'spots' | 'regulations' | 'species' | 'calendar' | 'sources' | 'settings';

export default function Admin() {
  const { t, roles } = useApp();
  const [tab, setTab] = useState<Tab>('reports');
  if (!roles.length) return <Screen><Card><Txt>{t('admin.forbidden')}</Txt></Card></Screen>;
  return (
    <Screen title={t('admin.title')}>
      <ChipRow>
        {(['reports', 'spots', 'regulations', 'species', 'calendar', 'sources', 'settings'] as Tab[]).map((x) => <Chip key={x} label={t('admin.' + x)} active={tab === x} onPress={() => setTab(x)} />)}
      </ChipRow>
      <Gap h={S.sm} />
      {tab === 'reports' ? <Reports /> : null}
      {tab === 'spots' ? <PendingSpots /> : null}
      {tab === 'regulations' ? <Regulations /> : null}
      {tab === 'species' ? <SpeciesAdmin /> : null}
      {tab === 'calendar' ? <CalendarAdmin /> : null}
      {tab === 'sources' ? <Sources /> : null}
      {tab === 'settings' ? <Settings /> : null}
    </Screen>
  );
}

/** Mesayed : file des spots en attente (publication / refus motivé, audités côté serveur). */
function PendingSpots() {
  const { t, backend } = useApp();
  const [list, setList] = useState<FishingSpotSummary[] | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => backend.searchFishingSpots({ status: 'pending' }, { limit: 50 }).then((p) => setList(p.items)).catch((e) => setMsg(e.message)), [backend]);
  useEffect(() => { load(); }, [load]);
  const act = (id: string, decision: 'approve' | 'reject') => async () => {
    setMsg(null);
    try { await backend.reviewFishingSpot(id, decision, reasons[id], list?.find((s) => s.id === id)?.updated_at ?? ''); await load(); } catch (e) { setMsg((e as Error).message); }
  };
  if (!list) return <Muted>{t('common.loading')}</Muted>;
  return (
    <>
      {msg ? <Txt style={{ color: C.danger }}>{msg.startsWith('spots.') ? t(msg) : msg}</Txt> : null}
      {!list.length ? <Empty text={t('admin.no_pending_spots')} /> : list.map((s) => (
        <Card key={s.id}>
          <SpotCard s={s} showStatus />
          <Button small label={t('admin.approve')} onPress={act(s.id, 'approve')} />
          <Gap h={S.xs} />
          <Field label={t('admin.reject_reason')} value={reasons[s.id] ?? ''} onChangeText={(v) => setReasons({ ...reasons, [s.id]: v })} />
          <Button small kind="danger" label={t('admin.reject')} disabled={!(reasons[s.id] ?? '').trim()} onPress={act(s.id, 'reject')} />
        </Card>
      ))}
    </>
  );
}

function Reports() {
  const { t, backend } = useApp();
  const [list, setList] = useState<Report[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => backend.listReports().then(setList).catch((e) => setMsg(e.message)), [backend]);
  useEffect(() => { load(); }, [load]);
  const act = (r: Report, action: string) => async () => {
    try {
      const target = action === 'suspend' ? (r.target_type === 'user' ? r.target_id : r.target_id) : r.target_id;
      await backend.moderate(action === 'suspend' ? 'user' : r.target_type, target, action);
      load();
    } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <>
      {msg ? <Muted style={{ color: C.danger }}>{msg}</Muted> : null}
      {list.length === 0 ? <Empty text={t('admin.no_reports')} /> : list.map((r) => <ReportCard key={r.id} r={r} act={act} />)}
    </>
  );
}

/** Un signalement avec le contenu visé (texte, photo, auteur) et qui l'a signalé, pour décider sur pièce. */
function ReportCard({ r, act }: { r: Report; act: (r: Report, action: string) => () => Promise<void> }) {
  const { t, backend } = useApp();
  const [target, setTarget] = useState<ReportTarget | null | undefined>(undefined);
  const [reporter, setReporter] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    backend.getReportTarget(r.target_type, r.target_id).then((x) => { if (live) setTarget(x); }).catch(() => { if (live) setTarget(null); });
    backend.getProfile(r.reporter_id).then((p) => { if (live) setReporter(p?.username ?? null); }).catch(() => {});
    return () => { live = false; };
  }, [backend, r]);
  const when = (iso: string) => new Date(iso).toLocaleString();
  return (
    <Card>
      <Row style={{ gap: S.sm }}>
        <Badge label={t('admin.target.' + r.target_type)} fg={C.deep} bg={C.foam} />
        <Badge label={t('admin.reason.' + r.reason)} fg={C.danger} bg={C.dangerBg} />
        {target?.removed ? <Badge label={t('admin.hidden')} fg={C.warn} bg={C.foam} /> : null}
      </Row>
      <Muted style={{ marginTop: 4 }}>⚑ {t('admin.reported_by', { user: reporter ?? '…', date: when(r.created_at) })}</Muted>
      {r.details ? <Txt style={{ marginTop: 4 }}>💬 {r.details}</Txt> : null}

      {/* Contenu signalé */}
      <View style={{ marginTop: S.sm, padding: S.sm, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg }}>
        {target === undefined ? <Muted>…</Muted> : target === null ? <Muted>{t('admin.target_missing')}</Muted> : (
          <>
            <Txt style={{ fontWeight: '800' }}>👤 {target.author ?? '—'}{target.created_at ? <Muted> · {when(target.created_at)}</Muted> : null}</Txt>
            {target.title ? <Txt style={{ fontWeight: '700', marginTop: 2 }}>{target.title}</Txt> : null}
            <Txt style={{ marginTop: 4 }}>{target.text?.trim() ? target.text : <Muted>{t('admin.no_text')}</Muted>}</Txt>
            {target.photo_url ? <Image source={{ uri: target.photo_url }} style={{ width: '100%', height: 180, borderRadius: 10, marginTop: S.sm }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
            <Row style={{ gap: S.sm, marginTop: S.sm }}>
              {target.href ? <Button small kind="secondary" label={`👁 ${t('admin.open')}`} onPress={() => router.push(target.href as Href)} /> : null}
              {target.author_id && r.target_type !== 'user' ? <Button small kind="ghost" label={`👤 ${t('admin.author_profile')}`} onPress={() => router.push(`/user/${target.author_id}`)} /> : null}
            </Row>
          </>
        )}
      </View>

      <Row style={{ gap: S.sm, marginTop: S.sm }}>
        {r.target_type !== 'user' && r.target_type !== 'group' ? <Button small kind="danger" label={t('admin.remove_content')} onPress={act(r, 'remove')} /> : null}
        {r.target_type === 'user' ? <Button small kind="danger" label={t('admin.suspend')} onPress={act(r, 'suspend')} /> : null}
        <Button small kind="ghost" label={t('admin.resolve')} onPress={act(r, 'dismiss_report')} />
      </Row>
    </Card>
  );
}

const emptySource = (): SourceRef => ({ title: '', url: '', accessed: new Date().toISOString().slice(0, 10), kind: 'official', confidence: 'high' });

function Regulations() {
  const { backend } = useApp();
  const [list, setList] = useState<RegulationRecord[]>([]);
  const [r, setR] = useState<RegulationRecord | null>(null);
  const [src, setSrc] = useState<SourceRef>(emptySource());
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(() => backend.listRegulations().then(setList), [backend]);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    if (!r) return;
    const rec: RegulationRecord = { ...r, officialSource: src.url ? src : r.officialSource };
    if (rec.verification === 'verified' && (!rec.officialSource?.url || !rec.verifiedAt)) { setMsg('Une règle « vérifiée » exige une source officielle (URL) et une date de vérification.'); return; }
    try { await backend.upsertRegulation(rec); setR(null); load(); setMsg('✓'); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <>
      <Button small label="+ Règle" onPress={() => { setR({ id: `reg-${Date.now()}`, title: '', kind: 'min_size', scope: 'Eaux maritimes marocaines', value: '', verification: 'to_verify', officialSource: null, verifiedAt: null }); setSrc(emptySource()); }} />
      {r ? (
        <Card>
          <Field label="Titre" value={r.title} onChangeText={(v) => setR({ ...r, title: v })} />
          <Picker label="Type" value={r.kind} onChange={(v) => setR({ ...r, kind: v })} options={(['min_size', 'protected_species', 'closure', 'zone', 'technique', 'license', 'reference'] as const).map((k) => ({ value: k, label: k }))} />
          <Field label="Espèce (id, facultatif)" value={r.speciesId ?? ''} onChangeText={(v) => setR({ ...r, speciesId: v || null })} />
          <Field label="Champ d'application" value={r.scope} onChangeText={(v) => setR({ ...r, scope: v })} />
          <Field label="Valeur (ex. 20 cm)" value={r.value ?? ''} onChangeText={(v) => setR({ ...r, value: v })} />
          <Field label="Source officielle — titre" value={src.title} onChangeText={(v) => setSrc({ ...src, title: v })} />
          <Field label="Source officielle — URL" value={src.url} onChangeText={(v) => setSrc({ ...src, url: v })} autoCapitalize="none" />
          <Field label="Date de vérification (AAAA-MM-JJ)" value={r.verifiedAt ?? ''} onChangeText={(v) => setR({ ...r, verifiedAt: v || null })} />
          <Picker label="Statut" value={r.verification} onChange={(v) => setR({ ...r, verification: v })} options={(['to_verify', 'verified', 'outdated'] as const).map((k) => ({ value: k, label: k }))} />
          <Row style={{ gap: S.sm }}><Button label="Enregistrer" onPress={save} /><Button kind="ghost" label="Annuler" onPress={() => setR(null)} /></Row>
        </Card>
      ) : null}
      {msg ? <Muted>{msg}</Muted> : null}
      {list.map((x) => (
        <Card key={x.id} onPress={() => { setR(x); setSrc(x.officialSource ?? emptySource()); }}>
          <Badge label={x.verification} fg={x.verification === 'verified' ? C.ok : C.warn} bg={x.verification === 'verified' ? C.okBg : C.warnBg} />
          <Txt style={{ fontWeight: '700' }}>{x.title}</Txt>
          <Muted>{x.scope} {x.value ? `· ${x.value}` : ''}</Muted>
        </Card>
      ))}
    </>
  );
}

function SpeciesAdmin() {
  const { backend } = useApp();
  const [list, setList] = useState<Species[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [field, setField] = useState<'legal_min_size' | 'protection_status' | 'closures' | 'spawning' | 'distribution'>('legal_min_size');
  const [value, setValue] = useState('');
  const [src, setSrc] = useState<SourceRef>(emptySource());
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { backend.listSpecies().then(setList); }, [backend]);
  const save = async () => {
    if (!sel) return;
    if (!src.url || !src.title) { setMsg('Source obligatoire.'); return; }
    let v: unknown = value;
    if (field === 'legal_min_size') {
      const m = /([\d.,]+)\s*(cm|kg|g)/i.exec(value);
      if (!m) { setMsg('Format : « 20 cm »'); return; }
      v = { value: Number(m[1].replace(',', '.')), unit: m[2].toLowerCase() };
    }
    try {
      await backend.updateSpeciesField(sel, field, { value: v, verification: 'verified', sources: [src], verifiedAt: new Date().toISOString().slice(0, 10) });
      setMsg('✓ Enregistré comme vérifié avec sa source.');
    } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <Card>
      <H2>Vérifier une information espèce</H2>
      <Muted>Une valeur n'est publiée qu'avec une source et une date de vérification.</Muted>
      <Picker label="Espèce" value={sel} onChange={setSel} options={list.map((s) => ({ value: s.id as string | null, label: s.frName }))} />
      <Picker label="Champ" value={field} onChange={setField} options={(['legal_min_size', 'protection_status', 'closures', 'spawning', 'distribution'] as const).map((k) => ({ value: k, label: k }))} />
      <Field label="Valeur" value={value} onChangeText={setValue} />
      <Field label="Source — titre" value={src.title} onChangeText={(v) => setSrc({ ...src, title: v })} />
      <Field label="Source — URL" value={src.url} onChangeText={(v) => setSrc({ ...src, url: v })} autoCapitalize="none" />
      <Button label="Enregistrer (vérifié)" onPress={save} disabled={!sel} />
      {msg ? <Muted>{msg}</Muted> : null}
    </Card>
  );
}

function CalendarAdmin() {
  const { lang, backend } = useApp();
  const [species, setSpecies] = useState<Species[]>([]);
  const [e, setE] = useState<CalendarEntry>({ speciesId: '', region: 'atlantique_nord', kind: 'presence', months: [], verification: 'verified', sources: [] });
  const [src, setSrc] = useState<SourceRef>({ ...emptySource(), kind: 'scientific' });
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { backend.listSpecies().then(setSpecies); }, [backend]);
  const toggle = (m: number) => setE({ ...e, months: e.months.includes(m) ? e.months.filter((x) => x !== m) : [...e.months, m].sort((a, b) => a - b) });
  const save = async () => {
    if (!src.url) { setMsg('Source obligatoire.'); return; }
    try { await backend.upsertCalendar({ ...e, sources: [src] }); setMsg('✓'); } catch (err) { setMsg((err as Error).message); }
  };
  return (
    <Card>
      <Picker label="Espèce" value={e.speciesId || null} onChange={(v) => setE({ ...e, speciesId: v ?? '' })} options={species.map((s) => ({ value: s.id as string | null, label: s.frName }))} />
      <Picker label="Région" value={e.region} onChange={(v) => setE({ ...e, region: v })} options={REGIONS.map((r) => ({ value: r.id, label: baseLang(lang) === 'ar' ? r.ar : r.fr }))} />
      <Picker label="Type" value={e.kind} onChange={(v) => setE({ ...e, kind: v })} options={(['presence', 'migration', 'spawning', 'feeding', 'restriction'] as const).map((k) => ({ value: k, label: k }))} />
      <Muted>Mois</Muted>
      <Row style={{ gap: 4 }}>{Array.from({ length: 12 }, (_, i) => i + 1).map((m) => <Chip key={m} label={String(m)} active={e.months.includes(m)} onPress={() => toggle(m)} />)}</Row>
      <Field label="Source — titre" value={src.title} onChangeText={(v) => setSrc({ ...src, title: v })} />
      <Field label="Source — URL" value={src.url} onChangeText={(v) => setSrc({ ...src, url: v })} autoCapitalize="none" />
      <Button label="Ajouter" onPress={save} disabled={!e.speciesId || !e.months.length} />
      {msg ? <Muted>{msg}</Muted> : null}
    </Card>
  );
}

function Sources() {
  const { backend } = useApp();
  const [list, setList] = useState<DataSource[]>([]);
  useEffect(() => { backend.listSources().then(setList); }, [backend]);
  return (
    <>
      {list.map((s) => (
        <Card key={s.id}>
          <Row style={{ gap: S.sm }}><Txt style={{ fontWeight: '700' }}>{s.name}</Txt><Badge label={s.status} fg={s.status === 'active' ? C.ok : C.warn} bg={s.status === 'active' ? C.okBg : C.warnBg} /></Row>
          <Muted>{s.kind} · {s.url}</Muted>
          {s.terms ? <Muted>Conditions : {s.terms}</Muted> : null}
          {s.free_tier ? <Muted>Quota gratuit : {s.free_tier}</Muted> : null}
          {s.limitations ? <Muted>Limites : {s.limitations}</Muted> : null}
        </Card>
      ))}
    </>
  );
}

function Settings() {
  const { backend } = useApp();
  const [key, setKey] = useState('notifications');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { backend.getSetting(key).then((v) => setText(JSON.stringify(v, null, 2))); }, [backend, key]);
  const save = async () => {
    try { await backend.setSetting(key, JSON.parse(text)); setMsg('✓'); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <Card>
      <Picker label="Paramètre" value={key} onChange={setKey} options={['notifications', 'safety_thresholds', 'forecast_cache_minutes'].map((k) => ({ value: k, label: k }))} />
      <Field label="Valeur (JSON)" value={text} onChangeText={setText} multiline style={{ minHeight: 200, fontFamily: 'monospace', fontSize: 12 }} />
      <Button label="Enregistrer" onPress={save} />
      {msg ? <Muted>{msg}</Muted> : null}
    </Card>
  );
}
