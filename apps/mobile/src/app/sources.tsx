import React from 'react';
import { Linking, Pressable } from 'react-native';
import { Card, Muted, Screen, Txt } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { getPendingSources } from '@/lib/sources';
import { C, S } from '@/lib/theme';

/** Page des sources de l'écran précédent (ouverte par le petit lien « 📚 Sources »). */
export default function Sources() {
  const { t } = useApp();
  const items = getPendingSources();
  return (
    <Screen>
      {items.length ? (
        <Card>
          {items.map((x, k) => (
            <Pressable key={k} disabled={!x.url} onPress={() => { if (x.url) Linking.openURL(x.url).catch(() => {}); }}
              accessibilityRole={x.url ? 'link' : undefined}
              style={{ paddingVertical: S.sm, borderTopWidth: k ? 1 : 0, borderTopColor: C.border }}>
              <Txt style={{ fontWeight: '700', color: x.url ? C.ocean : C.text }}>{x.url ? '↗ ' : '• '}{x.title}</Txt>
              {x.detail ? <Muted style={{ fontSize: 12 }}>{x.detail}</Muted> : null}
            </Pressable>
          ))}
        </Card>
      ) : <Muted>{t('sources.empty')}</Muted>}
    </Screen>
  );
}
