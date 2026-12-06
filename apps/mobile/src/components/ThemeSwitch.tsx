import React, { useState } from 'react';
import { Alert, Platform, Pressable, Text } from 'react-native';
import { reloadAppAsync } from 'expo';
import { Chip, ChipRow, Muted } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { IS_DARK, S, THEME_PREF } from '@/lib/theme';
import { writeThemePref, type ThemePref } from '@/lib/themePref';

/**
 * Le thème est lu au démarrage (les styles sont calculés à ce moment-là). Pour l'appliquer tout de
 * suite, sans quitter l'app : Web → la page est rechargée ; Android / iOS → l'app se recharge
 * elle-même (`reloadAppAsync`, même code, marche en Expo Go comme en version publiée).
 * Si le rechargement échoue, le thème s'appliquera au prochain démarrage (message).
 */
function apply(v: ThemePref, msg: string) {
  writeThemePref(v); // écriture synchrone : le choix est enregistré avant le rechargement
  if (Platform.OS === 'web') { try { globalThis.location?.reload(); } catch { /* ignore */ } return; }
  reloadAppAsync('theme').catch(() => Alert.alert('🌙', msg));
}

/** Bouton 🌙 / ☀️ de l'en-tête : bascule clair ↔ sombre. */
export function ThemeToggle() {
  const { t } = useApp();
  return (
    <Pressable onPress={() => apply(IS_DARK ? 'light' : 'dark', t('theme.restart'))} accessibilityRole="button"
      accessibilityLabel={t(IS_DARK ? 'theme.to_light' : 'theme.to_dark')} style={{ padding: S.sm }}>
      <Text style={{ fontSize: 26 }}>{IS_DARK ? '☀️' : '🌙'}</Text>
    </Pressable>
  );
}

/** Choix complet (profil) : automatique (réglage du téléphone), clair, sombre. */
export function ThemeChoice() {
  const { t } = useApp();
  const [pending, setPending] = useState<ThemePref | null>(null);
  const cur = pending ?? THEME_PREF;
  return (
    <>
      <ChipRow>
        {(['auto', 'light', 'dark'] as const).map((v) => (
          <Chip key={v} label={t('theme.' + v)} active={cur === v} onPress={() => { setPending(v); apply(v, t('theme.restart')); }} />
        ))}
      </ChipRow>
      {pending && pending !== THEME_PREF && Platform.OS !== 'web' ? <Muted style={{ fontSize: 12 }}>{t('theme.restart')}</Muted> : null}
    </>
  );
}
