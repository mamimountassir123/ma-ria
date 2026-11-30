import { PLACES, type Place } from './places.ts';
import type { Lang } from './types.ts';
import { baseLang } from './i18n.ts';

/**
 * Place search (Open-Meteo Geocoding API, GeoNames data, CC BY 4.0) and user-chosen places.
 * The forecast for a chosen place uses the nearest sea cell (`cell_selection=sea`), like the
 * built-in reference points. Coordinates stay on the device (never published).
 */
export interface GeoResult {
  name: string;
  admin: string | null; // region / province
  country: string | null;
  lat: number;
  lon: number;
}

export const CUSTOM_PREFIX = 'custom:';

export function buildGeocodeUrl(query: string, lang: Lang, countryCode: string | null = 'MA', count = 10): string {
  const p = new URLSearchParams({ name: query.trim(), count: String(count), language: baseLang(lang) === 'ar' ? 'ar' : lang === 'en' ? 'en' : 'fr', format: 'json' });
  if (countryCode) p.set('countryCode', countryCode);
  return `https://geocoding-api.open-meteo.com/v1/search?${p.toString()}`;
}

export function parseGeocode(json: unknown): GeoResult[] {
  const results = (json as { results?: unknown[] } | null)?.results;
  if (!Array.isArray(results)) return [];
  const out: GeoResult[] = [];
  for (const r of results as Record<string, unknown>[]) {
    const lat = typeof r.latitude === 'number' ? r.latitude : null;
    const lon = typeof r.longitude === 'number' ? r.longitude : null;
    if (lat === null || lon === null || typeof r.name !== 'string') continue;
    out.push({
      name: r.name,
      admin: typeof r.admin1 === 'string' ? r.admin1 : null,
      country: typeof r.country === 'string' ? r.country : null,
      lat, lon,
    });
  }
  return out;
}

export async function searchPlaces(query: string, lang: Lang, fetchFn: typeof fetch = fetch): Promise<GeoResult[]> {
  if (query.trim().length < 2) return [];
  const r = await fetchFn(buildGeocodeUrl(query, lang));
  if (!r.ok) throw new Error(`geocoding HTTP ${r.status}`);
  return parseGeocode(await r.json());
}

const toRad = (d: number) => (d * Math.PI) / 180;
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const dLat = toRad(bLat - aLat);
  const dLon = toRad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function nearestPlace(lat: number, lon: number): Place {
  let best = PLACES[0];
  let d = Infinity;
  for (const p of PLACES) {
    const x = distanceKm(lat, lon, p.lat, p.lon);
    if (x < d) { d = x; best = p; }
  }
  return best;
}

/** A user-chosen place (search result or GPS). Region = region of the nearest reference point. */
export function customPlace(name: string, lat: number, lon: number): Place {
  const la = Math.round(lat * 1000) / 1000;
  const lo = Math.round(lon * 1000) / 1000;
  const near = nearestPlace(la, lo);
  return {
    id: `${CUSTOM_PREFIX}${la},${lo}`,
    name: { fr: name, ar: name },
    aliases: [],
    lat: la, lon: lo,
    region: near.region,
    country: 'MA',
    timezone: near.timezone,
  };
}

export const isCustomPlace = (id: string) => id.startsWith(CUSTOM_PREFIX);
