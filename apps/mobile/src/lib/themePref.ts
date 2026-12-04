import Storage from 'expo-sqlite/kv-store';

/**
 * Choix du thème, lu de façon SYNCHRONE au démarrage (avant le calcul des styles de chaque écran).
 * Android / iOS : stockage clé-valeur d'expo-sqlite (lecture synchrone). Web : voir themePref.web.ts.
 */
export type ThemePref = 'auto' | 'light' | 'dark';
const KEY = 'bhar:theme';

export function readThemePref(): ThemePref {
  try {
    const v = Storage.getItemSync(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch { return 'auto'; }
}

export function writeThemePref(v: ThemePref): void {
  try { Storage.setItemSync(KEY, v); } catch { /* stockage indisponible : thème automatique */ }
}
