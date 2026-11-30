import type { Activity, Factor, HourlyPoint, RiskLevel, SafetyAssessment } from './types.ts';

/**
 * BHAR safety engine — INDEPENDENT from the fishing activity index.
 * Thresholds are conservative defaults for recreational users and are configurable
 * (admin global settings). They are COMPUTED indications, never official warnings
 * (official warnings: Direction Générale de la Météorologie / autorités portuaires).
 */

export interface Band {
  moderate: number;
  high: number;
  veryHigh: number;
}

export interface SafetyThresholds {
  waveHeight: Band; // m
  swellPower: Band; // kW/m (≈ 0.49·H²·T)
  wind: Band; // km/h
  gusts: Band; // km/h
  current: Band; // km/h
  longSwellPeriod: number; // s — period from which swell is considered "long & powerful"
  deteriorationWave: number; // m increase within `deteriorationHours`
  deteriorationWind: number; // km/h increase
  deteriorationHours: number;
}

const b = (moderate: number, high: number, veryHigh: number): Band => ({ moderate, high, veryHigh });

const COMMON = {
  gusts: b(40, 55, 70),
  longSwellPeriod: 12,
  deteriorationWave: 0.5,
  deteriorationWind: 15,
  deteriorationHours: 3,
};

export const DEFAULT_THRESHOLDS: Record<Activity, SafetyThresholds> = {
  rock_fishing: { ...COMMON, waveHeight: b(1.0, 1.5, 2.5), swellPower: b(5, 10, 20), wind: b(25, 38, 50), current: b(2, 3.5, 5) },
  shore: { ...COMMON, waveHeight: b(1.5, 2.0, 3.0), swellPower: b(8, 16, 30), wind: b(28, 40, 55), current: b(2, 3.5, 5) },
  surfcasting: { ...COMMON, waveHeight: b(1.8, 2.5, 3.5), swellPower: b(10, 20, 40), wind: b(30, 42, 55), current: b(2, 3.5, 5) },
  boat: { ...COMMON, waveHeight: b(1.0, 1.8, 2.5), swellPower: b(6, 12, 25), wind: b(20, 30, 40), gusts: b(35, 45, 60), current: b(2.5, 4, 6) },
  spearfishing: { ...COMMON, waveHeight: b(0.6, 1.0, 1.5), swellPower: b(3, 6, 12), wind: b(20, 30, 40), current: b(1.0, 1.8, 2.8) },
  diving: { ...COMMON, waveHeight: b(0.8, 1.2, 2.0), swellPower: b(4, 8, 15), wind: b(20, 30, 40), current: b(1.0, 1.8, 2.8) },
  general: { ...COMMON, waveHeight: b(1.5, 2.5, 3.5), swellPower: b(10, 20, 40), wind: b(28, 40, 55), current: b(2, 3.5, 5) },
};

export const RISK_ORDER: RiskLevel[] = ['low', 'moderate', 'high', 'very_high'];
const levelIndex = (v: number | null, band: Band) =>
  v === null ? -1 : v >= band.veryHigh ? 3 : v >= band.high ? 2 : v >= band.moderate ? 1 : 0;

export const swellPower = (h: number | null, t: number | null) =>
  h === null || t === null ? null : Math.round(0.49 * h * h * t * 10) / 10;

export const THUNDER_CODES = new Set([95, 96, 99]);

export function assessSafety(
  hours: HourlyPoint[],
  index: number,
  activity: Activity,
  thresholds: SafetyThresholds = DEFAULT_THRESHOLDS[activity],
): SafetyAssessment {
  const h = hours[index];
  const factors: Factor[] = [];
  if (!h) return { level: 'unknown', factors: [{ key: 'no_data', impact: 0, messageKey: 'safety.no_data' }], computed: true };

  const push = (key: string, impact: number, messageKey: string, params?: Factor['params']) => {
    factors.push({ key, impact, messageKey, params });
  };

  const wl = levelIndex(h.waveHeight, thresholds.waveHeight);
  if (wl >= 0) push('wave_height', wl, `safety.wave.${wl}`, { value: h.waveHeight! });
  else push('wave_height_missing', 0, 'safety.missing.wave');

  const sh = h.swellHeight ?? h.waveHeight;
  const sp = h.swellPeriod ?? h.wavePeriod;
  const power = swellPower(sh, sp);
  let pl = levelIndex(power, thresholds.swellPower);
  if (sp !== null && sp >= thresholds.longSwellPeriod && sh !== null && sh >= thresholds.waveHeight.moderate * 0.8) {
    // Long-period swell: energetic sets, sudden surges on rocks & shore break.
    pl = Math.max(pl, activity === 'rock_fishing' ? 2 : 1);
    push('long_swell', pl, 'safety.long_swell', { period: Math.round(sp), height: sh });
  } else if (pl >= 1) push('swell_power', pl, 'safety.swell_power', { value: power! });

  const windL = levelIndex(h.windSpeed, thresholds.wind);
  if (windL >= 1) push('wind', windL, `safety.wind.${windL}`, { value: Math.round(h.windSpeed!) });
  else if (windL === -1) push('wind_missing', 0, 'safety.missing.wind');

  const gustL = levelIndex(h.windGusts, thresholds.gusts);
  if (gustL >= 1) push('gusts', gustL, `safety.gusts.${gustL}`, { value: Math.round(h.windGusts!) });

  const curL = levelIndex(h.currentVelocity, thresholds.current);
  if (curL >= 1) push('current', curL, `safety.current.${curL}`, { value: Math.round(h.currentVelocity! * 10) / 10 });

  if (h.weatherCode !== null && THUNDER_CODES.has(h.weatherCode)) {
    push('thunderstorm', activity === 'boat' || activity === 'diving' || activity === 'spearfishing' ? 3 : 2, 'safety.thunderstorm');
  }

  // Rapid deterioration in the next N hours
  const end = Math.min(hours.length - 1, index + thresholds.deteriorationHours);
  for (let j = index + 1; j <= end; j++) {
    const n = hours[j];
    const dw = n.waveHeight !== null && h.waveHeight !== null ? n.waveHeight - h.waveHeight : 0;
    const dv = n.windSpeed !== null && h.windSpeed !== null ? n.windSpeed - h.windSpeed : 0;
    if (dw >= thresholds.deteriorationWave || dv >= thresholds.deteriorationWind) {
      push('deterioration', 1, 'safety.deterioration', { hours: j - index });
      break;
    }
  }

  const impacts = factors.map((f) => f.impact);
  let level = Math.max(0, ...impacts);
  const nModerate = impacts.filter((x) => x >= 1).length;
  const nHigh = impacts.filter((x) => x >= 2).length;
  if (nHigh >= 2) level = Math.max(level, 3);
  else if (nModerate >= 2 && level < 2) level = 2;
  if (nModerate >= 2) push('combination', level, 'safety.combination', { count: nModerate });

  const essentialMissing = h.waveHeight === null && h.windSpeed === null;
  if (essentialMissing && level < 2) return { level: 'unknown', factors, computed: true };
  if (h.waveHeight === null && level === 0) return { level: 'unknown', factors, computed: true };

  return { level: RISK_ORDER[level], factors, computed: true };
}

export const riskRank = (r: RiskLevel) => (r === 'unknown' ? -1 : RISK_ORDER.indexOf(r));
