import type { ActivityLevel, RiskLevel } from '@bhar/core';

/** BHAR visual identity — deep blue, turquoise, white, readable alert colours. */
export const C = {
  deep: '#06325A', // bleu profond
  ocean: '#0B5C9E',
  turquoise: '#13B5B1',
  foam: '#E8F7F7',
  sand: '#F6F3EC',
  bg: '#F4F8FB',
  card: '#FFFFFF',
  text: '#0D1B2A',
  muted: '#5B6B7B',
  border: '#DCE6EE',
  white: '#FFFFFF',
  danger: '#C62828',
  dangerBg: '#FDECEA',
  warn: '#B26A00',
  warnBg: '#FFF4E0',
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
};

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
const WAVE_STEPS: [number, string, string][] = [
  [0, '#FFFFFF', '#0D1B2A'], [0.5, '#E3F1FB', '#0D1B2A'], [1, '#BADCF5', '#0D1B2A'], [1.5, '#88C3EE', '#0D1B2A'],
  [2, '#5AA3E2', '#FFFFFF'], [3, '#3A78CC', '#FFFFFF'], [4, '#6B4FC6', '#FFFFFF'], [5, '#A8399F', '#FFFFFF'],
];
const scale = (steps: [number, string, string][]) => (v: number | null) => {
  if (v === null) return { bg: C.unknownBg, fg: C.unknown };
  let s = steps[0];
  for (const x of steps) if (v >= x[0]) s = x;
  return { bg: s[1], fg: s[2] };
};
export const windScale = scale(WIND_STEPS);
export const waveScale = scale(WAVE_STEPS);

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
