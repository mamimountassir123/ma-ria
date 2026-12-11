import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { baseLang, speciesById, speciesPhoto } from '@bhar/core';
import { useApp } from '@/lib/app-context';
import { speciesImage } from '@/lib/speciesImages';
import type { Liker, Post, ReportReason } from '@/lib/backend';
import { C, R, S, themed } from '@/lib/theme';
import { Muted, Row, Txt } from './ui';
import { ImageViewer } from './ImageViewer';

const TYPE_ICON: Record<string, string> = { catch: '🐟', trip: '⛵', tip: '💡', question: '❓', observation: '🌊', text: '📝' };
const AVATAR_COLORS = ['#0B5C9E', '#13B5B1', '#1B7F4B', '#B26A00', '#7A3E9D', '#C62828'];

/** "il y a 2 h" — relative time, short and easy to read. */
export function useTimeAgo() {
  const { t } = useApp();
  return (iso: string) => {
    const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (min < 1) return t('time.now');
    if (min < 60) return t('time.min', { n: min });
    if (min < 60 * 24) return t('time.h', { n: Math.round(min / 60) });
    if (min < 60 * 24 * 7) return t('time.d', { n: Math.round(min / 1440) });
    return new Date(iso).toLocaleDateString();
  };
}

export function Avatar({ name, url, size = 44 }: { name: string; url?: string | null; size?: number }) {
  const color = AVATAR_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  if (url) return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.white, fontWeight: '900', fontSize: size * 0.42 }}>{([...name][0] ?? '?').toUpperCase()}</Text>
    </View>
  );
}

function Action({ icon, label, active, onPress }: { icon: string; label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [s.action, pressed && { backgroundColor: C.foam }]}>
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={[s.actionText, active && { color: C.ocean }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

export function PostCard({ post, onChange }: { post: Post; onChange?: () => void }) {
  const { t, lang, backend, session } = useApp();
  const ago = useTimeAgo();
  const [menu, setMenu] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [viewer, setViewer] = useState<number | null>(null); // photo ouverte en grand (index), sans recharger la publication
  // J'aime affiché tout de suite (carte et photo en grand), sans recharger la liste.
  const [liked, setLiked] = useState(post.reacted_by_me);
  const [likes, setLikes] = useState(post.reaction_count);
  useEffect(() => { setLiked(post.reacted_by_me); setLikes(post.reaction_count); }, [post.reacted_by_me, post.reaction_count]);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const sp = post.species_id ? speciesById(post.species_id) : null;
  const spPhoto = sp ? speciesPhoto(sp.id) : null;
  const spImg = sp ? speciesImage(sp.id, sp.photoUrl) : null;
  const need = (fn: () => Promise<void>, done?: string) => async () => {
    if (!session) { router.push('/auth'); return; }
    try { await fn(); if (done) setNotice(done); onChange?.(); } catch { /* ignore */ }
  };
  const share = async () => {
    const text = `${post.body ?? ''} — Mouja @${post.username}`;
    if (Platform.OS === 'web') { await (navigator as Navigator & { share?: (d: { text: string }) => Promise<void> }).share?.({ text }).catch(() => {}); }
    else await Share.share({ message: text });
  };
  const toggleLike = async () => {
    if (!session) { setViewer(null); router.push('/auth'); return; }
    const next = !liked;
    setLiked(next); setLikes((n) => Math.max(0, n + (next ? 1 : -1)));
    try { await backend.react(post.id, next); } catch { setLiked(!next); setLikes((n) => Math.max(0, n + (next ? -1 : 1))); }
    if (likers) backend.postLikers(post.id).then(setLikers).catch(() => {});
  };
  // Qui a aimé : liste chargée seulement quand on touche le compteur.
  const [likers, setLikers] = useState<Liker[] | null>(null);
  const toggleLikers = () => {
    if (likers) { setLikers(null); return; }
    backend.postLikers(post.id).then(setLikers).catch(() => setLikers([]));
  };
  // Commenter depuis la photo : ferme la photo ; ouvre la publication seulement si on n'y est pas déjà.
  const openComments = () => { setViewer(null); if (pathname !== `/post/${post.id}`) router.push(`/post/${post.id}`); };
  const report = (reason: ReportReason) => need(() => backend.report('post', post.id, reason), t('community.reported'));
  const obsCond = post.conditions_observed as Record<string, string> | null;
  const modelCond = post.conditions_model as Record<string, number | string | null> | null;
  const name = post.display_name ?? post.username;
  const images = post.media.filter((m) => m.kind === 'image');
  const mine = session?.userId === post.author_id;

  return (
    <View style={s.card}>
      {/* header: avatar, name, time, type */}
      <Row style={{ gap: S.sm, flexWrap: 'nowrap', paddingHorizontal: S.md, paddingTop: S.md }}>
        <Pressable onPress={() => router.push(`/user/${post.author_id}`)} accessibilityRole="button" accessibilityLabel={name}>
          <Avatar name={name} url={post.avatar_url} />
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={() => router.push(`/user/${post.author_id}`)}>
          <Row style={{ gap: S.xs, flexWrap: 'nowrap' }}>
            <Txt style={{ fontWeight: '800', flexShrink: 1 }} numberOfLines={1}>{name}</Txt>
            {post.author_is_team ? <View style={s.team}><Text style={s.teamText}>✓ {t('community.team_badge')}</Text></View> : null}
          </Row>
          <Muted style={{ fontSize: 13 }}>
            {ago(post.publish_at)} · {TYPE_ICON[post.type]} {t('post.type.' + post.type)}
            {post.public_lat !== null ? ` · 📍 ${post.location_visibility === 'approximate' ? '~' : ''}${post.public_lat.toFixed(2)}, ${post.public_lon!.toFixed(2)}` : ''}
          </Muted>
        </Pressable>
        <Pressable onPress={() => setMenu(!menu)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('community.more_actions')} style={{ padding: S.xs }}>
          <Text style={{ fontSize: 22, color: C.muted }}>⋯</Text>
        </Pressable>
      </Row>
      {menu ? (
        <View style={s.menu}>
          {!mine ? <Pressable onPress={report('other')} style={s.menuItem}><Txt>⚑ {t('community.report')}</Txt></Pressable> : null}
          {mine ? <Pressable onPress={need(() => backend.deletePost(post.id))} style={s.menuItem}><Txt style={{ color: C.danger }}>🗑 {t('common.delete')}</Txt></Pressable> : null}
          <Pressable onPress={need(() => backend.save(post.id, !post.saved_by_me))} style={s.menuItem}><Txt>{post.saved_by_me ? '★' : '☆'} {t(post.saved_by_me ? 'community.saved' : 'community.save')}</Txt></Pressable>
        </View>
      ) : null}
      {notice ? <Muted style={{ paddingHorizontal: S.md, color: C.ok }}>{notice}</Muted> : null}

      {/* content */}
      <Pressable onPress={() => router.push(`/post/${post.id}`)}>
        {post.body ? <Txt style={{ marginTop: S.sm, paddingHorizontal: S.md, fontSize: 17, lineHeight: 25 }}>{post.body}</Txt> : null}
        {images.length ? images.map((m, i) => (
          <Pressable key={m.path} onPress={() => setViewer(i)} accessibilityRole="imagebutton" accessibilityLabel={t('community.open_photo')}>
            <Image source={{ uri: m.url }} style={s.photo} resizeMode="cover" accessibilityLabel="photo" />
          </Pressable>
        )) : post.type === 'catch' && spImg ? (
          <View>
            <Pressable onPress={() => setViewer(0)} accessibilityRole="imagebutton" accessibilityLabel={t('community.open_photo')}>
              <Image source={spImg} style={[s.photo, { height: 200 }]} resizeMode="cover" accessibilityLabel={sp?.frName} />
            </Pressable>
            <Text style={s.credit} numberOfLines={1}>📷 {spPhoto?.author ?? '—'} · {spPhoto?.license ?? ''}</Text>
          </View>
        ) : null}
        {post.author_is_team && images.length ? <Text style={s.credit} numberOfLines={1}>🖼 {t('community.illustration')}</Text> : null}
        {post.type !== 'catch' && sp ? (
          <Row style={{ gap: S.xs, paddingHorizontal: S.md, marginTop: S.sm }}>
            <Pressable onPress={() => router.push(`/species/${sp.id}`)} style={s.tag}><Text style={s.tagText}>🐟 {baseLang(lang) === 'ar' ? sp.arName : sp.frName}</Text></Pressable>
          </Row>
        ) : null}
        {post.media.filter((m) => m.kind !== 'image').map((m) => <Muted key={m.path} style={{ paddingHorizontal: S.md }}>🎬 {t('ui.video')}</Muted>)}
        {post.type === 'catch' ? (
          <Row style={{ gap: S.xs, paddingHorizontal: S.md, marginTop: S.sm }}>
            <View style={s.tag}><Text style={s.tagText}>🐟 {sp ? (baseLang(lang) === 'ar' ? sp.arName : sp.frName) : '?'}</Text></View>
            {post.catch_size_cm ? <View style={s.tag}><Text style={s.tagText}>📏 {post.catch_size_cm} cm</Text></View> : null}
            {post.catch_weight_kg ? <View style={s.tag}><Text style={s.tagText}>⚖️ {post.catch_weight_kg} kg</Text></View> : null}
            {post.technique ? <View style={s.tag}><Text style={s.tagText}>🎣 {t('tech.' + post.technique)}</Text></View> : null}
            {post.bait ? <View style={s.tag}><Text style={s.tagText}>🪱 {post.bait}</Text></View> : null}
          </Row>
        ) : null}
        {obsCond?.sea_state ? <Muted style={{ paddingHorizontal: S.md, marginTop: S.xs }}>👁 {t('community.conditions_observed')} : {obsCond.sea_state}</Muted> : null}
        {modelCond ? <Muted style={{ paddingHorizontal: S.md, fontSize: 13 }}>🖥 {t('community.conditions_model')} : 🌊 {modelCond.waveHeight ?? '—'} m · 💨 {modelCond.windSpeed ?? '—'} km/h · 🌡 {modelCond.seaTemp ?? '—'} °C</Muted> : null}
        {post.type === 'observation' ? <Muted style={{ fontSize: 13, paddingHorizontal: S.md }}>{t('community.observation_note')}</Muted> : null}
      </Pressable>

      {viewer !== null ? (
        <ImageViewer images={images.length ? images.map((m) => ({ uri: m.url })) : spImg ? [spImg] : []} index={viewer} onClose={() => setViewer(null)}
          footer={
            <View style={{ paddingHorizontal: S.md, paddingTop: S.md, paddingBottom: Math.max(insets.bottom, S.sm) }}>
              <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
                <Avatar name={name} url={post.avatar_url} size={32} />
                <Text style={s.vName} numberOfLines={1}>{name}</Text>
                <Text style={s.vMuted}>· {ago(post.publish_at)}</Text>
              </Row>
              {post.body ? <Text style={s.vBody} numberOfLines={4}>{post.body}</Text> : null}
              {likes || post.comment_count ? (
                <Row style={{ justifyContent: 'space-between', marginTop: S.sm }}>
                  <Text style={s.vMuted}>{likes ? `🐟 ${likes}` : ''}</Text>
                  <Text style={s.vMuted}>{post.comment_count ? `${post.comment_count} 💬` : ''}</Text>
                </Row>
              ) : null}
              <View style={s.vActions}>
                <Pressable onPress={toggleLike} accessibilityRole="button" accessibilityLabel={t('community.like')} accessibilityState={{ selected: liked }} style={s.vAction}>
                  <Text style={{ fontSize: 20 }}>{liked ? '💙' : '🐟'}</Text><Text style={[s.vActionText, liked && { color: '#64B5F6' }]}>{t('community.like')}</Text>
                </Pressable>
                <Pressable onPress={openComments} accessibilityRole="button" accessibilityLabel={t('community.comment')} style={s.vAction}>
                  <Text style={{ fontSize: 20 }}>💬</Text><Text style={s.vActionText}>{t('community.comment')}</Text>
                </Pressable>
                <Pressable onPress={share} accessibilityRole="button" accessibilityLabel={t('community.share')} style={s.vAction}>
                  <Text style={{ fontSize: 20 }}>↗️</Text><Text style={s.vActionText}>{t('community.share')}</Text>
                </Pressable>
              </View>
            </View>
          } />
      ) : null}

      {/* counters */}
      {likes || post.comment_count ? (
        <Row style={{ justifyContent: 'space-between', paddingHorizontal: S.md, marginTop: S.sm }}>
          {likes ? (
            <Pressable onPress={toggleLikers} accessibilityRole="button" accessibilityLabel={t('community.likers')} hitSlop={8}>
              <Muted style={{ textDecorationLine: 'underline' }}>🐟 {likes}</Muted>
            </Pressable>
          ) : <Muted>{''}</Muted>}
          <Muted>{post.comment_count ? `${post.comment_count} 💬` : ''}</Muted>
        </Row>
      ) : null}
      {likers && likes ? (
        <View style={s.menu}>
          <Muted style={{ fontSize: 13, fontWeight: '700', paddingHorizontal: S.md, paddingTop: S.sm }}>{t('community.likers')}</Muted>
          {likers.map((u) => (
            <Pressable key={u.user_id} onPress={() => router.push(`/user/${u.user_id}`)} accessibilityRole="link" style={s.menuItem}>
              <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
                <Avatar name={u.display_name || u.username} url={u.avatar_url} size={28} />
                <Txt numberOfLines={1}>{u.display_name || u.username}</Txt>
                {u.display_name ? <Muted style={{ fontSize: 12 }}>@{u.username}</Muted> : null}
              </Row>
            </Pressable>
          ))}
        </View>
      ) : null}

      {/* big action bar */}
      <View style={s.actions}>
        <Action icon={liked ? '💙' : '🐟'} label={t('community.like')} active={liked} onPress={toggleLike} />
        <Action icon="💬" label={t('community.comment')} onPress={() => router.push(`/post/${post.id}`)} />
        <Action icon="↗️" label={t('community.share')} onPress={share} />
      </View>
    </View>
  );
}

const s = themed(() => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, marginBottom: S.md, overflow: 'hidden' },
  photo: { width: '100%', height: 300, marginTop: S.sm, backgroundColor: C.foam },
  credit: { fontSize: 11, color: C.muted, paddingHorizontal: S.md, paddingTop: 2 },
  tag: { backgroundColor: C.foam, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 },
  tagText: { fontSize: 14, fontWeight: '700', color: C.deep },
  team: { backgroundColor: C.ocean, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 8 },
  teamText: { fontSize: 12, fontWeight: '800', color: C.white },
  actions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, marginTop: S.sm },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 52 },
  actionText: { fontSize: 15, fontWeight: '700', color: C.muted },
  menu: { marginHorizontal: S.md, marginTop: S.sm, borderRadius: R.sm, borderWidth: 1, borderColor: C.border, backgroundColor: C.sand },
  menuItem: { padding: S.md, minHeight: 44, justifyContent: 'center' },
  // photo en grand : texte blanc sur fond sombre
  vName: { color: '#FFF', fontWeight: '800', fontSize: 15, flexShrink: 1 },
  vMuted: { color: '#CFD8DC', fontSize: 13 },
  vBody: { color: '#FFF', fontSize: 15, lineHeight: 22, marginTop: S.sm },
  vActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', marginTop: S.sm },
  vAction: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48 },
  vActionText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
}));
