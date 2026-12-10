import React, { useCallback, useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { checkSpam } from '@bhar/core';
import { Button, Card, Empty, Field, Loading, Muted, Row, Screen, Txt } from '@/components/ui';
import { PostCard } from '@/components/PostCard';
import { useApp } from '@/lib/app-context';
import type { Comment, Post } from '@/lib/backend';
import { C } from '@/lib/theme';

export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, backend, session } = useApp();
  const [post, setPost] = useState<Post | null | undefined>(undefined);
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    setPost(await backend.getPost(id));
    setComments(await backend.listComments(id).catch(() => []));
  }, [backend, id]);
  useEffect(() => { load(); }, [load]);
  if (post === undefined) return <Screen><Loading /></Screen>;
  if (!post) return <Screen><Empty text={t('community.empty')} /></Screen>;
  const send = async () => {
    setErr(null);
    if (checkSpam(body).block) { setErr(t('ui.spam')); return; }
    try { await backend.addComment(id, body.trim()); setBody(''); setComments(await backend.listComments(id).catch(() => comments)); } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Screen>
      <PostCard post={post} onChange={load} />
      <Txt style={{ fontWeight: '800' }}>{t('community.comments')} ({comments.length})</Txt>
      {comments.map((c) => (
        <Card key={c.id}>
          <Row style={{ justifyContent: 'space-between' }}><Txt style={{ fontWeight: '700' }}>@{c.username}</Txt><Muted>{new Date(c.created_at).toLocaleString()}</Muted></Row>
          <Txt>{c.body}</Txt>
          {session && session.userId !== c.author_id ? <Button small kind="ghost" label={`⚑ ${t('community.report')}`} onPress={() => backend.report('comment', c.id, 'other').then(() => setErr(t('community.reported')))} /> : null}
        </Card>
      ))}
      {session ? (
        <>
          <Field label={t('community.comment')} value={body} onChangeText={setBody} multiline maxLength={2000} />
          {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
          <Button label={t('common.send')} onPress={send} disabled={!body.trim()} />
        </>
      ) : <Muted>{t('auth.required')}</Muted>}
    </Screen>
  );
}
