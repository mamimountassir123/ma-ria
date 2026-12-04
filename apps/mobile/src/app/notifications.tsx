import React, { useCallback, useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Badge, Card, Empty, Muted, Row, Screen, Txt } from '@/components/ui';
import { RequireAuth } from '@/components/RequireAuth';
import { useApp } from '@/lib/app-context';
import type { AppNotification } from '@/lib/backend';
import { notificationHref, socialLabelKey } from '@/lib/notifRoute';
import { C } from '@/lib/theme';

export default function Notifs() { return <RequireAuth><Inner /></RequireAuth>; }

function Inner() {
  const { t, backend } = useApp();
  const [list, setList] = useState<AppNotification[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const load = useCallback(async () => { setRefreshing(true); setList(await backend.listNotifications().catch(() => [])); setRefreshing(false); }, [backend]);
  useEffect(() => { load(); }, [load]);
  return (
    <Screen refreshing={refreshing} onRefresh={load} title={t('alerts.in_app')}>
      {list.length === 0 ? <Empty text={t('alerts.empty')} /> : list.map((n) => (
        <Card key={n.id} onPress={() => {
          backend.markNotificationRead(n.id).then(load).catch(() => {});
          const href = notificationHref(n.data);
          if (href) router.push(href);
        }} style={!n.read_at ? { borderColor: C.ocean } : undefined}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={n.kind === 'alert_safety' ? t('alerts.kind_safety') : n.kind === 'alert_preference' ? t('alerts.kind_pref') : socialLabelKey(n.data) ? t(socialLabelKey(n.data)!) : n.kind} fg={n.kind === 'alert_safety' ? C.danger : C.ocean} bg={n.kind === 'alert_safety' ? C.dangerBg : C.foam} />
            <Muted>{new Date(n.created_at).toLocaleString()}</Muted>
          </Row>
          <Txt style={{ fontWeight: '700', marginTop: 4 }}>{n.title}</Txt>
          <Txt>{n.body}</Txt>
        </Card>
      ))}
    </Screen>
  );
}
