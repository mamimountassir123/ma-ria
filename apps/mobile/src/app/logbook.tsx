import React, { useCallback, useEffect, useState } from 'react';
import { baseLang } from '@bhar/core';
import { computeStats, PLACES, SPECIES, TECHNIQUES, type Species, type Technique } from '@bhar/core';
import { Badge, Button, Card, Empty, Field, Gap, H2, Muted, Row, Screen, Section, Stat, Switch, Txt } from '@/components/ui';
import { Bars } from '@/components/charts';
import { Picker } from '@/components/Picker';
import { RequireAuth } from '@/components/RequireAuth';
import { FishBgCard, hasFishPhoto, ON_PHOTO } from '@/components/FishBgCard';
import { useApp } from '@/lib/app-context';
import { dropFromQueue, enqueue, flushQueue, isNetworkError, mergeCatches, newLocalId, readCache, readQueue, writeCache } from '@/lib/catchQueue';
import type { CatchEntry } from '@/lib/backend';
import { C, S } from '@/lib/theme';
import { MONTHS_LONG } from '@bhar/core';

export default function Logbook() {
  return <RequireAuth><LogbookInner /></RequireAuth>;
}

function LogbookInner() {
  const { t, lang, backend, place, refPlaceId, session } = useApp();
  const uid = session!.userId;
  const [list, setList] = useState<(CatchEntry & { pending?: true })[]>([]);
  const [offline, setOffline] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [species, setSpecies] = useState<Species[]>([]);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [form, setForm] = useState({ species_id: null as string | null, technique: null as Technique | null, size: '', weight: '', bait: '', notes: '', date: new Date().toISOString().slice(0, 16), placeId: refPlaceId, consent: false, sea: '' });
  // Hors ligne : on envoie d'abord les prises en attente, puis on lit la liste ; sans réseau, la
  // dernière liste gardée sur le téléphone est affichée avec les prises en attente.
  const load = useCallback(async () => {
    const f = await flushQueue(uid, (c) => backend.createCatch(c));
    if (f.error) setErr(f.error.message);
    const queue = await readQueue(uid);
    try {
      const server = await backend.listCatches();
      await writeCache(uid, server);
      setOffline(false);
      setList(mergeCatches(server, queue));
    } catch (e) {
      if (!isNetworkError(e)) setErr((e as Error).message);
      setOffline(true);
      setList(mergeCatches(await readCache(uid), queue));
    }
  }, [backend, uid]);
  // Sans réseau : la liste des espèces livrée avec l'app.
  useEffect(() => { load(); backend.listSpecies().then(setSpecies).catch(() => setSpecies(SPECIES)); }, [load, backend]);

  const save = async () => {
    setErr(null); setInfo(null);
    try {
      const p = PLACES.find((x) => x.id === form.placeId)!;
      const caughtAt = new Date(form.date).toISOString();
      // Conditions du modèle : besoin du réseau ; sans réseau la prise est gardée sans elles.
      const model = form.consent ? await backend.catchConditions(p.lat, p.lon, caughtAt).catch((e) => { if (isNetworkError(e)) return null; throw e; }) : null;
      const entry: CatchEntry = {
        id: newLocalId(), caught_at: caughtAt, species_id: form.species_id, technique: form.technique,
        size_cm: form.size ? Number(form.size) : null, weight_kg: form.weight ? Number(form.weight) : null,
        bait: form.bait || null, spot_name: p.name.fr, lat: p.lat, lon: p.lon, notes: form.notes || null, photo_paths: [],
        conditions_observed: form.sea ? { sea_state: form.sea } : null, conditions_model: model, model_consent: form.consent,
      };
      try {
        await backend.createCatch(entry);
      } catch (e) {
        if (!isNetworkError(e)) throw e;
        await enqueue(uid, entry);
        setInfo(t('logbook.saved_offline'));
      }
      setAdding(false); load();
    } catch (e) { setErr((e as Error).message); }
  };

  const stats = computeStats(list.map((c) => ({ id: c.id, caughtAt: c.caught_at, speciesId: c.species_id, technique: c.technique, sizeCm: c.size_cm, weightKg: c.weight_kg, conditions: (c.conditions_model as { waveHeight?: number; tideState?: string } | null) ?? null })));
  const spName = (id: string) => { const s = species.find((x) => x.id === id); return s ? (baseLang(lang) === 'ar' ? s.arName : s.frName) : id === 'unknown' ? '?' : id; };

  return (
    <Screen noRefresh title={t('logbook.title')}>
      <Muted>🔒 {t('logbook.private')}</Muted>
      {offline ? <Muted>📴 {t('logbook.offline_list')}</Muted> : null}
      {info ? <Txt style={{ color: C.ok }}>✓ {info}</Txt> : null}
      <Gap h={S.sm} />
      {!adding ? <Button label={t('logbook.add')} onPress={() => setAdding(true)} /> : (
        <Card>
          <Picker label={t('fish.target_species')} value={form.species_id} onChange={(v) => setForm({ ...form, species_id: v })} options={[{ value: null, label: '?' }, ...species.map((s) => ({ value: s.id as string | null, label: baseLang(lang) === 'ar' ? s.arName : s.frName }))]} />
          <Picker label={t('fish.technique')} value={form.technique} onChange={(v) => setForm({ ...form, technique: v })} options={[{ value: null, label: '?' }, ...TECHNIQUES.map((x) => ({ value: x as Technique | null, label: t('tech.' + x) }))]} />
          <Picker label={t('logbook.spot')} value={form.placeId} onChange={(v) => setForm({ ...form, placeId: v })} options={PLACES.map((p) => ({ value: p.id, label: p.name[baseLang(lang)] }))} />
          <Field label={t('ui.date_input')} value={form.date} onChangeText={(v) => setForm({ ...form, date: v })} />
          <Row style={{ gap: S.sm }}>
            <Field label={t('logbook.size')} value={form.size} onChangeText={(v) => setForm({ ...form, size: v.replace(',', '.') })} keyboardType="decimal-pad" style={{ minWidth: 120 }} />
            <Field label={t('logbook.weight')} value={form.weight} onChangeText={(v) => setForm({ ...form, weight: v.replace(',', '.') })} keyboardType="decimal-pad" style={{ minWidth: 120 }} />
          </Row>
          <Field label={t('logbook.bait')} value={form.bait} onChangeText={(v) => setForm({ ...form, bait: v })} />
          <Field label={t('community.conditions_observed')} value={form.sea} onChangeText={(v) => setForm({ ...form, sea: v })} />
          <Field label={t('logbook.notes')} value={form.notes} onChangeText={(v) => setForm({ ...form, notes: v })} multiline />
          <Switch label={t('community.attach_conditions')} value={form.consent} onChange={(v) => setForm({ ...form, consent: v })} />
          {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
          <Row style={{ gap: S.sm }}><Button label={t('common.save')} onPress={save} /><Button kind="ghost" label={t('common.cancel')} onPress={() => setAdding(false)} /></Row>
        </Card>
      )}
      <Section title={t('logbook.stats')}>
        <Card>
          <Row>
            <Stat label={t('profile.catches')} value={String(stats.total)} />
            <Stat label={t('logbook.max_size')} value={stats.biggestCm !== null ? String(stats.biggestCm) : '—'} />
            <Stat label={t('logbook.avg_wave')} value={stats.avgWaveOnCatch !== null ? `${stats.avgWaveOnCatch} m` : '—'} sub={t('community.conditions_model')} />
          </Row>
          <Gap />
          <Muted>{t('logbook.by_month')}</Muted>
          <Bars data={stats.byMonth.map((v, i) => ({ label: MONTHS_LONG[lang][i].slice(0, 3), value: v }))} />
          <Muted>{t('logbook.by_species')}</Muted>
          <Row style={{ gap: 6 }}>{Object.entries(stats.bySpecies).map(([k, v]) => <Badge key={k} label={`${spName(k)} · ${v}`} fg={C.deep} bg={C.foam} />)}</Row>
          <Gap h={S.sm} />
          <Muted>{t('logbook.by_technique')}</Muted>
          <Row style={{ gap: 6 }}>{Object.entries(stats.byTechnique).map(([k, v]) => <Badge key={k} label={`${k === 'unknown' ? '?' : t('tech.' + k)} · ${v}`} fg={C.ocean} bg={C.foam} />)}</Row>
          <Gap h={S.sm} />
          <Muted>{t('logbook.waves_on_catch')}</Muted>
          <Bars data={Object.entries(stats.byWaveBand).map(([k, v]) => ({ label: k + ' m', value: v }))} color={C.ocean} />
        </Card>
      </Section>
      <Section title={t('profile.catches')}>
        {list.length === 0 ? <Empty text={t('logbook.empty')} /> : list.map((c) => {
          const ph = hasFishPhoto(c.species_id);
          const tx = ph ? { color: ON_PHOTO.text } : undefined;
          const mu = ph ? { color: ON_PHOTO.muted } : undefined;
          return (
          <FishBgCard key={c.id} speciesId={c.species_id}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H2 style={tx}>{c.species_id ? spName(c.species_id) : '?'}</H2>
              <Muted style={mu}>{c.caught_at.slice(0, 16).replace('T', ' ')}</Muted>
            </Row>
            {c.pending ? <Badge label={'⏳ ' + t('logbook.pending')} fg="#7A4B00" bg="#FFE7B3" /> : null}
            <Txt style={tx}>{[c.technique ? t('tech.' + c.technique) : null, c.size_cm ? `${c.size_cm} cm` : null, c.weight_kg ? `${c.weight_kg} kg` : null, c.bait, c.spot_name].filter(Boolean).join(' · ')}</Txt>
            {c.notes ? <Muted style={mu}>{c.notes}</Muted> : null}
            {c.conditions_observed ? <Muted style={mu}>👁 {t('community.conditions_observed')} : {String((c.conditions_observed as { sea_state?: string }).sea_state ?? '')}</Muted> : null}
            {c.conditions_model ? (() => { const m = c.conditions_model as Record<string, number | string | null>; return <Muted style={mu}>🖥 {t('community.conditions_model')} : 🌊 {m.waveHeight ?? '—'} m · 💨 {m.windSpeed ?? '—'} km/h · 🌡 {m.seaTemp ?? '—'} °C · {m.tideState ?? ''}</Muted>; })() : null}
            <Gap h={S.sm} />
            <Button small kind="ghost" label={t('common.delete')} onPress={() => (c.pending ? dropFromQueue(uid, c.id) : backend.deleteCatch(c.id)).then(load).catch((e) => setErr(isNetworkError(e) ? t('logbook.delete_offline') : e.message))} />
          </FishBgCard>
          );
        })}
      </Section>
    </Screen>
  );
}
