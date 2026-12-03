import type { Activity, Factor, HourlyPoint, MarineForecast, RiskLevel } from './types.ts';
import { assessSafety, RISK_ORDER, riskRank, swellPower } from './safety.ts';
import { clarityIndex, DEFAULT_CLARITY_CONFIG, type ClarityConfidence, type ClarityLevel, type ClaritySpot } from './clarity.ts';
import { confidenceForLead } from './alerts.ts';
import { findWindows, type FishingContext, type Window } from './fishing.ts';
import type { Technique } from './types.ts';

/**
 * Lmaria — 7-day marine indicators, one calculation per forecast time slot.
 *
 * Every value is either a forecast from the source (Open-Meteo, hourly) or a clearly identified
 * calculation from those forecasts. Nothing is interpolated or invented:
 *  - wave energy flux  P ≈ 0.49·H²·T (kW/m)            — same formula as safety.ts
 *  - deep-water wavelength  L₀ = g·T² / 2π (m)          — linear wave theory, deep-water approximation
 *  - steepness  H / L₀                                    — shown as a ratio, no threshold attached
 *  - water clarity / bottom stirring                      — existing clarity.ts estimate (never metres)
 *  - surface current                                      — model value (Open-Meteo / SMOC), as is
 *  - subsurface current                                   — NO source → always unavailable
 *  - difficulty per activity                              — the safety engine level (safety.ts), never a score
 * Missing waves OR wind for a slot → "insufficient data" (never shown as low difficulty).
 * Confidence decreases with the forecast horizon (≤ 24 h high, ≤ 72 h medium, beyond low).
 */

export type WeekActivity = 'swimming' | 'diving' | 'rock_fishing' | 'boat';
export const WEEK_ACTIVITIES: WeekActivity[] = ['rock_fishing', 'boat', 'diving', 'swimming'];
/** Swimming uses the diving thresholds (the most cautious), like the Loisirs screen. */
export const WEEK_SAFETY_ACTIVITY: Record<WeekActivity, Activity> = {
  swimming: 'diving', diving: 'diving', rock_fishing: 'rock_fishing', boat: 'boat',
};

const G = 9.81;
const HOUR = 3600000;

export interface SlotIndicators {
  index: number;
  ts: number;
  time: string;
  /** Hours between now and this slot (negative = past). */
  leadHours: number;
  confidence: 'high' | 'medium' | 'low';
  waveHeight: number | null;
  wavePeriod: number | null;
  /** kW per metre of wave crest (calculated). */
  waveEnergy: number | null;
  /** Deep-water wavelength in metres (calculated). */
  wavelength: number | null;
  /** H / L₀ (calculated, dimensionless). */
  steepness: number | null;
  clarity: { level: ClarityLevel; confidence: ClarityConfidence };
  /** Bottom stirring = the quantity behind the clarity estimate, read the other way round. */
  resuspension: 'low' | 'medium' | 'high' | 'unavailable';
  currentSpeed: number | null;
  currentDirection: number | null;
  /** No free source publishes subsurface currents: always null. */
  subsurfaceCurrent: null;
  windSpeed: number | null;
  windDirection: number | null;
  windGusts: number | null;
  difficulty: Record<WeekActivity, RiskLevel>;
  /** Strongest safety factor per activity (i18n key + params), when the level is ≥ moderate. */
  reasons: Partial<Record<WeekActivity, Factor>>;
  surf: { swellHeight: number | null; swellPeriod: number | null; swellDirection: number | null; windSpeed: number | null; windDirection: number | null };
  /** Waves or wind missing: no difficulty can be trusted for this slot. */
  insufficient: boolean;
  /** Variables missing for this slot among the ones used here. */
  missing: (keyof HourlyPoint)[];
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

export const deepWaterWavelength = (T: number | null): number | null =>
  T === null || !(T > 0) ? null : round((G * T * T) / (2 * Math.PI), 0);

export const waveSteepness = (H: number | null, T: number | null): number | null => {
  const L = deepWaterWavelength(T);
  return H === null || L === null || L === 0 ? null : round(H / L, 4);
};

const RESUSPENSION: Record<ClarityLevel, SlotIndicators['resuspension']> = {
  good: 'low', moderate: 'medium', turbid: 'high', unavailable: 'unavailable',
};

const TRACKED: (keyof HourlyPoint)[] = ['waveHeight', 'wavePeriod', 'windSpeed', 'windGusts', 'currentVelocity', 'currentDirection', 'swellHeight', 'swellPeriod'];

/**
 * Difficulty of an activity at one slot. Same engine as the rest of the app (safety.ts), made
 * stricter on missing data: waves OR wind unknown → 'unknown', unless the known factors already
 * give a high level (a danger stays visible even with incomplete data).
 */
export function slotDifficulty(hours: HourlyPoint[], i: number, activity: WeekActivity): { level: RiskLevel; reason: Factor | null } {
  const a = assessSafety(hours, i, WEEK_SAFETY_ACTIVITY[activity]);
  const h = hours[i];
  let level = a.level;
  if ((h.waveHeight === null || h.windSpeed === null) && riskRank(level) < 2) level = 'unknown';
  const top = a.factors.filter((f) => f.impact >= 1).sort((x, y) => y.impact - x.impact)[0] ?? null;
  return { level, reason: top };
}

export function slotIndicators(
  f: MarineForecast, i: number, now: number = Date.now(), spot: ClaritySpot = {},
): SlotIndicators {
  const hours = f.hours;
  const h = hours[i];
  const lead = (h.ts - now) / HOUR;
  const clar = clarityIndex(hours, spot, DEFAULT_CLARITY_CONFIG, h.ts, { now });
  const difficulty = {} as Record<WeekActivity, RiskLevel>;
  const reasons: SlotIndicators['reasons'] = {};
  for (const act of WEEK_ACTIVITIES) {
    const d = slotDifficulty(hours, i, act);
    difficulty[act] = d.level;
    if (d.reason && riskRank(d.level) >= 1) reasons[act] = d.reason;
  }
  return {
    index: i,
    ts: h.ts,
    time: h.time,
    leadHours: Math.round(lead),
    confidence: confidenceForLead(Math.max(0, lead)),
    waveHeight: h.waveHeight,
    wavePeriod: h.wavePeriod,
    waveEnergy: swellPower(h.waveHeight, h.wavePeriod),
    wavelength: deepWaterWavelength(h.wavePeriod),
    steepness: waveSteepness(h.waveHeight, h.wavePeriod),
    clarity: { level: clar.level, confidence: clar.confidence },
    resuspension: RESUSPENSION[clar.level],
    currentSpeed: h.currentVelocity,
    currentDirection: h.currentDirection,
    subsurfaceCurrent: null,
    windSpeed: h.windSpeed,
    windDirection: h.windDirection,
    windGusts: h.windGusts,
    difficulty,
    reasons,
    surf: { swellHeight: h.swellHeight, swellPeriod: h.swellPeriod, swellDirection: h.swellDirection, windSpeed: h.windSpeed, windDirection: h.windDirection },
    insufficient: h.waveHeight === null || h.windSpeed === null,
    missing: TRACKED.filter((k) => h[k] === null || h[k] === undefined),
  };
}

/**
 * Slots for the current day and the 6 following days (7 local days), at the source resolution
 * (hourly with Open-Meteo). Past hours of today are kept so the day reads as a whole.
 */
export function weekSlots(f: MarineForecast, now: number = Date.now(), spot: ClaritySpot = {}, days = 7): SlotIndicators[] {
  const cur = f.hours.reduce<HourlyPoint | null>((b, p) => (p.ts <= now && (!b || p.ts > b.ts) ? p : b), null) ?? f.hours[0];
  if (!cur) return [];
  const dates = Array.from(new Set(f.hours.map((p) => p.time.slice(0, 10)))).filter((d) => d >= cur.time.slice(0, 10)).slice(0, days);
  const keep = new Set(dates);
  const out: SlotIndicators[] = [];
  f.hours.forEach((p, i) => { if (keep.has(p.time.slice(0, 10))) out.push(slotIndicators(f, i, now, spot)); });
  return out;
}

export interface Period { startTs: number; endTs: number; startTime: string; endTime: string; level: RiskLevel; hours: number }

const maxOf = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? Math.max(...v) : null;
};
const minOf = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? Math.min(...v) : null;
};

/** Contiguous runs of slots (consecutive in time) matching `test`. */
function runs(slots: SlotIndicators[], test: (s: SlotIndicators) => boolean, level: (s: SlotIndicators) => RiskLevel): Period[] {
  const out: Period[] = [];
  let run: SlotIndicators[] = [];
  const flush = () => {
    if (run.length) {
      const a = run[0], b = run[run.length - 1];
      out.push({ startTs: a.ts, endTs: b.ts + HOUR, startTime: a.time, endTime: b.time, level: level(a), hours: run.length });
    }
    run = [];
  };
  for (const s of slots) {
    const prev = run[run.length - 1];
    if (test(s) && (!prev || s.ts - prev.ts <= HOUR)) run.push(s);
    else { flush(); if (test(s)) run.push(s); }
  }
  flush();
  return out;
}

export interface ActivityDay {
  /** Lowest and highest known level of the day (null when no slot has enough data). */
  best: RiskLevel | null;
  worst: RiskLevel | null;
  unknownSlots: number;
}

export interface DaySummary {
  date: string;
  slots: number;
  /** Slots with waves AND wind available. */
  dataSlots: number;
  confidence: 'high' | 'medium' | 'low';
  leadHours: number;
  waveMax: number | null;
  waveMin: number | null;
  periodMax: number | null;
  windMax: number | null;
  gustMax: number | null;
  currentMax: number | null;
  energyMax: number | null;
  /** General conditions = the general safety level range of the day. */
  general: ActivityDay;
  activities: Record<WeekActivity, ActivityDay>;
  clarity: ClarityLevel;
  clarityConfidence: ClarityConfidence;
  surf: { swellMax: number | null; periodAtMax: number | null; directionAtMax: number | null };
  /** Fishing windows of the day (favourable AND low risk, from fishing.ts). */
  fishingWindows: Window[];
  /** Strongest safety factors of the day (impact ≥ 2), one per key. */
  warnings: Factor[];
}

function activityDay(levels: RiskLevel[]): ActivityDay {
  const known = levels.filter((l) => l !== 'unknown');
  const ranks = known.map(riskRank);
  return {
    best: ranks.length ? RISK_ORDER[Math.min(...ranks)] : null,
    worst: ranks.length ? RISK_ORDER[Math.max(...ranks)] : null,
    unknownSlots: levels.length - known.length,
  };
}

export function daySummaries(
  f: MarineForecast, technique: Technique, ctx: FishingContext, now: number = Date.now(), spot: ClaritySpot = {},
  slots: SlotIndicators[] = weekSlots(f, now, spot),
): DaySummary[] {
  const byDate = new Map<string, SlotIndicators[]>();
  for (const s of slots) {
    const d = s.time.slice(0, 10);
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d)!.push(s);
  }
  const allWindows = findWindows(f.hours, technique, ctx, now, 2, 40);
  return [...byDate.entries()].map(([date, ss]) => {
    const upcoming = ss.filter((s) => s.ts + HOUR > now);
    const scope = upcoming.length ? upcoming : ss;
    const ref = scope.find((s) => s.time.slice(11, 13) === '12') ?? scope[Math.floor(scope.length / 2)];
    const generalLevels = scope.map((s) => {
      const a = assessSafety(f.hours, s.index, 'general').level;
      return s.insufficient && riskRank(a) < 2 ? 'unknown' : a;
    });
    const activities = {} as Record<WeekActivity, ActivityDay>;
    for (const act of WEEK_ACTIVITIES) activities[act] = activityDay(scope.map((s) => s.difficulty[act]));
    const warn = new Map<string, Factor>();
    for (const s of scope) {
      for (const act of WEEK_ACTIVITIES) {
        for (const fac of assessSafety(f.hours, s.index, WEEK_SAFETY_ACTIVITY[act]).factors) {
          if (fac.impact < 2) continue;
          const prev = warn.get(fac.key);
          if (!prev || fac.impact > prev.impact) warn.set(fac.key, fac);
        }
      }
    }
    const swellMax = maxOf(scope.map((s) => s.surf.swellHeight));
    const atMax = scope.find((s) => s.surf.swellHeight !== null && s.surf.swellHeight === swellMax);
    const noon = ss.find((s) => s.time.slice(11, 13) === '12') ?? ref;
    return {
      date,
      slots: scope.length,
      dataSlots: scope.filter((s) => !s.insufficient).length,
      confidence: ref.confidence,
      leadHours: ref.leadHours,
      waveMax: maxOf(scope.map((s) => s.waveHeight)),
      waveMin: minOf(scope.map((s) => s.waveHeight)),
      periodMax: maxOf(scope.map((s) => s.wavePeriod)),
      windMax: maxOf(scope.map((s) => s.windSpeed)),
      gustMax: maxOf(scope.map((s) => s.windGusts)),
      currentMax: maxOf(scope.map((s) => s.currentSpeed)),
      energyMax: maxOf(scope.map((s) => s.waveEnergy)),
      general: activityDay(generalLevels),
      activities,
      clarity: noon.clarity.level,
      clarityConfidence: noon.clarity.confidence,
      surf: { swellMax, periodAtMax: atMax?.surf.swellPeriod ?? null, directionAtMax: atMax?.surf.swellDirection ?? null },
      fishingWindows: allWindows.filter((w) => w.startTime.startsWith(date)),
      warnings: [...warn.values()].sort((a, b) => b.impact - a.impact),
    };
  });
}

export interface WeekComparison {
  /** Per activity: periods at the lowest known level of the week, and at the highest. Never called "safe". */
  activities: Record<WeekActivity, { least: Period[]; most: Period[] }>;
  /** Day-to-day maxima, to show how wind / waves / currents change. */
  trend: { date: string; waveMax: number | null; windMax: number | null; currentMax: number | null }[];
  /** Periods where waves or wind are missing. */
  insufficient: Period[];
}

export function weekComparison(slots: SlotIndicators[], days: DaySummary[], now: number = Date.now(), maxPeriods = 3): WeekComparison {
  const future = slots.filter((s) => s.ts + HOUR > now);
  const activities = {} as WeekComparison['activities'];
  for (const act of WEEK_ACTIVITIES) {
    const known = future.filter((s) => s.difficulty[act] !== 'unknown');
    if (!known.length) { activities[act] = { least: [], most: [] }; continue; }
    const ranks = known.map((s) => riskRank(s.difficulty[act]));
    const lo = Math.min(...ranks), hi = Math.max(...ranks);
    const lvl = (s: SlotIndicators) => s.difficulty[act];
    const least = runs(future, (s) => riskRank(s.difficulty[act]) === lo, lvl).sort((a, b) => b.hours - a.hours || a.startTs - b.startTs).slice(0, maxPeriods);
    const most = hi > lo ? runs(future, (s) => riskRank(s.difficulty[act]) === hi, lvl).sort((a, b) => b.hours - a.hours || a.startTs - b.startTs).slice(0, maxPeriods) : [];
    activities[act] = { least: least.sort((a, b) => a.startTs - b.startTs), most: most.sort((a, b) => a.startTs - b.startTs) };
  }
  return {
    activities,
    trend: days.map((d) => ({ date: d.date, waveMax: d.waveMax, windMax: d.windMax, currentMax: d.currentMax })),
    insufficient: runs(future, (s) => s.insufficient, () => 'unknown'),
  };
}
