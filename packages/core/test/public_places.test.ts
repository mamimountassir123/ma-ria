import { describe, expect, it } from 'vitest';
import { PUBLIC_PLACES, PUBLIC_PLACES_SOURCE, publicPlacesForCity, publicPlacesInBBox, osmUrl } from '../src/public_places.ts';
import { PLACES } from '../src/places.ts';
import { distanceKm } from '../src/geocode.ts';

const KEYS = ['access', 'cityId', 'id', 'kind', 'lat', 'lon', 'name', 'nameAr'];

describe('public places (OpenStreetMap)', () => {
  it('are real OSM objects near a BHAR city, with a dated source', () => {
    expect(PUBLIC_PLACES.length).toBeGreaterThan(20);
    expect(PUBLIC_PLACES_SOURCE.license).toBe('ODbL 1.0');
    expect(PUBLIC_PLACES_SOURCE.fetched).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const ids = new Set<string>();
    for (const p of PUBLIC_PLACES) {
      expect(p.id).toMatch(/^(node|way|relation)\/\d+$/);
      expect(ids.has(p.id)).toBe(false);
      ids.add(p.id);
      const city = PLACES.find((c) => c.id === p.cityId);
      expect(city, p.cityId).toBeDefined();
      expect(distanceKm(p.lat, p.lon, city!.lat, city!.lon)).toBeLessThanOrEqual(60);
      expect(['fishing', 'jetty', 'breakwater', 'port', 'beach', 'cape', 'dive_site', 'dive_centre']).toContain(p.kind);
      expect(p.name ?? p.kind).toBeTruthy();
      expect(osmUrl(p)).toBe(`https://www.openstreetmap.org/${p.id}`);
    }
  });
  it('carry only OSM facts — never fishing data (species, seasons, baits)', () => {
    for (const p of PUBLIC_PLACES) expect(Object.keys(p).sort()).toEqual(KEYS);
  });
  it('filters by city and by visible map area', () => {
    const c = PUBLIC_PLACES[0];
    expect(publicPlacesForCity(c.cityId)).toContain(c);
    expect(publicPlacesInBBox({ minLat: c.lat - 0.01, maxLat: c.lat + 0.01, minLon: c.lon - 0.01, maxLon: c.lon + 0.01 })).toContain(c);
    expect(publicPlacesInBBox({ minLat: 0, maxLat: 1, minLon: 0, maxLon: 1 })).toEqual([]);
  });
});
