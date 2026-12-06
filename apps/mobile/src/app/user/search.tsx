import React, { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { cleanSearch } from '@bhar/core';
import { Empty, Field, Loading, Muted, Row, Screen, Txt } from '@/components/ui';
import { Avatar } from '@/components/PostCard';
import { useApp } from '@/lib/app-context';
import type { Profile } from '@/lib/backend';
import { C, S } from '@/lib/theme';

/** Find a member by name or @username, then open their profile. */
export default function UserSearch() {
  const { t, backend } = useApp();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Profile[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    const clean = cleanSearch(q);
    if (clean.length < 2) { setRows(null); setErr(null); return; }
    const my = ++seq.current;
    setLoading(true);
    // small pause while typing, and only the latest answer is shown
    const timer = setTimeout(() => {
      backend.searchProfiles(clean)
        .then((r) => { if (my === seq.current) { setRows(r); setErr(null); } })
        .catch((e) => { if (my === seq.current) setErr((e as Error).message); })
        .finally(() => { if (my === seq.current) setLoading(false); });
    }, 300);
    return () => clearTimeout(timer);
  }, [q, backend]);

  return (
    <Screen noRefresh>
      <Field
        label={t('usersearch.title')}
        value={q}
        onChangeText={setQ}
        placeholder={t('usersearch.placeholder')}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        returnKeyType="search"
      />
      {cleanSearch(q).length < 2 ? <Muted>{t('usersearch.hint')}</Muted> : null}
      {err ? <Muted style={{ color: C.danger }}>{err}</Muted> : null}
      {loading && !rows ? <Loading /> : null}
      {rows && rows.length === 0 && !loading ? <Empty text={t('usersearch.none')} /> : null}
      {rows?.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => router.push(`/user/${p.id}`)}
          accessibilityRole="button"
          accessibilityLabel={`${p.display_name ?? p.username} @${p.username}`}
          style={({ pressed }) => [{ paddingVertical: S.sm, borderBottomWidth: 1, borderBottomColor: C.border }, pressed && { backgroundColor: C.foam }]}>
          <Row style={{ gap: S.sm, flexWrap: 'nowrap' }}>
            <Avatar name={p.display_name ?? p.username} url={p.avatar_url} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '800' }} numberOfLines={1}>{p.display_name ?? p.username}{p.is_private ? ' 🔒' : ''}</Txt>
              <Muted>@{p.username}{p.city ? ` · ${p.city}` : ''}</Muted>
            </View>
          </Row>
        </Pressable>
      ))}
    </Screen>
  );
}
