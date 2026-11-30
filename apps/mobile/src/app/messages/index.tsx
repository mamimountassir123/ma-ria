import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Card, Empty, Muted, Screen, Txt } from '@/components/ui';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { Conversation } from '@/lib/backend';

export default function Messages() { return <RequireAuth><Inner /></RequireAuth>; }
function Inner() {
  const { t, backend } = useApp();
  const [list, setList] = useState<Conversation[]>([]);
  useEffect(() => { backend.listConversations().then(setList).catch(() => {}); }, [backend]);
  return (
    <Screen>
      <Muted>{t('messages.note')}</Muted>
      {list.length === 0 ? <Empty text={t('alerts.empty')} /> : list.map((c) => (
        <Card key={c.id} onPress={() => router.push(`/messages/${c.id}`)}>
          <Txt style={{ fontWeight: '700' }}>@{c.other.username}</Txt>
          <Muted>{c.last_message ?? ''}</Muted>
        </Card>
      ))}
    </Screen>
  );
}
