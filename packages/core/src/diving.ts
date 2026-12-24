import type { HourlyPoint, RiskLevel, SafetyAssessment, TideEvent } from './types.ts';
import type { ClarityLevel } from './clarity.ts';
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

/**
 * Statut visuel du mode plongée & apnée (décision du propriétaire, 24/12/2026).
 *
 * - VERT seulement si les DEUX conditions sont vraies : vagues < 0,7 m ET période < 8 s
 *   (hauteur = la plus forte de la mer totale et de la houle, période = la plus longue de la mer
 *   totale et de la houle : on garde toujours le cas le plus défavorable), ET si le moteur de
 *   sécurité ('diving' : vent, rafales, courant, orage, aggravation prévue, puissance de la houle)
 *   donne un risque faible, ET si l'eau n'est pas estimée trouble.
 * - ROUGE quand le moteur de sécurité donne un risque élevé ou très élevé (seuils existants).
 * - ORANGE dans tous les autres cas, et GRIS (inconnu) quand le moteur n'a pas assez de données.
 *
 * Le vert veut dire « conditions favorables selon les indicateurs disponibles », jamais « sans
 * danger ». L'indice de clarté peut seulement empêcher le vert : il ne rend jamais la couleur plus
 * grave que l'orange et ne change jamais le niveau de sécurité (safety.ts prime).
 */
export type DiveStatus = 'green' | 'orange' | 'red' | 'unknown';
export const DIVE_GREEN_MAX_WAVE_M = 0.7;
export const DIVE_GREEN_MAX_PERIOD_S = 8;

/** Pourquoi le statut n'est pas vert (clés i18n `dive.block.*`). */
export type DiveBlocker = 'wave' | 'wave_missing' | 'period' | 'period_missing' | 'safety' | 'clarity';

export interface DiveConditions {
  status: DiveStatus;
  /** Échelle de difficulté 0 facile · 1 moyen · 2 difficile · 3 très difficile ; null si inconnu. */
  difficulty: 0 | 1 | 2 | 3 | null;
  safety: SafetyAssessment;
  /** Hauteur retenue pour la règle du vert (m) — la plus défavorable. */
  waveHeight: number | null;
  /** Période retenue pour la règle du vert (s) — la plus défavorable. */
  period: number | null;
  blockers: DiveBlocker[];
}

const maxOf = (...v: (number | null | undefined)[]) => {
  const n = v.filter((x): x is number => x !== null && x !== undefined);
  return n.length ? Math.max(...n) : null;
};

export function diveConditions(hours: HourlyPoint[], i: number, clarity: ClarityLevel | null = null): DiveConditions {
  const safety = assessSafety(hours, i, 'diving');
  const h = hours[i];
  const waveHeight = maxOf(h?.waveHeight, h?.swellHeight);
  const period = maxOf(h?.wavePeriod, h?.swellPeriod);
  const blockers: DiveBlocker[] = [];
  if (waveHeight === null) blockers.push('wave_missing');
  else if (waveHeight >= DIVE_GREEN_MAX_WAVE_M) blockers.push('wave');
  if (period === null) blockers.push('period_missing');
  else if (period >= DIVE_GREEN_MAX_PERIOD_S) blockers.push('period');
  if (safety.level !== 'low' && safety.level !== 'unknown') blockers.push('safety');
  if (clarity === 'turbid') blockers.push('clarity');

  let status: DiveStatus;
  if (safety.level === 'unknown') status = 'unknown';
  else if (safety.level === 'high' || safety.level === 'very_high') status = 'red';
  else status = blockers.length === 0 ? 'green' : 'orange';

  const difficulty: DiveConditions['difficulty'] =
    status === 'unknown' ? null : status === 'green' ? 0 : status === 'orange' ? 1 : safety.level === 'very_high' ? 3 : 2;
  return { status, difficulty, safety, waveHeight, period, blockers };
}

const STATUS_RANK: Record<DiveStatus, number> = { green: 0, unknown: 1, orange: 2, red: 3 };

/** La plus défavorable de plusieurs heures (une heure sans données empêche toujours le vert). */
export function worstDiveConditions(list: DiveConditions[]): DiveConditions | null {
  return list.reduce<DiveConditions | null>((w, c) => {
    if (!w) return c;
    const a = STATUS_RANK[c.status], b = STATUS_RANK[w.status];
    if (a !== b) return a > b ? c : w;
    return (c.difficulty ?? -1) > (w.difficulty ?? -1) ? c : w;
  }, null);
}

export interface DiveDayView {
  date: string;
  /** Heure affichée dans les cartes : maintenant pour aujourd'hui, 12:00 locale pour les autres jours. */
  hourIndex: number;
  isToday: boolean;
  /** Aujourd'hui : l'heure actuelle. Autres jours : l'heure de jour la plus défavorable. */
  conditions: DiveConditions;
  tideTurns: TideEvent[];
}

/**
 * Une vue par jour pour le sélecteur du mode plongée. Ne fait que combiner des calculs existants
 * (moteur de sécurité, règle du vert, indice de clarté du jour, marées modélisées, lever/coucher).
 */
export function diveDayViews(
  hours: HourlyPoint[], utcOffsetSeconds: number, lat: number, lon: number,
  clarityByDate: Record<string, ClarityLevel> = {}, now: number = Date.now(), maxDays = 7,
): DiveDayView[] {
  const nowIdx = hours.reduce((b, p, k) => (p.ts <= now && (b < 0 || p.ts > hours[b].ts) ? k : b), -1);
  if (nowIdx < 0) return [];
  const today = hours[nowIdx].time.slice(0, 10);
  const dayStart = localDayStart(hours[nowIdx].ts, utcOffsetSeconds);
  const days = diveDays(hours.filter((h) => h.ts >= dayStart), utcOffsetSeconds, lat, lon, now, maxDays);
  return days.map((d) => {
    const idx = hours.map((h, k) => ({ h, k })).filter(({ h }) => h.time.startsWith(d.date));
    const clarity = clarityByDate[d.date] ?? null;
    if (d.date === today) {
      return { date: d.date, hourIndex: nowIdx, isToday: true, conditions: diveConditions(hours, nowIdx, clarity), tideTurns: d.tideTurns };
    }
    const sun = getSunTimes(localDayStart(idx[0].h.ts, utcOffsetSeconds) + 12 * 3600000, lat, lon);
    const day = idx.filter(({ h }) => sun.sunrise !== null && sun.sunset !== null && h.ts >= sun.sunrise && h.ts + 3600000 <= sun.sunset);
    const noon = idx.find(({ h }) => h.time.slice(11, 13) === '12') ?? idx[Math.floor(idx.length / 2)];
    const worst = worstDiveConditions((day.length ? day : idx).map(({ k }) => diveConditions(hours, k, clarity)));
    return { date: d.date, hourIndex: noon.k, isToday: false, conditions: worst!, tideTurns: d.tideTurns };
  });
}
