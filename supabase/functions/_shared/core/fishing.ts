import type { ActivityAssessment, ActivityLevel, Factor, HourlyPoint, Technique } from './types.ts';
import { assessSafety, riskRank } from './safety.ts';
import { getSolunarPeriods, getSunTimes, getMoonIllumination, localDayStart } from './astro.ts';

/**
 * BHAR fishing activity index — an INDICATIVE combination of environmental factors.
 * It never guarantees fish presence. Safety is evaluated separately and ALWAYS prevails:
 * a "favorable" activity can never turn a high-risk sea into a recommendation.
 */

export interface SpeciesContext {
  id: string;
  /** Preferred water temperature range, only if documented by a source. */
  tempRange?: { min: number; max: number } | null;
  /** Verified presence for current month/region: true/false, or null when unknown. */
  seasonalPresence?: boolean | null;
}

export interface FishingContext {
  lat: number;
  lon: number;
  utcOffsetSeconds: number;
  species?: SpeciesContext | null;
}

type FactorFn = (hours: HourlyPoint[], i: number, ctx: FishingContext) => Factor | null;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Tidal movement: normalised rate of sea level change vs the day's max rate. */
const tideMovement: FactorFn = (hours, i) => {
  const h = hours[i];
  const p = hours[i - 1];
  const n = hours[i + 1];
  if (!h || h.seaLevel === null || ((!p || p.seaLevel === null) && (!n || n.seaLevel === null))) return null;
  const rate = Math.abs(
    (n?.seaLevel ?? h.seaLevel) - (p?.seaLevel ?? h.seaLevel),
  ) / ((n && p) ? 2 : 1);
  let maxRate = 0;
  for (let k = Math.max(1, i - 12); k < Math.min(hours.length, i + 12); k++) {
    const a = hours[k - 1].seaLevel;
    const c = hours[k].seaLevel;
    if (a !== null && c !== null) maxRate = Math.max(maxRate, Math.abs(c - a));
  }
  if (maxRate < 0.02) return { key: 'tide', impact: 0, messageKey: 'fish.tide.weak' };
  const r = rate / maxRate;
  if (r > 0.6) return { key: 'tide', impact: 1, messageKey: 'fish.tide.moving', params: { trend: (n?.seaLevel ?? 0) > (p?.seaLevel ?? 0) ? 'rising' : 'falling' } };
  if (r < 0.25) return { key: 'tide', impact: -1, messageKey: 'fish.tide.slack' };
  return { key: 'tide', impact: 0, messageKey: 'fish.tide.medium' };
};

const waveFor = (technique: Technique): FactorFn => (hours, i) => {
  const w = hours[i]?.waveHeight;
  if (w === null || w === undefined) return null;
  const v = { value: w };
  switch (technique) {
    case 'spearfishing':
      return w < 0.5 ? { key: 'waves', impact: 2, messageKey: 'fish.wave.calm_spear', params: v }
        : w < 0.8 ? { key: 'waves', impact: 0, messageKey: 'fish.wave.medium', params: v }
        : { key: 'waves', impact: -2, messageKey: 'fish.wave.rough_spear', params: v };
    case 'surfcasting':
      return w < 0.3 ? { key: 'waves', impact: -1, messageKey: 'fish.wave.flat', params: v }
        : w <= 1.5 ? { key: 'waves', impact: 1, messageKey: 'fish.wave.surf_good', params: v }
        : { key: 'waves', impact: -1, messageKey: 'fish.wave.too_rough', params: v };
    case 'rock_fishing':
      return w < 0.3 ? { key: 'waves', impact: 0, messageKey: 'fish.wave.flat', params: v }
        : w <= 1.0 ? { key: 'waves', impact: 1, messageKey: 'fish.wave.foam', params: v }
        : { key: 'waves', impact: -1, messageKey: 'fish.wave.too_rough', params: v };
    case 'boat':
      return w <= 0.8 ? { key: 'waves', impact: 1, messageKey: 'fish.wave.boat_ok', params: v }
        : w <= 1.3 ? { key: 'waves', impact: 0, messageKey: 'fish.wave.medium', params: v }
        : { key: 'waves', impact: -2, messageKey: 'fish.wave.too_rough', params: v };
    default:
      return w <= 1.2 ? { key: 'waves', impact: 1, messageKey: 'fish.wave.ok', params: v }
        : { key: 'waves', impact: -1, messageKey: 'fish.wave.too_rough', params: v };
  }
};

const wind: FactorFn = (hours, i) => {
  const v = hours[i]?.windSpeed;
  if (v === null || v === undefined) return null;
  if (v < 8) return { key: 'wind', impact: 0, messageKey: 'fish.wind.calm', params: { value: Math.round(v) } };
  if (v <= 20) return { key: 'wind', impact: 1, messageKey: 'fish.wind.light', params: { value: Math.round(v) } };
  if (v <= 30) return { key: 'wind', impact: -1, messageKey: 'fish.wind.fresh', params: { value: Math.round(v) } };
  return { key: 'wind', impact: -2, messageKey: 'fish.wind.strong', params: { value: Math.round(v) } };
};

const pressureTrend: FactorFn = (hours, i) => {
  const now = hours[i]?.pressure;
  const before = hours[i - 3]?.pressure;
  if (now === null || now === undefined || before === null || before === undefined) return null;
  const d = now - before;
  if (d <= -1 && d > -4) return { key: 'pressure', impact: 1, messageKey: 'fish.pressure.falling_slow', params: { delta: Math.round(d * 10) / 10 } };
  if (d <= -4) return { key: 'pressure', impact: -1, messageKey: 'fish.pressure.falling_fast', params: { delta: Math.round(d * 10) / 10 } };
  if (d >= 3) return { key: 'pressure', impact: -1, messageKey: 'fish.pressure.rising_fast', params: { delta: Math.round(d * 10) / 10 } };
  return { key: 'pressure', impact: 0, messageKey: 'fish.pressure.stable', params: { delta: Math.round(d * 10) / 10 } };
};

const light: FactorFn = (hours, i, ctx) => {
  const h = hours[i];
  if (!h) return null;
  const dayStart = localDayStart(h.ts, ctx.utcOffsetSeconds);
  const sun = getSunTimes(dayStart + 12 * 3600000, ctx.lat, ctx.lon);
  const H = 3600000;
  const near = (t: number | null) => t !== null && Math.abs(h.ts - t) <= 1.5 * H;
  if (near(sun.sunrise) || near(sun.sunset)) return { key: 'light', impact: 2, messageKey: 'fish.light.twilight' };
  if (sun.sunrise !== null && sun.sunset !== null && (h.ts < sun.sunrise || h.ts > sun.sunset)) {
    return { key: 'light', impact: 0, messageKey: 'fish.light.night' };
  }
  if (sun.solarNoon && Math.abs(h.ts - sun.solarNoon) < 2 * H) return { key: 'light', impact: -1, messageKey: 'fish.light.midday' };
  return { key: 'light', impact: 0, messageKey: 'fish.light.day' };
};

const solunar: FactorFn = (hours, i, ctx) => {
  const h = hours[i];
  if (!h) return null;
  const periods = getSolunarPeriods(localDayStart(h.ts, ctx.utcOffsetSeconds), ctx.lat, ctx.lon);
  const p = periods.find((x) => h.ts >= x.start && h.ts <= x.end);
  if (!p) return { key: 'solunar', impact: 0, messageKey: 'fish.solunar.none' };
  return p.type === 'major'
    ? { key: 'solunar', impact: 1, messageKey: 'fish.solunar.major' }
    : { key: 'solunar', impact: 0.5, messageKey: 'fish.solunar.minor' };
};

const moon: FactorFn = (hours, i) => {
  const h = hours[i];
  if (!h) return null;
  const m = getMoonIllumination(h.ts);
  if (m.phaseName === 'new' || m.phaseName === 'full') return { key: 'moon', impact: 1, messageKey: `fish.moon.${m.phaseName}` };
  return { key: 'moon', impact: 0, messageKey: 'fish.moon.other', params: { pct: Math.round(m.fraction * 100) } };
};

const seaTemp: FactorFn = (hours, i, ctx) => {
  const t = hours[i]?.seaTemp;
  const range = ctx.species?.tempRange;
  if (t === null || t === undefined || !range) return null;
  if (t >= range.min && t <= range.max) return { key: 'sea_temp', impact: 1, messageKey: 'fish.temp.in_range', params: { value: t } };
  return { key: 'sea_temp', impact: -1, messageKey: 'fish.temp.out_range', params: { value: t } };
};

const season: FactorFn = (_h, _i, ctx) => {
  const p = ctx.species?.seasonalPresence;
  if (p === null || p === undefined) return null;
  return p ? { key: 'season', impact: 1, messageKey: 'fish.season.present' } : { key: 'season', impact: -2, messageKey: 'fish.season.absent' };
};

const current: FactorFn = (hours, i) => {
  const c = hours[i]?.currentVelocity;
  if (c === null || c === undefined) return null;
  if (c < 0.3) return { key: 'current', impact: 0, messageKey: 'fish.current.weak', params: { value: c } };
  if (c <= 1.5) return { key: 'current', impact: 1, messageKey: 'fish.current.moderate', params: { value: c } };
  return { key: 'current', impact: -1, messageKey: 'fish.current.strong', params: { value: c } };
};

/** Per-technique criteria and weights. */
export const TECHNIQUE_CRITERIA: Record<Technique, { fn: FactorFn; weight: number }[]> = {
  rock_fishing: [
    { fn: waveFor('rock_fishing'), weight: 3 }, { fn: tideMovement, weight: 2 }, { fn: light, weight: 2 },
    { fn: wind, weight: 1.5 }, { fn: pressureTrend, weight: 1 }, { fn: seaTemp, weight: 1.5 },
    { fn: season, weight: 3 }, { fn: solunar, weight: 0.5 }, { fn: moon, weight: 0.5 },
  ],
  shore: [
    { fn: waveFor('shore'), weight: 2 }, { fn: tideMovement, weight: 2 }, { fn: light, weight: 2 },
    { fn: wind, weight: 1.5 }, { fn: pressureTrend, weight: 1 }, { fn: seaTemp, weight: 1.5 },
    { fn: season, weight: 3 }, { fn: solunar, weight: 0.5 }, { fn: moon, weight: 0.5 },
  ],
  surfcasting: [
    { fn: waveFor('surfcasting'), weight: 3 }, { fn: tideMovement, weight: 2.5 }, { fn: light, weight: 2 },
    { fn: wind, weight: 1.5 }, { fn: pressureTrend, weight: 1 }, { fn: seaTemp, weight: 1.5 },
    { fn: season, weight: 3 }, { fn: solunar, weight: 0.5 }, { fn: moon, weight: 0.5 },
  ],
  boat: [
    { fn: waveFor('boat'), weight: 3 }, { fn: wind, weight: 2.5 }, { fn: current, weight: 1.5 },
    { fn: light, weight: 1.5 }, { fn: tideMovement, weight: 1 }, { fn: pressureTrend, weight: 1 },
    { fn: seaTemp, weight: 1.5 }, { fn: season, weight: 3 }, { fn: solunar, weight: 0.5 },
  ],
  spearfishing: [
    { fn: waveFor('spearfishing'), weight: 3.5 }, { fn: wind, weight: 2 }, { fn: current, weight: 2 },
    { fn: tideMovement, weight: 1 }, { fn: light, weight: 1 }, { fn: seaTemp, weight: 1 },
    { fn: season, weight: 2 },
  ],
  general: [
    { fn: waveFor('general'), weight: 2 }, { fn: wind, weight: 2 }, { fn: tideMovement, weight: 1.5 },
    { fn: light, weight: 2 }, { fn: pressureTrend, weight: 1 }, { fn: seaTemp, weight: 1 },
    { fn: season, weight: 3 }, { fn: solunar, weight: 0.5 }, { fn: moon, weight: 0.5 },
  ],
};

/** Factors that must be present for any score to be produced. */
const ESSENTIAL = new Set(['waves', 'wind']);

export function levelFromScore(score: number | null): ActivityLevel {
  if (score === null) return 'insufficient_data';
  if (score >= 65) return 'favorable';
  if (score >= 45) return 'moderate';
  return 'low';
}

export function assessActivity(
  hours: HourlyPoint[],
  index: number,
  technique: Technique,
  ctx: FishingContext,
): ActivityAssessment {
  const safety = assessSafety(hours, index, technique);
  const factors: Factor[] = [];
  let wSum = 0;
  let wTotal = 0;
  let acc = 0;
  for (const c of TECHNIQUE_CRITERIA[technique]) {
    wTotal += c.weight;
    const f = c.fn(hours, index, ctx);
    if (!f) continue;
    factors.push(f);
    wSum += c.weight;
    acc += c.weight * clamp(f.impact, -2, 2);
  }
  const keys = new Set(factors.map((f) => f.key));
  const hasEssential = [...ESSENTIAL].every((k) => keys.has(k));
  let score: number | null = null;
  if (hasEssential && wSum / wTotal >= 0.5) {
    score = Math.round(clamp(50 + (acc / (wSum * 2)) * 50, 0, 100));
  }
  const level = levelFromScore(score);
  const r = riskRank(safety.level);
  let recommendation: ActivityAssessment['recommendation'];
  if (r >= 2) recommendation = 'not_recommended'; // safety always prevails
  else if (r === -1) recommendation = 'unknown';
  else if (r === 1) recommendation = 'caution';
  else recommendation = level === 'insufficient_data' ? 'unknown' : 'go_possible';
  return { technique, level, score, factors, safety, recommendation };
}

export interface Window {
  start: number;
  end: number;
  startTime: string;
  endTime: string;
  avgScore: number;
  hours: number;
}

/**
 * Next windows where activity is favorable AND safety is low (never high-risk).
 * `minHours` consecutive hours required.
 */
export function findWindows(
  hours: HourlyPoint[],
  technique: Technique,
  ctx: FishingContext,
  from: number = Date.now(),
  minHours = 2,
  maxWindows = 3,
): Window[] {
  const out: Window[] = [];
  let run: { i: number; score: number }[] = [];
  const flush = () => {
    if (run.length >= minHours) {
      const s = hours[run[0].i];
      const e = hours[run[run.length - 1].i];
      out.push({
        start: s.ts,
        end: e.ts + 3600000,
        startTime: s.time,
        endTime: e.time,
        avgScore: Math.round(run.reduce((a, x) => a + x.score, 0) / run.length),
        hours: run.length,
      });
    }
    run = [];
  };
  for (let i = 0; i < hours.length && out.length < maxWindows; i++) {
    if (hours[i].ts + 3600000 <= from) continue;
    const a = assessActivity(hours, i, technique, ctx);
    if (a.level === 'favorable' && a.safety.level === 'low') run.push({ i, score: a.score! });
    else flush();
  }
  flush();
  return out.slice(0, maxWindows);
}
