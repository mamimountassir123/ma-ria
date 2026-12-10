import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Image, Linking, ScrollView, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { baseLang, cityById, directionsUrl, guidesForSpotTechniques, type ClaritySpot } from '@bhar/core';
import { ClarityCard } from '@/components/Clarity';
import { useForecast } from '@/lib/marine';
import { RigsSection } from '@/components/Rigs';
import { Reminders, Badge, Button, Card, Empty, ErrorBox, Field, Gap, H2, Loading, Muted, Row, Screen, Txt } from '@/components/ui';
import LeafletView from '@/components/LeafletView';
import { buildMapHtml } from '@/components/mapHtml';
import { cityName, confirmAction, speciesName, statusColor } from '@/components/spots';
import { useApp } from '@/lib/app-context';
import type { FishingSpot, SpeciesBait } from '@/lib/backend';
import { C, S } from '@/lib/theme';

/** Clarté de l'eau (estimation) au spot ; position publique du spot, sinon point de la ville. */
function SpotClarity({ spot, pos }: { spot: FishingSpot; pos: { lat: number; lon: number } | null }) {
  const { t } = useApp();
  const city = cityById(spot.city_id);
  const p = pos ?? (city ? { lat: city.lat, lon: city.lon } : null);
  const { data, loading } = useForecast(p?.lat ?? 0, p?.lon ?? 0, 7, 3);
  const cs: ClaritySpot = useMemo(() => ({ depthM: spot.depth_m ?? null, shoreFacingDeg: spot.shore_facing_deg ?? null, nearRiver: spot.near_river ?? null, placeType: spot.place_type }),
    [spot.depth_m, spot.shore_facing_deg, spot.near_river, spot.place_type]);
  if (!p) return null;
  return (
    <View>
      <H2>👁 {t('m.visibility')}</H2>
      {data ? <ClarityCard hours={data.hours} spot={cs} region={city?.region ?? null} /> : loading ? <Loading /> : <Card><Txt>{t('clarity.unavailable')}</Txt></Card>}
    </View>
  );
}

export default function SpotDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, rtl, backend, session, roles } = useApp();
  const [spot, setSpot] = useState<FishingSpot | null | undefined>(undefined);
  const [baits, setBaits] = useState<SpeciesBait[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [s, b] = await Promise.all([backend.getFishingSpot(id), backend.listSpeciesBaits()]);
      setSpot(s); setBaits(b);
    } catch (e) { setErr((e as Error).message); setSpot(null); }
  }, [backend, id]);
  useEffect(() => { load(); }, [load]);

  const isAuthor = !!session && spot?.author_id === session.userId;
  const isStaff = roles.includes('admin') || roles.includes('moderator');
  // l'auteur voit sa position exacte ; les autres la position publique (approximative sauf choix de l'auteur)
  const pos = spot ? (isAuthor && spot.exact ? spot.exact : spot.public_lat !== null ? { lat: spot.public_lat, lon: spot.public_lon! } : null) : null;
  const html = useMemo(() => (pos ? buildMapHtml([{ lat: pos.lat, lon: pos.lon, kind: 'marker', color: C.danger }], pos, 12, rtl, t('map.unavailable')) : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos?.lat, pos?.lon, rtl]);

  if (spot === undefined) return <Screen><Loading /></Screen>;
  if (!spot) return <Screen>{err ? <ErrorBox message={err} onRetry={load} /> : <Empty text={t('spots.not_found')} />}</Screen>;

  const run = (fn: () => Promise<void>) => async () => {
    setMsg(null);
    try { await fn(); await load(); } catch (e) { setMsg((e as Error).message); }
  };
  const remove = () => confirmAction(t('spots.delete_confirm'), t('common.delete'), t('common.cancel'), async () => {
    try { await backend.deleteFishingSpot(spot.id); router.back(); } catch (e) { setMsg((e as Error).message); }
  });
  const ar = baseLang(lang) === 'ar';

  return (
    <Screen>
      <Stack.Screen options={{ title: spot.name }} />
      {spot.photos.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginBottom: S.sm }} contentContainerStyle={{ gap: S.sm }}>
          {spot.photos.map((p) => <Image key={p.path} source={{ uri: p.url }} style={{ width: 260, height: 180, borderRadius: 12, backgroundColor: C.foam }} accessibilityLabel={spot.name} />)}
        </ScrollView>
      ) : null}

      <Card>
        <H2>{spot.name}</H2>
        <Muted>📍 {cityName(spot.city_id, lang)} · {t('spots.place.' + spot.place_type)}</Muted>
        <Row style={{ gap: 6, marginTop: S.xs }}>
          {spot.techniques.map((x) => <Badge key={x} label={t('spots.tech.' + x)} fg={C.deep} bg={C.foam} />)}
          {isAuthor || isStaff ? <Badge label={t('spots.status.' + spot.status)} {...statusColor(spot.status)} /> : null}
        </Row>
        {spot.status === 'rejected' && spot.rejection_reason ? <Txt style={{ color: C.danger, marginTop: S.xs }}>{t('spots.rejected_reason', { reason: spot.rejection_reason })}</Txt> : null}
        <Muted style={{ marginTop: S.xs }}>{t('spots.author', { username: spot.username })}</Muted>
        {spot.description ? <><Gap h={S.sm} /><Txt>{spot.description}</Txt></> : null}
        {spot.access_info ? <><Gap h={S.sm} /><Txt style={{ fontWeight: '700' }}>🚶 {t('spots.access')}</Txt><Txt>{spot.access_info}</Txt></> : null}
        {spot.dangers ? <><Gap h={S.sm} /><Txt style={{ fontWeight: '700', color: C.danger }}>⚠️ {t('spots.dangers')}</Txt><Txt>{spot.dangers}</Txt></> : null}
        {spot.best_time ? <><Gap h={S.sm} /><Txt style={{ fontWeight: '700' }}>⏰ {t('spots.best_time')}</Txt><Txt>{spot.best_time}</Txt></> : null}
        <RigsSection guides={guidesForSpotTechniques(spot.techniques)} note={t('rigs.spot_note')} />
      </Card>

      {spot.techniques.includes('ghtis') ? (
        <View style={{ marginTop: S.md }}><Button kind="secondary" small icon="🤿" label={t('dive.title')} onPress={() => router.push('/diving')} /></View>
      ) : null}
      <Reminders lines={[t('spots.safety_note'), spot.techniques.includes('ghtis') && t('spots.ghtis_safety')]} />

      {pos ? (
        <Card>
          <H2>{t('spots.position')}</H2>
          {spot.location_visibility === 'approximate' && !isAuthor ? <Muted>{t('spots.approx_note')}</Muted> : null}
          <View style={{ height: 220, borderRadius: 12, overflow: 'hidden', marginVertical: S.sm }}><LeafletView html={html} /></View>
          <Button icon="🧭" label={t('spots.directions')} onPress={() => { Linking.openURL(directionsUrl(pos.lat, pos.lon)).catch(() => {}); }} />
        </Card>
      ) : null}

      <SpotClarity spot={spot} pos={pos} />

      <Card>
        <H2>🐟 {t('spots.species_section')}</H2>
        <Muted>{t('spots.declared_by_author')}</Muted>
        {spot.species.length ? spot.species.map((x) => {
          const ref = baits.filter((b) => b.species_id === x.species_id);
          return (
            <View key={x.species_id} style={{ paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.border }}>
              <Txt style={{ fontWeight: '800' }} >{speciesName(x.species_id, lang)}</Txt>
              <Muted>{t('spots.seasons')} : {x.seasons.map((s) => t('season.' + s)).join(', ')}</Muted>
              {x.baits ? <Txt>🪱 {t('spots.baits')} : {x.baits}</Txt> : null}
              {x.bait_note ? <Muted>{x.bait_note}</Muted> : null}
              {ref.length ? (
                <View style={{ marginTop: 4 }}>
                  <Muted style={{ fontWeight: '700', color: C.ok }}>✓ {t('season.baits_verified')}</Muted>
                  {ref.map((b) => <Muted key={b.id}>• {ar ? b.bait_ar : b.bait_fr}{(ar ? b.explanation_ar : b.explanation_fr) ? ` — ${ar ? b.explanation_ar : b.explanation_fr}` : ''} ({b.sources.map((s) => s.title).join(', ')} · {b.verified_at})</Muted>)}
                </View>
              ) : null}
              <Button kind="ghost" small label={`→ ${t('fish.species_db')}`} onPress={() => router.push(`/species/${x.species_id}`)} />
            </View>
          );
        }) : <Muted>{t('common.na')}</Muted>}
      </Card>

      {msg ? <ErrorBox message={msg.startsWith('spots.') ? t(msg) : msg} /> : null}
      {info ? <Txt style={{ color: C.ok, marginBottom: S.sm }}>{info}</Txt> : null}

      {isStaff && spot.status !== 'published' ? (
        <Card>
          <Button label={t('admin.approve')} onPress={run(() => backend.reviewFishingSpot(spot.id, 'approve', undefined, spot.updated_at))} />
          <Gap h={S.sm} />
          <Field label={t('admin.reject_reason')} value={reason} onChangeText={setReason} />
          <Button kind="danger" label={t('admin.reject')} disabled={!reason.trim()} onPress={run(() => backend.reviewFishingSpot(spot.id, 'reject', reason, spot.updated_at))} />
        </Card>
      ) : null}

      {isAuthor || isStaff ? (
        <View>
          {isAuthor ? <Muted style={{ fontSize: 13 }}>{t('spots.edit_review_note')}</Muted> : null}
          {!isAuthor ? <Muted style={{ fontSize: 13 }}>{t('spots.staff_edit_note')}</Muted> : null}
          <Button kind="secondary" icon="✏️" label={t('spots.edit')} onPress={() => router.push(`/mesayed/new?id=${spot.id}`)} />
          <Gap h={S.sm} />
          <Button kind="danger" label={t('spots.delete')} onPress={remove} />
        </View>
      ) : session ? (
        <Button kind="ghost" small label={`⚑ ${t('community.report')}`} onPress={run(async () => { await backend.report('fishing_spot', spot.id, 'other'); setInfo(t('community.reported')); })} />
      ) : null}
      <Muted style={{ fontSize: 13, marginTop: S.md }}>{t('spots.community_note')}</Muted>
    </Screen>
  );
}
