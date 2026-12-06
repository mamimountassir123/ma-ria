import React from 'react';
import { Pressable, Text } from 'react-native';
import { Chip, ChipRow } from '@/components/ui';
import { useApp } from '@/lib/app-context';
import { IS_DARK, S, setThemePref, THEME_PREF } from '@/lib/theme';
import { writeThemePref, type ThemePref } from '@/lib/themePref';

/**
 * Changement de mode clair / sombre SUR PLACE (choix du propriétaire, 06/12/2026) : l'app ne se
 * recharge plus. Le choix est enregistré, la palette change et l'interface est redessinée sur la
 * même page (voir setThemePref dans lib/theme.ts et App dans app/_layout.tsx).
 */
function apply(v: ThemePref) {
  writeThemePref(v); // enregistré pour les prochains démarrages
  setThemePref(v);
}

/** Bouton 🌙 / ☀️ de l'en-tête : bascule clair ↔ sombre. */
export function ThemeToggle() {
  const { t } = useApp();
  return (
    <Pressable onPress={() => apply(IS_DARK ? 'light' : 'dark')} accessibilityRole="button"
      accessibilityLabel={t(IS_DARK ? 'theme.to_light' : 'theme.to_dark')} style={{ padding: S.sm }}>
      <Text style={{ fontSize: 26 }}>{IS_DARK ? '☀️' : '🌙'}</Text>
    </Pressable>
  );
}

/** Choix complet (profil) : automatique (réglage du téléphone), clair, sombre. */
export function ThemeChoice() {
  const { t } = useApp();
  return (
    <ChipRow>
      {(['auto', 'light', 'dark'] as const).map((v) => (
        <Chip key={v} label={t('theme.' + v)} active={THEME_PREF === v} onPress={() => apply(v)} />
      ))}
    </ChipRow>
  );
}
