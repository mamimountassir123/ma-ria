import React, { useCallback, useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Badge, Button, Card, Empty, Gap, H2, Loading, Muted, Row, Screen, Stat, Txt } from '@/components/ui';
import { PostCard } from '@/components/PostCard';
import { useApp } from '@/lib/app-context';
import type { Post, Profile, ProfileStats } from '@/lib/backend';
import { C, S } from '@/lib/theme';

export default function UserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, backend, session } = useApp();
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [follow, setFollow] = useState<'none' | 'pending' | 'accepted'>('none');
  const [posts, setPosts] = useState<Post[]>([]);
  const [catchStats, setCatchStats] = useState<{ total: number } | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const load = useCallback(async () => {
    setP(await backend.getProfile(id));
    setStats(await backend.getStats(id));
    setFollow(await backend.followState(id));
    setPosts(await backend.listPosts({ author_id: id }).catch(() => []));
    setCatchStats(await backend.publicCatchStats(id).catch(() => null));
  }, [backend, id]);
  useEffect(() => { load(); }, [load]);
  if (p === undefined) return <Screen><Loading /></Screen>;
  if (!p) return <Screen><Empty text="—" /></Screen>;
  const me = session?.userId === p.id;
  const act = (fn: () => Promise<unknown>, ok?: string) => async () => {
    if (!session) return router.push('/auth');
    try { await fn(); if (ok) setMsg(ok); load(); } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <Screen>
      <Card>
        <H2>{p.display_name ?? p.username}</H2>
        <Muted>@{p.username}{p.city ? ` · ${p.city}` : ''}{p.is_private ? ' · 🔒' : ''}</Muted>
        {p.bio ? <Txt style={{ marginTop: S.sm }}>{p.bio}</Txt> : null}
        <Row style={{ gap: 6, marginTop: S.sm }}>{p.techniques.map((x) => <Badge key={x} label={t('tech.' + x)} fg={C.ocean} bg={C.foam} />)}</Row>
        {p.experience_level ? <Muted>{t('profile.level')} : {t('exp.' + p.experience_level)}</Muted> : null}
        <Gap h={S.sm} />
        <Row>
          <Stat label={t('profile.followers')} value={String(stats?.followers ?? 0)} />
          <Stat label={t('profile.following')} value={String(stats?.following ?? 0)} />
          <Stat label={t('profile.posts')} value={String(stats?.posts ?? 0)} />
          {catchStats ? <Stat label={t('profile.catches')} value={String(catchStats.total)} /> : null}
        </Row>
        {!me ? (
          <Row style={{ gap: S.sm, marginTop: S.sm }}>
            {follow === 'none' ? <Button small label={t('community.follow')} onPress={act(() => backend.follow(p.id))} /> : <Button small kind="ghost" label={follow === 'pending' ? '⏳' : t('community.unfollow')} onPress={act(() => backend.unfollow(p.id))} />}
            <Button small kind="secondary" label={`✉ ${t('community.messages')}`} onPress={act(async () => { const c = await backend.startConversation(p.id); router.push(`/messages/${c}`); })} />
            <Button small kind="ghost" label={`⚑ ${t('community.report')}`} onPress={act(() => backend.report('user', p.id, 'fake_account'), t('community.reported'))} />
            <Button small kind="ghost" label={`⛔ ${t('community.block')}`} onPress={act(() => backend.block(p.id), t('community.blocked'))} />
          </Row>
        ) : null}
        {msg ? <Muted>{msg}</Muted> : null}
      </Card>
      {posts.length === 0 ? <Empty text={t('community.empty')} /> : posts.map((x) => <PostCard key={x.id} post={x} onChange={load} />)}
    </Screen>
  );
}
