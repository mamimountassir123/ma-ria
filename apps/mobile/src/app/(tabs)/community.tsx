import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { baseLang, REGIONS, TECHNIQUES, type Technique } from '@bhar/core';
import { Button, Card, Chip, ChipRow, Empty, Gap, Loading, MoreInfo, Muted, Row, Screen, Txt } from '@/components/ui';
import { Avatar, PostCard, useTimeAgo } from '@/components/PostCard';
import { useApp } from '@/lib/app-context';
import type { Group, Observation, Post, PostType } from '@/lib/backend';
import { C, R, S, themed } from '@/lib/theme';

type Tab = 'feed' | 'groups' | 'observations';
// Taille d'une page du fil : peu de postes au départ, la suite au défilement.
const FEED_PAGE = 6;
const TYPES: PostType[] = ['catch', 'trip', 'tip', 'question', 'observation', 'text'];

function BigTab({ icon, label, active, onPress }: { icon: string; label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: active }} style={[s.tab, active && s.tabActive]}>
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={[s.tabText, active && { color: C.white }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

function Shortcut({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.shortcut, pressed && { backgroundColor: C.foam }]}>
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={s.shortcutText} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export default function Community() {
  const { t, lang, backend, session, profile } = useApp();
  const ago = useTimeAgo();
  const [tab, setTab] = useState<Tab>('feed');
  const [region, setRegion] = useState<string | null>(null);
  const [technique, setTechnique] = useState<Technique | null>(null);
  const [type, setType] = useState<PostType | null>(null);
  const [scope, setScope] = useState<'all' | 'following' | 'saved'>('all');
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [obs, setObs] = useState<Observation[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [moreBusy, setMoreBusy] = useState(false);
  const loadingMore = useRef(false);
  const feedFilters = useMemo(() => ({ region_id: region, technique, type, following: scope === 'following', saved: scope === 'saved' }), [region, technique, type, scope]);
  const [err, setErr] = useState<string | null>(null);
  const go = (h: Href) => () => router.push(session ? h : '/auth');

  // quiet : mise à jour après une action (enregistrer, supprimer…) sans l'indicateur de chargement.
  const load = useCallback(async (quiet?: unknown) => {
    const silent = quiet === true;
    if (!silent) { setLoading(true); setErr(null); }
    try {
      if (tab === 'feed') {
        const first = await backend.listPosts(feedFilters, null, FEED_PAGE);
        // Mise à jour discrète : on garde les pages déjà chargées plus bas (plus anciennes que la 1re page).
        const edge = first.length === FEED_PAGE ? first[first.length - 1].publish_at : null;
        setPosts((cur) => (silent && cur && edge ? [...first, ...cur.filter((x) => x.publish_at < edge)] : first));
        if (!silent) setHasMore(first.length === FEED_PAGE);
      }
      if (tab === 'groups') setGroups(await backend.listGroups());
      if (tab === 'observations') setObs(await backend.listObservations(region));
    } catch (e) { if (!silent) setErr((e as Error).message); }
    if (!silent) setLoading(false);
  }, [backend, tab, feedFilters]);
  useEffect(() => { load(); }, [load]);

  // Chargement progressif : les postes suivants arrivent quand on approche du bas (pas tout d'un coup).
  const more = async () => {
    if (tab !== 'feed' || !posts?.length || !hasMore || loadingMore.current) return;
    loadingMore.current = true; setMoreBusy(true);
    try {
      const next = await backend.listPosts(feedFilters, posts[posts.length - 1].publish_at, FEED_PAGE);
      setPosts((cur) => [...(cur ?? []), ...next.filter((x) => !(cur ?? []).some((c) => c.id === x.id))]);
      setHasMore(next.length === FEED_PAGE);
    } catch { /* on réessaiera au prochain défilement */ }
    loadingMore.current = false; setMoreBusy(false);
  };
  const regionName = (id: string) => { const r = REGIONS.find((x) => x.id === id); return r ? (baseLang(lang) === 'ar' ? r.ar : r.fr) : id; };
  const me = profile?.display_name ?? profile?.username ?? '?';

  return (
    <Screen refreshing={loading} onRefresh={load} onEndReached={more}>
      {/* header */}
      <Row style={{ justifyContent: 'space-between', marginBottom: S.sm }}>
        <Text style={s.h1}>👥 {t('tab.community')}</Text>
        <Row style={{ gap: S.xs }}>
          <Pressable onPress={() => router.push('/user/search')} accessibilityRole="button" accessibilityLabel={t('usersearch.title')} style={s.iconBtn}><Text style={{ fontSize: 24 }}>🔎</Text></Pressable>
          <Pressable onPress={go('/messages')} accessibilityRole="button" accessibilityLabel={t('community.messages')} style={s.iconBtn}><Text style={{ fontSize: 24 }}>✉️</Text></Pressable>
          <Pressable onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel={t('alerts.in_app')} style={s.iconBtn}><Text style={{ fontSize: 24 }}>🔔</Text></Pressable>
        </Row>
      </Row>

      {/* tabs */}
      <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
        <BigTab icon="🏠" label={t('community.feed')} active={tab === 'feed'} onPress={() => setTab('feed')} />
        <BigTab icon="👥" label={t('community.groups')} active={tab === 'groups'} onPress={() => setTab('groups')} />
        <BigTab icon="🌊" label={t('community.live_sea')} active={tab === 'observations'} onPress={() => setTab('observations')} />
      </Row>
      <Gap h={S.md} />

      {tab === 'feed' ? (
        <>
          {/* "What's new?" composer, like a social network */}
          <View style={s.composer}>
            <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
              {session ? <Avatar name={me} url={profile?.avatar_url} /> : <Avatar name="🎣" />}
              <Pressable onPress={go('/post/new')} style={s.composerInput} accessibilityRole="button" accessibilityLabel={t('community.new_post')}>
                <Text style={{ fontSize: 16, color: C.muted }} numberOfLines={1}>{t('community.whats_new')}</Text>
              </Pressable>
            </Row>
            <Row style={{ marginTop: S.sm, flexWrap: 'nowrap', borderTopWidth: 1, borderTopColor: C.border, paddingTop: S.xs }}>
              <Shortcut icon="📷" label={t('community.btn_catch')} onPress={go('/post/new?type=catch')} />
              <Shortcut icon="❓" label={t('community.btn_question')} onPress={go('/post/new?type=question')} />
              <Shortcut icon="🌊" label={t('community.btn_sea')} onPress={go('/observation/new')} />
            </Row>
          </View>

          {/* simple scope chips; everything else under "Filter" */}
          {/* One choice only in this row: "Plongée" is a shortcut for the spearfishing filter, so it is
              exclusive with All / Following / Saved and "All" clears it (it used to stay stuck). */}
          <ChipRow>
            <Chip label={`🌍 ${t('common.all')}`} active={scope === 'all' && technique !== 'spearfishing'} onPress={() => { setScope('all'); if (technique === 'spearfishing') setTechnique(null); }} />
            <Chip label={`⭐ ${t('profile.following')}`} active={scope === 'following' && technique !== 'spearfishing'} onPress={() => { setScope('following'); if (technique === 'spearfishing') setTechnique(null); }} />
            <Chip label={`🔖 ${t('community.saved')}`} active={scope === 'saved' && technique !== 'spearfishing'} onPress={() => { setScope('saved'); if (technique === 'spearfishing') setTechnique(null); }} />
            <Chip label={'🤿 ' + t('community.divers')} active={technique === 'spearfishing'} onPress={() => { if (technique === 'spearfishing') setTechnique(null); else { setTechnique('spearfishing'); setScope('all'); } }} />
          </ChipRow>
          <MoreInfo label={`🔎 ${t('community.filters')}${region || technique || type ? ' •' : ''}`}>
            <Muted>{t('community.filter_region')}</Muted>
            <ChipRow>
              <Chip label={t('common.all')} active={!region} onPress={() => setRegion(null)} />
              {REGIONS.map((r) => <Chip key={r.id} label={regionName(r.id)} active={region === r.id} onPress={() => setRegion(r.id)} />)}
            </ChipRow>
            <Muted>{t('community.filter_type')}</Muted>
            <ChipRow>{TYPES.map((x) => <Chip key={x} label={t('post.type.' + x)} active={type === x} onPress={() => setType(type === x ? null : x)} />)}</ChipRow>
            <ChipRow>{TECHNIQUES.map((x) => <Chip key={x} label={t('tech.' + x)} active={technique === x} onPress={() => setTechnique(technique === x ? null : x)} />)}</ChipRow>
          </MoreInfo>
          <Gap h={S.md} />

          {err ? <Muted style={{ color: C.danger }}>{err}</Muted> : null}
          {!posts ? <Loading /> : posts.length === 0 ? <Empty text={t('community.empty')} /> : posts.map((p) => <PostCard key={p.id} post={p} onChange={() => load(true)} />)}
          {moreBusy ? <Loading /> : null}

          <Card style={{ backgroundColor: C.foam, marginTop: S.md }}>
            <Txt style={{ fontWeight: '700' }}>ℹ️ {t('community.help')}</Txt>
            <MoreInfo label={t('community.rules')} text={t('community.rules_text')} />
          </Card>
        </>
      ) : null}

      {tab === 'groups' ? (
        <>
          <Button icon="➕" label={t('community.create_group')} onPress={go('/group/new')} />
          <Gap h={S.md} />
          {groups.length === 0 ? <Empty text={t('community.empty')} /> : groups.map((g) => (
            <Pressable key={g.id} onPress={() => router.push(`/group/${g.id}`)} accessibilityRole="button" style={({ pressed }) => [s.group, pressed && { opacity: 0.85 }]}>
              <Avatar name={g.name} size={52} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '800', fontSize: 17 }} numberOfLines={1}>{g.name} {g.is_private ? '🔒' : ''}</Txt>
                {g.description ? <Txt numberOfLines={1} style={{ color: C.muted, fontSize: 14 }}>{g.description}</Txt> : null}
                <Muted>👥 {g.member_count ?? 0}{g.region_id ? ` · 📍 ${regionName(g.region_id)}` : ''}</Muted>
              </View>
              {g.my_role ? <Text style={{ fontSize: 20 }}>✅</Text> : <Text style={s.join}>{t('community.join')}</Text>}
            </Pressable>
          ))}
        </>
      ) : null}

      {tab === 'observations' ? (
        <>
          <Button icon="🌊" label={t('community.new_observation')} onPress={go('/observation/new')} />
          <Muted style={{ marginTop: S.sm }}>{t('community.observation_note')}</Muted>
          <Gap h={S.sm} />
          {obs.length === 0 ? <Empty text={t('community.empty')} /> : obs.map((o) => (
            <View key={o.id} style={s.obs}>
              <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
                <Avatar name={o.username} size={40} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontWeight: '800' }}>@{o.username}</Txt>
                  <Muted>{ago(o.observed_at)}</Muted>
                </View>
              </Row>
              <Row style={{ gap: S.xs, marginTop: S.sm }}>
                {o.sea_state ? <View style={s.tag}><Text style={s.tagText}>🌊 {t('sea.' + o.sea_state)}</Text></View> : null}
                {o.visibility_m != null ? <View style={s.tag}><Text style={s.tagText}>👁 {o.visibility_m} m</Text></View> : null}
                {o.current_strength ? <View style={s.tag}><Text style={s.tagText}>↗️ {t('obs.current')} : {t('level.' + o.current_strength)}</Text></View> : null}
                {o.fish_activity ? <View style={s.tag}><Text style={s.tagText}>🐟 {t('level.' + o.fish_activity)}</Text></View> : null}
                {o.access_state ? <View style={s.tag}><Text style={s.tagText}>🚶 {o.access_state}</Text></View> : null}
              </Row>
              {o.fish_presence ? <Txt style={{ marginTop: S.xs }}>🐟 {o.fish_presence}</Txt> : null}
              {o.body ? <Txt style={{ marginTop: S.xs }}>{o.body}</Txt> : null}
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const s = themed(() => StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '900', color: C.deep },
  iconBtn: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, minHeight: 64, borderRadius: R.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabActive: { backgroundColor: C.ocean, borderColor: C.ocean },
  tabText: { fontSize: 14, fontWeight: '800', color: C.deep, marginTop: 2 },
  composer: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, padding: S.md, marginBottom: S.sm },
  composerInput: { flex: 1, minHeight: 46, borderRadius: 23, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg, justifyContent: 'center', paddingHorizontal: S.lg },
  shortcut: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 46, borderRadius: R.sm },
  shortcutText: { fontSize: 14, fontWeight: '700', color: C.deep },
  group: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, padding: S.md, marginBottom: S.sm },
  join: { fontSize: 14, fontWeight: '800', color: C.white, backgroundColor: C.ocean, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, overflow: 'hidden' },
  obs: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, padding: S.md, marginBottom: S.sm },
  tag: { backgroundColor: C.foam, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 },
  tagText: { fontSize: 14, fontWeight: '700', color: C.deep },
}));
