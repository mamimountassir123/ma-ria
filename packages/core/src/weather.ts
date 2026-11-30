import type { DataProvenance } from './types.ts';
import { localIsoToTs, OpenMeteoError, weatherProvenance } from './openMeteo.ts';
import { THUNDER_CODES } from './safety.ts';

/**
 * Météo générale (terre + côte) pour l'écran « Météo » : maintenant, heure par heure, 7 jours.
 * Source : Open-Meteo Forecast (gratuit, usage non commercial, attribution CC BY 4.0).
 * Toute valeur absente reste null → « indisponible ». Prévision de modèle, jamais un avertissement officiel :
 * les vigilances officielles sont celles de la DGM (marocmeteo.ma).
 */

export const LAND_HOURLY = [
  'temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'precipitation_probability', 'precipitation',
  'weather_code', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'uv_index', 'is_day',
] as const;
export const LAND_CURRENT = [
  'temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'precipitation', 'weather_code',
  'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'is_day',
] as const;
export const LAND_DAILY = [
  'weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_sum', 'precipitation_probability_max',
  'wind_speed_10m_max', 'wind_gusts_10m_max', 'wind_direction_10m_dominant', 'uv_index_max', 'sunrise', 'sunset',
] as const;

export interface WeatherNow {
  time: string;
  temp: number | null; // °C
  feelsLike: number | null; // °C
  humidity: number | null; // %
  precipitation: number | null; // mm
  weatherCode: number | null; // WMO
  windSpeed: number | null; // km/h
  windDirection: number | null; // ° (from)
  windGusts: number | null; // km/h
  isDay: boolean | null;
}

export interface WeatherHour {
  time: string;
  ts: number;
  temp: number | null;
  feelsLike: number | null;
  humidity: number | null;
  rainChance: number | null; // %
  precipitation: number | null; // mm
  weatherCode: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  windGusts: number | null;
  uv: number | null;
  isDay: boolean | null;
}

export interface WeatherDay {
  date: string; // YYYY-MM-DD (local)
  weatherCode: number | null;
  tempMax: number | null;
  tempMin: number | null;
  precipitationSum: number | null; // mm
  rainChanceMax: number | null; // %
  windMax: number | null; // km/h
  gustMax: number | null; // km/h
  windDirection: number | null; // ° dominant (from)
  uvMax: number | null;
  sunrise: string | null; // ISO local
  sunset: string | null; // ISO local
}

export interface LandWeather {
  latitude: number;
  longitude: number;
  timezone: string;
  utcOffsetSeconds: number;
  now: WeatherNow | null;
  hours: WeatherHour[];
  days: WeatherDay[];
  provenance: DataProvenance[];
}

export function buildLandWeatherUrl(p: { lat: number; lon: number }, o: { timezone?: string; forecastDays?: number; apiKey?: string } = {}): string {
  const q = new URLSearchParams({
    latitude: p.lat.toFixed(4),
    longitude: p.lon.toFixed(4),
    current: LAND_CURRENT.join(','),
    hourly: LAND_HOURLY.join(','),
    daily: LAND_DAILY.join(','),
    timezone: o.timezone ?? 'Africa/Casablanca',
    forecast_days: String(o.forecastDays ?? 7),
    wind_speed_unit: 'kmh',
  });
  if (o.apiKey) q.set('apikey', o.apiKey);
  return `${o.apiKey ? 'https://customer-api.open-meteo.com' : 'https://api.open-meteo.com'}/v1/forecast?${q.toString()}`;
}

interface Raw {
  latitude: number;
  longitude: number;
  timezone: string;
  utc_offset_seconds: number;
  current?: Record<string, number | string | null>;
  hourly?: Record<string, (number | string | null)[]>;
  daily?: Record<string, (number | string | null)[]>;
  error?: boolean;
  reason?: string;
}

const n = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const s = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);
const b = (v: unknown): boolean | null => (v === 1 ? true : v === 0 ? false : null);
const at = (arr: unknown, i: number): unknown => (Array.isArray(arr) ? arr[i] : undefined);

export function parseLandWeather(raw: Raw, fetchedAt: string = new Date().toISOString()): LandWeather {
  if (!raw || raw.error) throw new OpenMeteoError(raw?.reason ?? 'No data');
  const offset = raw.utc_offset_seconds ?? 0;
  const c = raw.current;
  const now: WeatherNow | null = c && typeof c.time === 'string' ? {
    time: c.time,
    temp: n(c.temperature_2m), feelsLike: n(c.apparent_temperature), humidity: n(c.relative_humidity_2m),
    precipitation: n(c.precipitation), weatherCode: n(c.weather_code), windSpeed: n(c.wind_speed_10m),
    windDirection: n(c.wind_direction_10m), windGusts: n(c.wind_gusts_10m), isDay: b(c.is_day),
  } : null;
  const h = raw.hourly ?? {};
  const hours: WeatherHour[] = ((h.time ?? []) as string[]).map((time, i) => ({
    time, ts: localIsoToTs(time, offset),
    temp: n(at(h.temperature_2m, i)), feelsLike: n(at(h.apparent_temperature, i)), humidity: n(at(h.relative_humidity_2m, i)),
    rainChance: n(at(h.precipitation_probability, i)), precipitation: n(at(h.precipitation, i)), weatherCode: n(at(h.weather_code, i)),
    windSpeed: n(at(h.wind_speed_10m, i)), windDirection: n(at(h.wind_direction_10m, i)), windGusts: n(at(h.wind_gusts_10m, i)),
    uv: n(at(h.uv_index, i)), isDay: b(at(h.is_day, i)),
  }));
  const d = raw.daily ?? {};
  const days: WeatherDay[] = ((d.time ?? []) as string[]).map((date, i) => ({
    date,
    weatherCode: n(at(d.weather_code, i)), tempMax: n(at(d.temperature_2m_max, i)), tempMin: n(at(d.temperature_2m_min, i)),
    precipitationSum: n(at(d.precipitation_sum, i)), rainChanceMax: n(at(d.precipitation_probability_max, i)),
    windMax: n(at(d.wind_speed_10m_max, i)), gustMax: n(at(d.wind_gusts_10m_max, i)), windDirection: n(at(d.wind_direction_10m_dominant, i)),
    uvMax: n(at(d.uv_index_max, i)), sunrise: s(at(d.sunrise, i)), sunset: s(at(d.sunset, i)),
  }));
  return {
    latitude: raw.latitude, longitude: raw.longitude, timezone: raw.timezone, utcOffsetSeconds: offset,
    now, hours, days, provenance: [weatherProvenance(fetchedAt)],
  };
}

export async function fetchLandWeather(p: { lat: number; lon: number }, o: { fetchImpl?: typeof fetch; apiKey?: string } = {}): Promise<LandWeather> {
  const f = o.fetchImpl ?? fetch;
  const r = await f(buildLandWeatherUrl(p, o));
  if (!r.ok) throw new OpenMeteoError(`Open-Meteo HTTP ${r.status}`, r.status);
  return parseLandWeather((await r.json()) as Raw);
}

/**
 * Seuils des conseils. UV : échelle de l'OMS (8–10 « très élevé », 11+ « extrême »).
 * Rafales et pluie : seuils PROVISOIRES « à valider » — ce ne sont pas des vigilances officielles (DGM).
 */
export const WEATHER_HINT_THRESHOLDS = { uvVeryHigh: 8, gustsStrong: 60, rainLikely: 60 } as const;

export type WeatherHint = 'storm' | 'uv_very_high' | 'strong_gusts' | 'rain_likely';

/** Conseils simples pour une journée ; aucun conseil si la donnée manque. */
export function weatherHints(day: WeatherDay): WeatherHint[] {
  const out: WeatherHint[] = [];
  const th = WEATHER_HINT_THRESHOLDS;
  if (day.weatherCode !== null && THUNDER_CODES.has(day.weatherCode)) out.push('storm');
  if (day.gustMax !== null && day.gustMax >= th.gustsStrong) out.push('strong_gusts');
  if (day.rainChanceMax !== null && day.rainChanceMax >= th.rainLikely) out.push('rain_likely');
  if (day.uvMax !== null && day.uvMax >= th.uvVeryHigh) out.push('uv_very_high');
  return out;
}

/** Heures restantes à partir de maintenant (l'heure en cours incluse). */
export function upcomingHours(w: LandWeather, count = 24, nowMs: number = Date.now()): WeatherHour[] {
  const start = w.hours.findIndex((h) => h.ts + 3600000 > nowMs);
  return start < 0 ? [] : w.hours.slice(start, start + count);
}
