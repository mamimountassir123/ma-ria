import type { DataProvenance, HourlyPoint, TideEvent, TideInfo } from './types.ts';

/**
 * Tide analysis from the hourly modelled sea level (Open-Meteo `sea_level_height_msl`,
 * SMOC model, ~8 km). Events are COMPUTED by BHAR (local extrema + parabolic interpolation),
 * relative to mean sea level (MSL) — not to chart datum (zéro hydrographique).
 * Tide height is NOT wave height.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** Format epoch ms to local ISO "YYYY-MM-DDTHH:mm" using a fixed UTC offset. */
export function tsToLocalIso(ts: number, utcOffsetSeconds: number): string {
  const d = new Date(ts + utcOffsetSeconds * 1000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/**
 * Detect high/low waters. Requires contiguous non-null values around the extremum.
 * `minProminence` filters noise (m).
 */
export function detectTideEvents(hours: HourlyPoint[], utcOffsetSeconds = 0, minProminence = 0.05): TideEvent[] {
  const events: TideEvent[] = [];
  for (let i = 1; i < hours.length - 1; i++) {
    const a = hours[i - 1].seaLevel;
    const b = hours[i].seaLevel;
    const c = hours[i + 1].seaLevel;
    if (a === null || b === null || c === null) continue;
    const isMax = b > a && b >= c;
    const isMin = b < a && b <= c;
    if (!isMax && !isMin) continue;
    // parabolic interpolation on 3 equally spaced points
    const denom = a - 2 * b + c;
    let offset = 0;
    let height = b;
    if (denom !== 0) {
      offset = (0.5 * (a - c)) / denom; // in steps, within [-0.5, 0.5]
      offset = Math.max(-0.5, Math.min(0.5, offset));
      height = b - 0.25 * (a - c) * offset;
    }
    const step = hours[i + 1].ts - hours[i].ts;
    const ts = Math.round(hours[i].ts + offset * step);
    events.push({
      type: isMax ? 'high' : 'low',
      ts,
      time: tsToLocalIso(ts, utcOffsetSeconds),
      height: Math.round(height * 100) / 100,
    });
  }
  // Remove consecutive same-type events and low-prominence pairs
  const cleaned: TideEvent[] = [];
  for (const e of events) {
    const last = cleaned[cleaned.length - 1];
    if (last && last.type === e.type) {
      // keep the more extreme
      if ((e.type === 'high' && e.height > last.height) || (e.type === 'low' && e.height < last.height)) {
        cleaned[cleaned.length - 1] = e;
      }
      continue;
    }
    if (last && Math.abs(last.height - e.height) < minProminence) {
      cleaned.pop();
      continue;
    }
    cleaned.push(e);
  }
  return cleaned;
}

export function analyzeTide(
  hours: HourlyPoint[],
  now: number = Date.now(),
  utcOffsetSeconds = 0,
  provenance: DataProvenance | null = null,
): TideInfo {
  const events = detectTideEvents(hours, utcOffsetSeconds);
  const next = events.find((e) => e.ts > now) ?? null;
  const prev = [...events].reverse().find((e) => e.ts <= now) ?? null;
  let state: TideInfo['state'] = 'unknown';
  if (next) state = next.type === 'high' ? 'rising' : 'falling';
  else if (prev) state = prev.type === 'low' ? 'rising' : 'falling';
  let range: number | null = null;
  if (prev && next) range = Math.round(Math.abs(next.height - prev.height) * 100) / 100;
  else if (events.length >= 2) {
    const [x, y] = events.slice(-2);
    range = Math.round(Math.abs(x.height - y.height) * 100) / 100;
  }
  return {
    events,
    state: events.length ? state : 'unknown',
    next,
    range,
    verticalDatum: 'MSL',
    provenance: provenance ? { ...provenance, kind: 'computed' } : null,
  };
}

/** Sea level series for one local day (for the daily chart). */
export function dailyTideCurve(hours: HourlyPoint[], localDate: string): { time: string; seaLevel: number | null }[] {
  return hours.filter((h) => h.time.startsWith(localDate)).map((h) => ({ time: h.time, seaLevel: h.seaLevel }));
}
