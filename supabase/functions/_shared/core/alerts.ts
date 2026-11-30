import type { HourlyPoint, Lang, MarineForecast, Technique } from './types.ts';
import { assessActivity, type FishingContext } from './fishing.ts';
import { assessSafety, riskRank } from './safety.ts';
import { analyzeTide } from './tides.ts';
import { formatLocalDateTime, t } from './i18n.ts';

/**
 * User alert rules. Two distinct kinds — never mixed up:
 *  - 'preference' : fishing preference thresholds ("waves below 0.7 m tomorrow morning")
 *  - 'safety'     : safety thresholds ("warn me when waves exceed 0.9 m")
 */
export interface AlertRule {
  id: string;
  kind: 'preference' | 'safety';
  locationName: string;
  lat: number;
  lon: number;
  technique?: Technique | null;
  speciesId?: string | null;
  waveMax?: number | null;
  waveMin?: number | null;
  windMax?: number | null;
  tide?: 'rising' | 'falling' | null;
  /** Local hours [start, end) of the desired fishing window, e.g. 5..10 */
  windowStartHour?: number;
  windowEndHour?: number;
  daysAhead?: number; // how far to look (1..6)
  /** Require fishing activity >= moderate / favorable */
  minActivity?: 'moderate' | 'favorable' | null;
  /** Quiet hours for delivery (local) */
  quietStartHour?: number | null;
  quietEndHour?: number | null;
  enabled: boolean;
}

export interface AlertMatch {
  ruleId: string;
  kind: AlertRule['kind'];
  startTs: number;
  endTs: number;
  startTime: string;
  endTime: string;
  maxWave: number | null;
  maxWind: number | null;
  confidence: 'high' | 'medium' | 'low';
  /** Dedup key: identical keys must not be sent twice. */
  dedupKey: string;
  reason: 'threshold_above' | 'threshold_below' | 'conditions_match';
}

const localHour = (time: string) => Number(time.slice(11, 13));
const localDate = (time: string) => time.slice(0, 10);

export function confidenceForLead(leadHours: number): AlertMatch['confidence'] {
  if (leadHours <= 24) return 'high';
  if (leadHours <= 72) return 'medium';
  return 'low';
}

function inWindow(rule: AlertRule, h: HourlyPoint) {
  if (rule.windowStartHour === undefined || rule.windowEndHour === undefined) return true;
  const hr = localHour(h.time);
  return rule.windowStartHour <= rule.windowEndHour
    ? hr >= rule.windowStartHour && hr < rule.windowEndHour
    : hr >= rule.windowStartHour || hr < rule.windowEndHour;
}

/** Group consecutive hour indices into runs. */
function runs(idx: number[]): number[][] {
  const out: number[][] = [];
  for (const i of idx) {
    const last = out[out.length - 1];
    if (last && last[last.length - 1] === i - 1) last.push(i);
    else out.push([i]);
  }
  return out;
}

export function evaluateRule(f: MarineForecast, rule: AlertRule, now: number = Date.now()): AlertMatch[] {
  if (!rule.enabled) return [];
  const horizon = now + (rule.daysAhead ?? 2) * 86400000;
  const hrs = f.hours;
  const idx: number[] = [];
  const ctx: FishingContext = { lat: rule.lat, lon: rule.lon, utcOffsetSeconds: f.utcOffsetSeconds };
  const tide = rule.tide ? analyzeTide(hrs, now, f.utcOffsetSeconds) : null;

  if (rule.kind === 'safety') {
    // Crossing alerts: waves going ABOVE waveMax, or BELOW waveMin (e.g. 0.9 m / 0.7 m)
    const matches: AlertMatch[] = [];
    for (const dir of ['above', 'below'] as const) {
      const thr = dir === 'above' ? rule.waveMax : rule.waveMin;
      if (thr === null || thr === undefined) continue;
      const hit: number[] = [];
      for (let i = 0; i < hrs.length; i++) {
        const h = hrs[i];
        if (h.ts < now || h.ts > horizon || h.waveHeight === null) continue;
        if (dir === 'above' ? h.waveHeight > thr : h.waveHeight < thr) hit.push(i);
      }
      for (const r of runs(hit)) matches.push(toMatch(rule, hrs, r, now, dir === 'above' ? 'threshold_above' : 'threshold_below'));
    }
    if (rule.windMax !== null && rule.windMax !== undefined) {
      const hit = hrs.map((h, i) => (h.ts >= now && h.ts <= horizon && h.windSpeed !== null && h.windSpeed > rule.windMax! ? i : -1)).filter((i) => i >= 0);
      for (const r of runs(hit)) matches.push(toMatch(rule, hrs, r, now, 'threshold_above'));
    }
    // Built-in dangerous conditions (technique-specific safety engine)
    const act = rule.technique ?? 'general';
    const danger = hrs.map((h, i) => (h.ts >= now && h.ts <= horizon && riskRank(assessSafety(hrs, i, act).level) >= 2 ? i : -1)).filter((i) => i >= 0);
    for (const r of runs(danger)) matches.push(toMatch(rule, hrs, r, now, 'threshold_above'));
    return dedupe(matches);
  }

  for (let i = 0; i < hrs.length; i++) {
    const h = hrs[i];
    if (h.ts < now || h.ts > horizon || !inWindow(rule, h)) continue;
    if (rule.waveMax != null && (h.waveHeight === null || h.waveHeight > rule.waveMax)) continue;
    if (rule.waveMin != null && (h.waveHeight === null || h.waveHeight < rule.waveMin)) continue;
    if (rule.windMax != null && (h.windSpeed === null || h.windSpeed > rule.windMax)) continue;
    if (rule.tide && tide) {
      const next = tide.events.find((e) => e.ts > h.ts);
      const state = next ? (next.type === 'high' ? 'rising' : 'falling') : null;
      if (state !== rule.tide) continue;
    }
    const tech = rule.technique ?? 'general';
    const a = assessActivity(hrs, i, tech, ctx);
    // Preference alerts are NEVER sent for hours with high safety risk.
    if (riskRank(a.safety.level) >= 2 || a.safety.level === 'unknown') continue;
    if (rule.minActivity === 'favorable' && a.level !== 'favorable') continue;
    if (rule.minActivity === 'moderate' && a.level !== 'favorable' && a.level !== 'moderate') continue;
    idx.push(i);
  }
  return dedupe(runs(idx).map((r) => toMatch(rule, hrs, r, now, 'conditions_match')));
}

function toMatch(rule: AlertRule, hrs: HourlyPoint[], r: number[], now: number, reason: AlertMatch['reason']): AlertMatch {
  const s = hrs[r[0]];
  const e = hrs[r[r.length - 1]];
  const waves = r.map((i) => hrs[i].waveHeight).filter((x): x is number => x !== null);
  const winds = r.map((i) => hrs[i].windSpeed).filter((x): x is number => x !== null);
  return {
    ruleId: rule.id,
    kind: rule.kind,
    startTs: s.ts,
    endTs: e.ts + 3600000,
    startTime: s.time,
    endTime: e.time,
    maxWave: waves.length ? Math.max(...waves) : null,
    maxWind: winds.length ? Math.round(Math.max(...winds)) : null,
    confidence: confidenceForLead((s.ts - now) / 3600000),
    dedupKey: `${rule.id}:${reason}:${localDate(s.time)}:${localHour(s.time)}`,
    reason,
  };
}

function dedupe(m: AlertMatch[]): AlertMatch[] {
  const seen = new Set<string>();
  return m.filter((x) => (seen.has(x.dedupKey) ? false : (seen.add(x.dedupKey), true))).sort((a, b) => a.startTs - b.startTs);
}

/** Is `ts` within the user's quiet hours (local)? */
export function isQuietTime(rule: Pick<AlertRule, 'quietStartHour' | 'quietEndHour'>, ts: number, utcOffsetSeconds: number): boolean {
  if (rule.quietStartHour == null || rule.quietEndHour == null) return false;
  const hr = new Date(ts + utcOffsetSeconds * 1000).getUTCHours();
  const { quietStartHour: s, quietEndHour: e } = rule;
  return s <= e ? hr >= s && hr < e : hr >= s || hr < e;
}

export interface NotificationPayload {
  title: string;
  body: string;
  data: Record<string, string | number | null>;
}

/** Human message with date, time, place, source and confidence (required by spec). */
export function buildNotification(rule: AlertRule, m: AlertMatch, lang: Lang, sourceName = 'Open-Meteo'): NotificationPayload {
  const when = formatLocalDateTime(m.startTime, lang);
  const conf = t(lang, `confidence.${m.confidence}`);
  const wave = m.maxWave !== null ? `${m.maxWave.toFixed(1)} m` : t(lang, 'common.na');
  const wind = m.maxWind !== null ? `${m.maxWind} km/h` : t(lang, 'common.na');
  let title: string;
  let body: string;
  if (m.kind === 'safety') {
    title = t(lang, 'notif.safety_title', { place: rule.locationName });
    body = t(lang, m.reason === 'threshold_below' ? 'notif.safety_below' : 'notif.safety_above', {
      place: rule.locationName, when, wave, wind,
    });
  } else {
    title = t(lang, 'notif.pref_title', { place: rule.locationName });
    body = t(lang, 'notif.pref_body', { place: rule.locationName, when, wave, wind });
  }
  body += ` ${t(lang, 'notif.footer', { source: sourceName, confidence: conf })}`;
  return {
    title,
    body,
    data: { ruleId: rule.id, startTs: m.startTs, dedupKey: m.dedupKey, kind: m.kind, confidence: m.confidence },
  };
}
