import { getAstroDay, type SolunarPeriod } from './astro.ts';

/**
 * "When do fish feed?" — daily feeding windows from the solunar method (moon transits = major,
 * moonrise / moonset = minor), plus sunrise / sunset. This is a TRADITIONAL, indicative method:
 * it is always displayed with that warning and never as a guarantee of fish activity.
 */
export interface FeedingDay {
  date: string; // YYYY-MM-DD (local)
  dayStart: number;
  periods: SolunarPeriod[]; // sorted by start, only those overlapping the local day
  sunrise: number | null;
  sunset: number | null;
}

/** Feeding windows for a local calendar day ("YYYY-MM-DD") at a place and fixed UTC offset. */
export function feedingForDay(date: string, lat: number, lon: number, utcOffsetSeconds: number): FeedingDay {
  const [y, m, d] = date.split('-').map(Number);
  const noonUtc = Date.UTC(y, m - 1, d, 12) - utcOffsetSeconds * 1000;
  const a = getAstroDay(noonUtc, lat, lon, utcOffsetSeconds);
  const end = a.dayStart + 86400000;
  return {
    date,
    dayStart: a.dayStart,
    periods: a.solunar.filter((p) => p.end > a.dayStart && p.start < end),
    sunrise: a.sun.sunrise,
    sunset: a.sun.sunset,
  };
}

/** Strongest feeding period overlapping [ts, ts + spanMs): 'major' beats 'minor'; null if none. */
export function feedingAt(ts: number, periods: SolunarPeriod[], spanMs = 3600000): 'major' | 'minor' | null {
  let best: 'major' | 'minor' | null = null;
  for (const p of periods) {
    if (p.end <= ts || p.start >= ts + spanMs) continue;
    if (p.type === 'major') return 'major';
    best = 'minor';
  }
  return best;
}

/**
 * Pour la carte « Meilleur moment » : la période en cours (si on y est), la prochaine, et celles qui
 * restent dans la journée (non terminées), dans l'ordre. Aucune note inventée : seulement les périodes calculées.
 */
export function feedingNow(periods: SolunarPeriod[], now: number): { current: SolunarPeriod | null; next: SolunarPeriod | null; upcoming: SolunarPeriod[] } {
  const sorted = [...periods].sort((a, b) => a.start - b.start);
  const upcoming = sorted.filter((p) => p.end > now);
  const current = upcoming.filter((p) => p.start <= now).sort((a, b) => (a.type === b.type ? 0 : a.type === 'major' ? -1 : 1))[0] ?? null;
  const next = upcoming.find((p) => p.start > now) ?? null;
  return { current, next, upcoming };
}
