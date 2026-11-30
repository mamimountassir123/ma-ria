import type { DataProvenance, HourlyPoint, MarineForecast } from './types.ts';

/**
 * Open-Meteo client (Marine + Weather forecast APIs).
 * Free tier = non-commercial use, no key. For commercial use set `apiKey`
 * (the host becomes customer-*.open-meteo.com). Attribution is mandatory.
 * Docs: https://open-meteo.com/en/docs/marine-weather-api
 */

export const MARINE_HOURLY = [
  'wave_height',
  'wave_direction',
  'wave_period',
  'wave_peak_period',
  'swell_wave_height',
  'swell_wave_direction',
  'swell_wave_period',
  'wind_wave_height',
  'wind_wave_period',
  'sea_level_height_msl',
  'ocean_current_velocity',
  'ocean_current_direction',
  'sea_surface_temperature',
] as const;

export const WEATHER_HOURLY = [
  'wind_speed_10m',
  'wind_direction_10m',
  'wind_gusts_10m',
  'pressure_msl',
  'weather_code',
  'temperature_2m',
  'precipitation',
] as const;

export interface OpenMeteoOptions {
  forecastDays?: number; // default 7 (today + 6 days)
  pastDays?: number;
  timezone?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}

const DEFAULT_TZ = 'Africa/Casablanca';

function host(base: 'marine-api' | 'api' | 'historical-forecast-api', apiKey?: string) {
  return apiKey ? `https://customer-${base}.open-meteo.com` : `https://${base}.open-meteo.com`;
}

function coordList(points: { lat: number; lon: number }[]) {
  return {
    latitude: points.map((p) => p.lat.toFixed(4)).join(','),
    longitude: points.map((p) => p.lon.toFixed(4)).join(','),
  };
}

export function buildMarineUrl(points: { lat: number; lon: number }[], o: OpenMeteoOptions = {}): string {
  const c = coordList(points);
  const q = new URLSearchParams({
    latitude: c.latitude,
    longitude: c.longitude,
    hourly: MARINE_HOURLY.join(','),
    timezone: o.timezone ?? DEFAULT_TZ,
    forecast_days: String(o.forecastDays ?? 7),
    cell_selection: 'sea',
    // Open-Meteo returns current velocity in km/h by default; keep it explicit.
    length_unit: 'metric',
  });
  if (o.pastDays) q.set('past_days', String(o.pastDays));
  if (o.apiKey) q.set('apikey', o.apiKey);
  return `${host('marine-api', o.apiKey)}/v1/marine?${q.toString()}`;
}

export function buildWeatherUrl(points: { lat: number; lon: number }[], o: OpenMeteoOptions = {}): string {
  const c = coordList(points);
  const q = new URLSearchParams({
    latitude: c.latitude,
    longitude: c.longitude,
    hourly: WEATHER_HOURLY.join(','),
    timezone: o.timezone ?? DEFAULT_TZ,
    forecast_days: String(o.forecastDays ?? 7),
    wind_speed_unit: 'kmh',
  });
  if (o.pastDays) q.set('past_days', String(o.pastDays));
  if (o.apiKey) q.set('apikey', o.apiKey);
  return `${host('api', o.apiKey)}/v1/forecast?${q.toString()}`;
}

/** Historical (archived) forecast for a given day — used to attach conditions to a catch (with consent). */
export function buildHistoricalUrls(p: { lat: number; lon: number }, date: string, o: OpenMeteoOptions = {}) {
  const tz = o.timezone ?? DEFAULT_TZ;
  const marine = new URLSearchParams({
    latitude: p.lat.toFixed(4),
    longitude: p.lon.toFixed(4),
    hourly: MARINE_HOURLY.join(','),
    timezone: tz,
    start_date: date,
    end_date: date,
    cell_selection: 'sea',
  });
  const weather = new URLSearchParams({
    latitude: p.lat.toFixed(4),
    longitude: p.lon.toFixed(4),
    hourly: WEATHER_HOURLY.join(','),
    timezone: tz,
    start_date: date,
    end_date: date,
    wind_speed_unit: 'kmh',
  });
  if (o.apiKey) {
    marine.set('apikey', o.apiKey);
    weather.set('apikey', o.apiKey);
  }
  return {
    // The marine endpoint accepts start/end dates in the recent past (archive of past forecasts).
    marine: `${host('marine-api', o.apiKey)}/v1/marine?${marine.toString()}`,
    weather: `${host('historical-forecast-api', o.apiKey)}/v1/forecast?${weather.toString()}`,
  };
}

export interface OpenMeteoRaw {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  hourly?: Record<string, (number | null)[] | string[]>;
  hourly_units?: Record<string, string>;
  error?: boolean;
  reason?: string;
}

export class OpenMeteoError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = 'OpenMeteoError';
  }
}

/** Parse local ISO time ("2026-11-16T05:00") + offset into epoch ms UTC. */
export function localIsoToTs(time: string, utcOffsetSeconds: number): number {
  const [d, t = '00:00'] = time.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  return Date.UTC(y, m - 1, day, hh, mm) - utcOffsetSeconds * 1000;
}

function num(arr: unknown, i: number): number | null {
  if (!Array.isArray(arr)) return null;
  const v = arr[i];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function marineProvenance(fetchedAt: string, url = 'https://open-meteo.com/en/docs/marine-weather-api'): DataProvenance {
  return {
    sourceId: 'open-meteo-marine',
    sourceName: 'Open-Meteo Marine (MeteoFrance MFWAM, ECMWF WAM, DWD, NCEP GFS Wave; courants & marées SMOC)',
    url,
    fetchedAt,
    model: 'best_match',
    resolutionKm: 8,
    kind: 'model',
    limitations: [
      'limitation.model_resolution',
      'limitation.coastal_accuracy',
      'limitation.not_navigation',
    ],
  };
}

export function weatherProvenance(fetchedAt: string, url = 'https://open-meteo.com/en/docs'): DataProvenance {
  return {
    sourceId: 'open-meteo-weather',
    sourceName: 'Open-Meteo Forecast (best match: ECMWF, ICON, GFS, Météo-France…)',
    url,
    fetchedAt,
    model: 'best_match',
    kind: 'model',
    limitations: ['limitation.model_resolution', 'limitation.not_official_warning'],
  };
}

/**
 * Merge raw marine + weather responses (same location, same timezone) into HourlyPoint[].
 * Missing values stay null. Hours present in only one response are kept with nulls for the other.
 */
export function mergeForecast(
  marine: OpenMeteoRaw | null,
  weather: OpenMeteoRaw | null,
  fetchedAt: string = new Date().toISOString(),
): MarineForecast {
  const base = marine ?? weather;
  if (!base) throw new OpenMeteoError('No data');
  const offset = base.utc_offset_seconds ?? 0;
  const mt = (marine?.hourly?.time as string[] | undefined) ?? [];
  const wt = (weather?.hourly?.time as string[] | undefined) ?? [];
  const allTimes = Array.from(new Set([...mt, ...wt])).sort();
  const mIdx = new Map(mt.map((t, i) => [t, i]));
  const wIdx = new Map(wt.map((t, i) => [t, i]));
  const mh = marine?.hourly ?? {};
  const wh = weather?.hourly ?? {};

  const hours: HourlyPoint[] = allTimes.map((time) => {
    const i = mIdx.get(time);
    const j = wIdx.get(time);
    const m = (k: string) => (i === undefined ? null : num(mh[k], i));
    const w = (k: string) => (j === undefined ? null : num(wh[k], j));
    return {
      time,
      ts: localIsoToTs(time, offset),
      waveHeight: m('wave_height'),
      waveDirection: m('wave_direction'),
      wavePeriod: m('wave_period'),
      wavePeakPeriod: m('wave_peak_period'),
      swellHeight: m('swell_wave_height'),
      swellDirection: m('swell_wave_direction'),
      swellPeriod: m('swell_wave_period'),
      windWaveHeight: m('wind_wave_height'),
      windWavePeriod: m('wind_wave_period'),
      seaLevel: m('sea_level_height_msl'),
      currentVelocity: m('ocean_current_velocity'),
      currentDirection: m('ocean_current_direction'),
      seaTemp: m('sea_surface_temperature'),
      windSpeed: w('wind_speed_10m'),
      windDirection: w('wind_direction_10m'),
      windGusts: w('wind_gusts_10m'),
      pressure: w('pressure_msl'),
      weatherCode: w('weather_code'),
      airTemp: w('temperature_2m'),
      precipitation: w('precipitation'),
      visibility: null, // no reliable free source for underwater visibility
    };
  });

  const keys: (keyof HourlyPoint)[] = [
    'waveHeight', 'wavePeriod', 'swellHeight', 'swellPeriod', 'seaLevel', 'currentVelocity',
    'seaTemp', 'windSpeed', 'windGusts', 'pressure', 'weatherCode',
  ];
  const missingVariables = keys.filter((k) => hours.length === 0 || hours.every((h) => h[k] === null));
  missingVariables.push('visibility');

  const provenance: DataProvenance[] = [];
  if (marine) provenance.push(marineProvenance(fetchedAt));
  if (weather) provenance.push(weatherProvenance(fetchedAt));

  return {
    latitude: base.latitude,
    longitude: base.longitude,
    timezone: base.timezone,
    utcOffsetSeconds: offset,
    hours,
    provenance,
    missingVariables,
  };
}

async function getJson(url: string, f: typeof fetch): Promise<OpenMeteoRaw | OpenMeteoRaw[]> {
  const res = await f(url);
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || (body as OpenMeteoRaw).error) {
    throw new OpenMeteoError((body as OpenMeteoRaw | null)?.reason ?? `HTTP ${res.status}`, res.status);
  }
  return body as OpenMeteoRaw | OpenMeteoRaw[];
}

/**
 * Fetch forecast for one point. If one of the two APIs fails, the other is still returned
 * (and the failure is visible through `missingVariables` + provenance).
 */
export async function fetchForecast(
  p: { lat: number; lon: number },
  o: OpenMeteoOptions = {},
): Promise<MarineForecast> {
  const f = o.fetchImpl ?? fetch;
  const [m, w] = await Promise.allSettled([
    getJson(buildMarineUrl([p], o), f),
    getJson(buildWeatherUrl([p], o), f),
  ]);
  const marine = m.status === 'fulfilled' ? (m.value as OpenMeteoRaw) : null;
  const weather = w.status === 'fulfilled' ? (w.value as OpenMeteoRaw) : null;
  if (!marine && !weather) {
    throw new OpenMeteoError(
      `Open-Meteo indisponible: ${(m as PromiseRejectedResult).reason?.message ?? ''}`,
    );
  }
  return mergeForecast(marine, weather);
}

/** Multi-point fetch for map layers (single HTTP request per API). */
export async function fetchGrid(
  points: { lat: number; lon: number }[],
  o: OpenMeteoOptions = {},
): Promise<MarineForecast[]> {
  if (points.length === 0) return [];
  const f = o.fetchImpl ?? fetch;
  const [m, w] = await Promise.allSettled([
    getJson(buildMarineUrl(points, { ...o, forecastDays: o.forecastDays ?? 2 }), f),
    getJson(buildWeatherUrl(points, { ...o, forecastDays: o.forecastDays ?? 2 }), f),
  ]);
  const asArr = (r: PromiseSettledResult<OpenMeteoRaw | OpenMeteoRaw[]>) =>
    r.status === 'fulfilled' ? (Array.isArray(r.value) ? r.value : [r.value]) : [];
  const ma = asArr(m);
  const wa = asArr(w);
  return points.map((_, i) => mergeForecast(ma[i] ?? null, wa[i] ?? null));
}

/** Index of the hour nearest to `now` (or -1). */
export function currentHourIndex(hours: HourlyPoint[], now: number = Date.now()): number {
  if (!hours.length) return -1;
  let best = -1;
  let bestDiff = Infinity;
  for (let i = 0; i < hours.length; i++) {
    const d = now - hours[i].ts;
    if (d >= 0 && d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  if (best === -1) return hours[0].ts > now ? 0 : hours.length - 1;
  return best;
}
