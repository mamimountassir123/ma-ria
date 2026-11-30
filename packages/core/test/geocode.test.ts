import { describe, expect, it } from 'vitest';
import { buildGeocodeUrl, customPlace, distanceKm, isCustomPlace, nearestPlace, parseGeocode, searchPlaces } from '../src/geocode.ts';

const SAMPLE = { results: [
  { id: 2542051, name: 'Mohammédia', latitude: 33.68607, longitude: -7.38298, country: 'Maroc', admin1: 'Casablanca-Settat' },
  { name: 'broken' }, // no coordinates → ignored
] };

describe('place search', () => {
  it('builds a Morocco-restricted geocoding URL in the UI language', () => {
    const u = new URL(buildGeocodeUrl(' Mohammedia ', 'dar'));
    expect(u.host).toBe('geocoding-api.open-meteo.com');
    expect(u.searchParams.get('name')).toBe('Mohammedia');
    expect(u.searchParams.get('language')).toBe('ar');
    expect(u.searchParams.get('countryCode')).toBe('MA');
    expect(new URL(buildGeocodeUrl('x', 'en')).searchParams.get('language')).toBe('en');
  });
  it('parses results and drops entries without coordinates', () => {
    expect(parseGeocode(SAMPLE)).toEqual([{ name: 'Mohammédia', admin: 'Casablanca-Settat', country: 'Maroc', lat: 33.68607, lon: -7.38298 }]);
    expect(parseGeocode({})).toEqual([]);
    expect(parseGeocode(null)).toEqual([]);
  });
  it('does not call the API for too-short queries', async () => {
    let called = false;
    const f = (async () => { called = true; return new Response('{}'); }) as typeof fetch;
    expect(await searchPlaces('a', 'fr', f)).toEqual([]);
    expect(called).toBe(false);
    expect(await searchPlaces('Mohammedia', 'fr', (async () => new Response(JSON.stringify(SAMPLE))) as typeof fetch)).toHaveLength(1);
  });
  it('creates a custom place in the region of the nearest reference point', () => {
    const p = customPlace('Mohammédia', 33.68607, -7.38298);
    expect(isCustomPlace(p.id)).toBe(true);
    expect(p.id).toBe('custom:33.686,-7.383');
    expect(p.name).toEqual({ fr: 'Mohammédia', ar: 'Mohammédia' });
    expect(p.region).toBe(nearestPlace(33.686, -7.383).region);
    expect(Math.round(distanceKm(33.57, -7.59, 34.02, -6.84))).toBeGreaterThan(80); // Casablanca → Rabat ≈ 87 km
  });
});
