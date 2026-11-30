import React, { useCallback, useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, Empty, Gap, H2, Loading, Muted, Row, Screen } from '@/components/ui';
import { PostCard } from '@/components/PostCard';
import { useApp } from '@/lib/app-context';
import type { Group, Post } from '@/lib/backend';
import { S } from '@/lib/theme';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, backend, session } = useApp();
  const [g, setG] = useState<Group | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    setG(await backend.getGroup(id));
    setPosts(await backend.listPosts({ group_id: id }).catch(() => []));
  }, [backend, id]);
  useEffect(() => { load(); }, [load]);
  if (g === undefined) return <Screen><Loading /></Screen>;
  if (!g) return <Screen><Empty text="—" /></Screen>;
  const act = (fn: () => Promise<void>) => async () => { if (!session) return router.push('/auth'); try { await fn(); load(); } catch (e) { setErr((e as Error).message); } };
  return (
    <Screen>
      <Card>
        <H2>{g.name}</H2>
        <Muted>{g.description ?? ''}</Muted>
        <Muted>{g.member_count ?? 0} 👥 · {t('group.kind.' + g.kind)}{g.is_private ? ' · 🔒' : ''}{g.my_status === 'pending' ? ` · ${t('ui.pending')}` : ''}</Muted>
        <Gap h={S.sm} />
        <Row style={{ gap: S.sm }}>
          {!g.my_role ? <Button small label={t('community.join')} onPress={act(() => backend.joinGroup(g.id))} /> : null}
          {g.my_role && g.my_role !== 'owner' ? <Button small kind="ghost" label={t('community.leave')} onPress={act(() => backend.leaveGroup(g.id))} /> : null}
          {g.my_role && g.my_status !== 'pending' ? <Button small kind="secondary" label={t('community.new_post')} onPress={() => router.push(`/post/new?group=${g.id}`)} /> : null}
          {session ? <Button small kind="ghost" label={`⚑ ${t('community.report')}`} onPress={act(() => backend.report('group', g.id, 'other'))} /> : null}
        </Row>
        {err ? <Muted>{err}</Muted> : null}
      </Card>
      {posts.length === 0 ? <Empty text={t('community.empty')} /> : posts.map((p) => <PostCard key={p.id} post={p} onChange={load} />)}
    </Screen>
  );
}
