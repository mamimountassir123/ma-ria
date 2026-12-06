import { Appearance } from 'react-native';
import type { ActivityLevel, RiskLevel } from '@bhar/core';
import { readThemePref, type ThemePref } from './themePref';

/**
 * BHAR visual identity — deep blue, turquoise, white, readable alert colours — in a light and a
 * dark palette. The palette is chosen ONCE at start-up (styles are computed when each screen
 * module loads): saved choice (auto / light / dark), else the phone / browser setting.
 * Changing the choice applies after a reload (Web) or the next app start (Android / iOS).
 */
const LIGHT_PALETTE = {
  deep: '#06325A', // bleu profond (titres)
  deepBg: '#06325A', // fond bleu profond (texte blanc dessus)
  ocean: '#0B5C9E',
  oceanBg: '#E3EEF9',
  turquoise: '#13B5B1',
  foam: '#E8F7F7',
  sand: '#F6F3EC',
  bg: '#F4F8FB',
  card: '#FFFFFF',
  text: '#0D1B2A',
  muted: '#5B6B7B',
  border: '#DCE6EE',
  lineSoft: '#E4EDF4',
  lineStrong: '#C9DAE8',
  white: '#FFFFFF',
  danger: '#C62828',
  dangerBg: '#FDECEA',
  warn: '#B26A00',
  warnBg: '#FFF4E0',
  warmBg: '#FFF3DD',
  ok: '#1B7F4B',
  okBg: '#E6F5EC',
  unknown: '#6B7280',
  unknownBg: '#EEF0F3',
  demo: '#7A3E9D',
  // 4-step risk scale: low → moderate → high → very high
  riskModerate: '#8A6A00',
  riskModerateBg: '#FFF4C2',
  riskHigh: '#C2410C',
  riskHighBg: '#FFE4CF',
  // forecast table, tide card, feeding
  nowBg: '#E6F1FD',
  zebra: '#F8FBFD',
  selBg: '#FFF4D6',
  emptyDot: '#C5D2DD',
  airTemp: '#B4530B',
  feedMajor: '#BFEBD2',
  feedMinor: '#E3F6EA',
  feedBorder: '#9ED9B6',
  tideHigh: '#E7F2FD',
  tideLow: '#EEF4F8',
  curveBg: '#F7FAFD',
};
type Palette = typeof LIGHT_PALETTE;

const DARK_PALETTE: Palette = {
  deep: '#CFE6FA',
  deepBg: '#0E3358',
  ocean: '#4AA3EE',
  oceanBg: '#13283D',
  turquoise: '#2CCFCA',
  foam: '#123238',
  sand: '#211E19',
  bg: '#0A1117',
  card: '#131D27',
  text: '#E6EEF5',
  muted: '#98A9BA',
  border: '#26384A',
  lineSoft: '#1F2E3C',
  lineStrong: '#34485C',
  white: '#FFFFFF',
  danger: '#FF6B6B',
  dangerBg: '#3A1618',
  warn: '#F0A640',
  warnBg: '#36280F',
  warmBg: '#33270F',
  ok: '#4CC38A',
  okBg: '#10301F',
  unknown: '#A3ADB8',
  unknownBg: '#222C36',
  demo: '#C79AE6',
  riskModerate: '#E8C547',
  riskModerateBg: '#383010',
  riskHigh: '#FF8A4C',
  riskHighBg: '#3D2313',
  nowBg: '#16304A',
  zebra: '#101921',
  selBg: '#3A3014',
  emptyDot: '#3E5163',
  airTemp: '#F59E5B',
  feedMajor: '#14432B',
  feedMinor: '#10301F',
  feedBorder: '#2B6B47',
  tideHigh: '#16304A',
  tideLow: '#18232E',
  curveBg: '#0F1922',
};

const isDarkFor = (p: ThemePref) => p === 'dark' || (p === 'auto' && Appearance.getColorScheme() === 'dark');

// Liaisons « vivantes » : changées sur place par setThemePref (pas de rechargement de l'app).
export let THEME_PREF: ThemePref = readThemePref();
export let IS_DARK = isDarkFor(THEME_PREF);
/** Palette courante. Le MÊME objet est mis à jour au changement de mode : `C.x` lu au rendu suit le mode. */
export const C: Palette = { ...(IS_DARK ? DARK_PALETTE : LIGHT_PALETTE) };

let version = 0;
const listeners = new Set<() => void>();

/**
 * Change de mode sur place (choix du propriétaire, 06/12/2026) : l'app reste sur la même page,
 * seules les couleurs changent. Les styles faits avec `themed()` sont recalculés, puis la racine
 * redessine l'interface (voir app/_layout.tsx).
 */
export function setThemePref(p: ThemePref) {
  THEME_PREF = p;
  IS_DARK = isDarkFor(p);
  Object.assign(C, IS_DARK ? DARK_PALETTE : LIGHT_PALETTE);
  version++;
  listeners.forEach((fn) => fn());
}

/** Prévenu à chaque changement de mode (la racine s'en sert pour tout redessiner). */
export function onThemeChange(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/**
 * Valeur calculée à partir des couleurs (feuille de styles, table de couleurs…), recalculée
 * automatiquement après un changement de mode. S'utilise comme la valeur elle-même :
 * `const s = themed(() => StyleSheet.create({ … }))` puis `s.card`.
 */
export function themed<T extends object>(make: () => T): T {
  let cache = make();
  let at = version;
  const cur = () => { if (at !== version) { cache = make(); at = version; } return cache; };
  return new Proxy({} as T, {
    get: (_, k) => (cur() as Record<PropertyKey, unknown>)[k],
    has: (_, k) => k in cur(),
    ownKeys: () => Reflect.ownKeys(cur()),
    getOwnPropertyDescriptor: (_, k) => {
      const d = Reflect.getOwnPropertyDescriptor(cur(), k);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}

export const riskColor = (r: RiskLevel) =>
  r === 'low' ? { fg: C.ok, bg: C.okBg } :
  r === 'moderate' ? { fg: C.riskModerate, bg: C.riskModerateBg } :
  r === 'high' ? { fg: C.riskHigh, bg: C.riskHighBg } :
  r === 'very_high' ? { fg: C.danger, bg: C.dangerBg } :
  { fg: C.unknown, bg: C.unknownBg };

export const activityColor = (a: ActivityLevel) =>
  a === 'favorable' ? { fg: C.ok, bg: C.okBg } :
  a === 'moderate' ? { fg: C.ocean, bg: C.foam } :
  a === 'low' ? { fg: C.muted, bg: C.unknownBg } :
  { fg: C.unknown, bg: C.unknownBg };

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const R = { sm: 8, md: 14, lg: 20 };
export const MAX_W = 820;

/**
 * Reading aids for the forecast table (colour gradient, like classic wind/wave tables).
 * They are NOT safety thresholds — the risk row and the safety light come from safety.ts.
 */
const WIND_STEPS: [number, string, string][] = [
  [0, '#FFFFFF', '#0D1B2A'], [8, '#E2F5F4', '#0D1B2A'], [15, '#B8EBCB', '#0D1B2A'], [22, '#83D98F', '#0D1B2A'],
  [30, '#F3E36A', '#0D1B2A'], [38, '#F6B04A', '#0D1B2A'], [46, '#EB6B3B', '#FFFFFF'], [56, '#D33C5D', '#FFFFFF'], [70, '#9E2A8C', '#FFFFFF'],
];
// Vagues : dégradé de bleu, plus foncé quand la mer grossit.
const WAVE_STEPS: [number, string, string][] = [
  [0, '#FFFFFF', '#0D1B2A'], [0.5, '#E3F1FB', '#0D1B2A'], [1, '#BADCF5', '#0D1B2A'], [1.5, '#88C3EE', '#0D1B2A'],
  [2, '#5AA3E2', '#FFFFFF'], [3, '#3A78CC', '#FFFFFF'], [4, '#1F5FAE', '#FFFFFF'], [5, '#0B3D7A', '#FFFFFF'],
];
// Période : dégradé de rouge, plus foncé quand la houle est longue (plus d'énergie, plus dangereuse au bord).
const PERIOD_STEPS: [number, string, string][] = [
  [0, '#FFFFFF', '#0D1B2A'], [6, '#FDE8E8', '#0D1B2A'], [8, '#F9C4C4', '#0D1B2A'], [10, '#F28B8B', '#0D1B2A'],
  [12, '#E04848', '#FFFFFF'], [14, '#C0202E', '#FFFFFF'], [16, '#8E0F1E', '#FFFFFF'],
];
const scale = (steps: [number, string, string][]) => (v: number | null) => {
  if (v === null) return { bg: C.unknownBg, fg: C.unknown };
  let s = steps[0];
  for (const x of steps) if (v >= x[0]) s = x;
  return { bg: s[1], fg: s[2] };
};
export const windScale = scale(WIND_STEPS);
export const waveScale = scale(WAVE_STEPS);
export const periodScale = scale(PERIOD_STEPS);

/** WMO weather code → picture. */
export function weatherIcon(code: number | null): string {
  if (code === null) return '—';
  if (code === 0) return '☀️';
  if (code <= 2) return '🌤️';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 57) return '🌦️';
  if (code >= 61 && code <= 67) return '🌧️';
  if (code >= 71 && code <= 77) return '🌨️';
  if (code >= 80 && code <= 82) return '🌧️';
  if (code >= 95) return '⛈️';
  return '☁️';
}
