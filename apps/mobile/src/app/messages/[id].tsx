import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { checkSpam } from '@bhar/core';
import { Button, Field, Muted, Screen, Txt } from '@/components/ui';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { Message } from '@/lib/backend';
import { C, S } from '@/lib/theme';

export default function Thread() { return <RequireAuth><Inner /></RequireAuth>; }
function Inner() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, backend, session } = useApp();
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [body, setBody] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => backend.listMessages(id).then(setMsgs).catch(() => {}), [backend, id]);
  useEffect(() => { load(); const iv = setInterval(load, 8000); return () => clearInterval(iv); }, [load]);
  const send = async () => {
    if (checkSpam(body).block) { setErr(t('ui.spam')); return; }
    try { await backend.sendMessage(id, body.trim()); setBody(''); load(); } catch (e) { setErr((e as Error).message); }
  };
  return (
    <Screen noRefresh>
      {msgs.map((m) => {
        const mine = m.sender_id === session?.userId;
        return (
          <View key={m.id} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: mine ? C.ocean : C.card, borderRadius: 12, padding: S.md, marginBottom: S.sm, borderWidth: mine ? 0 : 1, borderColor: C.border }}>
            <Txt style={{ color: mine ? C.white : C.text }}>{m.body}</Txt>
            <Muted style={{ fontSize: 10, color: mine ? '#cfe3f5' : C.muted }}>{new Date(m.created_at).toLocaleTimeString()}</Muted>
            {!mine ? <Txt style={{ fontSize: 11, color: C.muted }} >{''}</Txt> : null}
          </View>
        );
      })}
      <Field label={t('community.messages')} value={body} onChangeText={setBody} multiline maxLength={2000} />
      {err ? <Txt style={{ color: C.danger }}>{err}</Txt> : null}
      <Button label={t('common.send')} onPress={send} disabled={!body.trim()} />
      <Button small kind="ghost" label={`⚑ ${t('community.report')}`} onPress={() => msgs.filter((m) => m.sender_id !== session?.userId).slice(-1).forEach((m) => backend.report('message', m.id, 'harassment').then(() => setErr(t('community.reported'))))} />
    </Screen>
  );
}
