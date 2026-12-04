import React, { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Badge, Button, Card, Chip, ChipRow, Gap, H2, LinkRow, Muted, Row, Screen, Stat, Txt, LanguagePicker } from '@/components/ui';
import { ThemeChoice } from '@/components/ThemeSwitch';
import { useApp } from '@/lib/app-context';
import type { ProfileStats } from '@/lib/backend';
import { C, S } from '@/lib/theme';

export default function ProfileTab() {
  const { t, lang, setLang, session, profile, roles, backend } = useApp();
  const [stats, setStats] = useState<ProfileStats | null>(null);
  useEffect(() => { if (session) backend.getStats(session.userId).then(setStats).catch(() => {}); }, [backend, session]);
  return (
    <Screen title={t('tab.profile')}>
      {!session ? (
        <Card>
          <Txt>{t('auth.required')}</Txt>
          <Gap />
          <Button label={t('auth.sign_in')} onPress={() => router.push('/auth')} />
        </Card>
      ) : (
        <Card>
          <H2>{profile?.display_name ?? profile?.username ?? '…'}</H2>
          <Muted>@{profile?.username} · {session.email}</Muted>
          {roles.length ? <Row style={{ gap: 6, marginTop: 4 }}>{roles.map((r) => <Badge key={r} label={t('role.' + r)} fg={C.white} bg={C.deepBg} />)}</Row> : null}
          <Gap h={S.sm} />
          <Row>
            <Stat label={t('profile.followers')} value={String(stats?.followers ?? 0)} />
            <Stat label={t('profile.following')} value={String(stats?.following ?? 0)} />
            <Stat label={t('profile.posts')} value={String(stats?.posts ?? 0)} />
          </Row>
          <Gap h={S.sm} />
          <Button small kind="ghost" label={t('profile.posts')} onPress={() => router.push(`/user/${session.userId}`)} />
        </Card>
      )}
      <Card style={{ paddingVertical: S.xs }}>
        {session ? <LinkRow icon="⚙️" label={`${t('profile.title')} & ${t('profile.privacy')}`} onPress={() => router.push('/settings')} /> : null}
        <LinkRow icon="🔔" label={t('profile.notifications')} onPress={() => router.push('/alerts')} />
        <LinkRow icon="📬" label={t('alerts.in_app')} onPress={() => router.push('/notifications')} />
        <LinkRow icon="📓" label={t('logbook.title')} onPress={() => router.push('/logbook')} />
        <LinkRow icon="✉️" label={t('community.messages')} onPress={() => router.push('/messages')} />
        {roles.length ? <LinkRow icon="🛡️" label={t('profile.admin')} onPress={() => router.push('/admin')} /> : null}
      </Card>
      <Card>
        <Txt style={{ fontWeight: '700' }}>{t('profile.language')}</Txt>
        <LanguagePicker />
      </Card>
      <Card>
        <Txt style={{ fontWeight: '700' }}>🌙 {t('theme.title')}</Txt>
        <ThemeChoice />
      </Card>
      {session ? <Button kind="ghost" label={t('profile.sign_out')} onPress={() => backend.signOut()} /> : null}
      <Gap />
      <Muted style={{ fontSize: 11, textAlign: 'center' }}>{t('app.name')} — {t('app.slogan')} · {t('profile.credits')}</Muted>
    </Screen>
  );
}
