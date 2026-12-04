/** Web : choix du thème dans localStorage (lecture synchrone). Voir themePref.ts. */
export type ThemePref = 'auto' | 'light' | 'dark';
const KEY = 'bhar:theme';

export function readThemePref(): ThemePref {
  try {
    const v = globalThis.localStorage?.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch { return 'auto'; }
}

export function writeThemePref(v: ThemePref): void {
  try { globalThis.localStorage?.setItem(KEY, v); } catch { /* navigation privée : thème automatique */ }
}
