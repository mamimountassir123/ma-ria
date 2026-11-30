import React from 'react';
import { router } from 'expo-router';
import { useApp } from '@/lib/app-context';
import { Button, Card, Gap, Screen, Txt } from './ui';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, t } = useApp();
  if (session) return <>{children}</>;
  return (
    <Screen>
      <Card>
        <Txt>{t('auth.required')}</Txt>
        <Gap />
        <Button label={t('auth.sign_in')} onPress={() => router.push('/auth')} />
      </Card>
    </Screen>
  );
}
