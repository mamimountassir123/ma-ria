import type { HourlyPoint, RiskLevel, SafetyAssessment, TideEvent } from './types.ts';
import { assessSafety, riskRank } from './safety.ts';
import { getSunTimes, localDayStart } from './astro.ts';
import { detectTideEvents } from './tides.ts';

/**
 * Diving / freediving view. Underwater visibility is ONLY shown when a reliable source
 * provides it (HourlyPoint.visibility). It is never inferred from weather.
 */
export interface DivingAssessment {
  safety: SafetyAssessment;
  visibility: { value: number | null; source: 'provided' | 'unavailable' };
  waveHeight: number | null;
  swellPeriod: number | null;
  current: number | null;
  seaTemp: number | null;
  /** Suggested wetsuit thickness guidance — general comfort guide, not a safety rule. */
  wetsuitHintMm: number | null;
}

export function assessDiving(hours: HourlyPoint[], i: number): DivingAssessment {
  const h = hours[i];
  const temp = h?.seaTemp ?? null;
  return {
    safety: assessSafety(hours, i, 'diving'),
    visibility: h?.visibility != null ? { value: h.visibility, source: 'provided' } : { value: null, source: 'unavailable' },
    waveHeight: h?.waveHeight ?? null,
    swellPeriod: h?.swellPeriod ?? null,
    current: h?.currentVelocity ?? null,
    seaTemp: temp,
    wetsuitHintMm: temp === null ? null : temp >= 24 ? 3 : temp >= 20 ? 5 : temp >= 16 ? 7 : 9,
  };
}


export interface DiveWindow { start: string; end: string; hours: number }
export interface DiveDay {
  date: string; // YYYY-MM-DD local
  /** Daylight runs of hours whose diving risk is LOW (safety engine, 'diving' thresholds). */
  windows: DiveWindow[];
  /** Highest diving risk during daylight ('unknown' when no data). */
  worst: RiskLevel;
  seaTempMin: number | null;
  seaTempMax: number | null;
  /** High / low water of the day: the tide turns (often less current) — computed, not official. */
  tideTurns: TideEvent[];
}

/**
 * Week planner for divers. Only combines existing computed data: the diving safety level per
 * hour, daylight (sunrise → sunset) and the modelled tide turns. Nothing is estimated beyond that
 * (no visibility, no "quality" score). Hours without data never count as safe.
 */
export function diveDays(hours: HourlyPoint[], utcOffsetSeconds: number, lat: number, lon: number, fromTs: number = Date.now(), maxDays = 7): DiveDay[] {
  const turns = detectTideEvents(hours, utcOffsetSeconds);
  const dates = Array.from(new Set(hours.map((h) => h.time.slice(0, 10)))).slice(0, maxDays);
  return dates.map((date) => {
    const idx = hours.map((h, k) => ({ h, k })).filter(({ h }) => h.time.startsWith(date));
    const dayStart = localDayStart(idx[0]?.h.ts ?? 0, utcOffsetSeconds);
    const sun = getSunTimes(dayStart + 12 * 3600000, lat, lon);
    const daylight = idx.filter(({ h }) => h.ts >= fromTs - 3600000 && sun.sunrise !== null && sun.sunset !== null && h.ts >= sun.sunrise && h.ts + 3600000 <= sun.sunset);
    const windows: DiveWindow[] = [];
    let worst: RiskLevel = 'unknown';
    let run: { start: string; last: string; n: number } | null = null;
    for (const { h, k } of daylight) {
      const level = assessSafety(hours, k, 'diving').level;
      if (riskRank(level) > riskRank(worst)) worst = level;
      if (level === 'low') {
        if (run) { run.last = h.time; run.n += 1; } else run = { start: h.time, last: h.time, n: 1 };
      } else if (run) {
        windows.push(closeRun(run)); run = null;
      }
    }
    if (run) windows.push(closeRun(run));
    const temps = idx.map(({ h }) => h.seaTemp).filter((v): v is number => v !== null);
    return {
      date, windows, worst,
      seaTempMin: temps.length ? Math.min(...temps) : null,
      seaTempMax: temps.length ? Math.max(...temps) : null,
      tideTurns: turns.filter((e) => e.time.startsWith(date)),
    };
  });
}

function closeRun(r: { start: string; last: string; n: number }): DiveWindow {
  const [d, hm] = r.last.split('T');
  const endH = Number(hm.slice(0, 2)) + 1;
  return { start: r.start, end: `${d}T${String(endH).padStart(2, '0')}:00`, hours: r.n };
}
