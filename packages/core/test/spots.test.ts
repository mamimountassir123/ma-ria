import { describe, expect, it } from 'vitest';
import { currentSeason, directionsUrl, kmBetween, matchesSpot, seasonOfMonth, validateSpot, type SpotInput } from '../src/spots.ts';

const valid: SpotInput = {
  name: 'Rochers du phare', city_id: 'sale', place_type: 'rocks', techniques: ['rod'],
  description: 'Accès par l’escalier.', location: { lat: 34.0512, lon: -6.8123 }, location_visibility: 'approximate',
  species: [{ species_id: 'loup', seasons: ['autumn'] }],
};

describe('Mesayed — saisons', () => {
  it('uses meteorological seasons', () => {
    expect([1, 4, 7, 10, 12].map(seasonOfMonth)).toEqual(['winter', 'spring', 'summer', 'autumn', 'winter']);
  });
  it('detects the season in Moroccan local time', () => {
    expect(currentSeason(new Date('2026-11-20T10:00:00Z'))).toBe('autumn');
    // 30 nov. 23:30 UTC = 1er déc. 00:30 au Maroc (UTC+1)
    expect(currentSeason(new Date('2026-11-30T23:30:00Z'))).toBe('winter');
  });
});

describe('Mesayed — validation (identique au serveur)', () => {
  it('accepts a complete spot', () => expect(validateSpot(valid)).toEqual([]));
  it('rejects short names, no technique, no location', () => {
    expect(validateSpot({ ...valid, name: ' ab ', techniques: [], location: null })).toEqual(['spots.err.name', 'spots.err.techniques', 'spots.err.location']);
  });
  it('rejects positions outside Morocco or too far from the city', () => {
    expect(validateSpot({ ...valid, location: { lat: 48.85, lon: 2.35 } })).toEqual(['spots.err.outside']);
    expect(validateSpot({ ...valid, location: { lat: 23.7, lon: -15.95 } })).toEqual(['spots.err.too_far']);
  });
  it('requires a season per species and limits text and photos', () => {
    expect(validateSpot({ ...valid, species: [{ species_id: 'loup', seasons: [] }] })).toEqual(['spots.err.species_seasons']);
    expect(validateSpot({ ...valid, description: 'x'.repeat(2001), photoCount: 7 })).toEqual(['spots.err.too_long', 'spots.err.photos']);
    expect(validateSpot({ ...valid, city_id: 'paris', place_type: null })).toEqual(['spots.err.city', 'spots.err.place_type']);
  });
  it('computes distances', () => expect(kmBetween(34.05, -6.83, 34.02, -6.86)).toBeCloseTo(4.3, 0));
});

describe('Mesayed — filtres et itinéraire', () => {
  const s = { city_id: 'sale', place_type: 'rocks' as const, techniques: ['rod' as const], public_lat: 34.075, public_lon: -6.825, species: [{ species_id: 'loup', seasons: ['winter' as const] }] };
  it('filters like the server RPC', () => {
    expect(matchesSpot(s, { city_id: 'sale', species_id: 'loup', season: 'winter' })).toBe(true);
    expect(matchesSpot(s, { species_id: 'loup', season: 'summer' })).toBe(false);
    expect(matchesSpot(s, { technique: 'ghtis' })).toBe(false);
    expect(matchesSpot(s, {}, { minLat: 34, minLon: -7, maxLat: 34.2, maxLon: -6.7 })).toBe(true);
    expect(matchesSpot(s, {}, { minLat: 35, minLon: -6, maxLat: 36, maxLon: -5 })).toBe(false);
  });
  it('finds a spot by its name (case and spaces ignored)', () => {
    const named = { ...s, name: 'Rochers du phare' };
    expect(matchesSpot(named, { q: '  PHARE ' })).toBe(true);
    expect(matchesSpot(named, { q: 'port' })).toBe(false);
    expect(matchesSpot(named, { q: 'rochers', city_id: 'rabat' })).toBe(false);
    expect(matchesSpot(named, { q: '' })).toBe(true);
  });
  it('builds a directions link', () => {
    expect(directionsUrl(34.075, -6.825)).toBe('https://www.google.com/maps/dir/?api=1&destination=34.07500,-6.82500');
  });
});

import { citiesByDistance } from '../src/spots.ts';
describe('villes les plus proches (mesayed)', () => {
  it('sorts cities from nearest to farthest with distance', () => {
    const sale = citiesByDistance(34.04, -6.8); // Salé
    expect(sale[0].km).toBeLessThanOrEqual(sale[1].km);
    expect(sale.slice(0, 3).map((c) => c.id)).toContain('sale');
    expect(sale.at(-1)!.km).toBeGreaterThan(300);
    const nador = citiesByDistance(35.17, -2.93);
    expect(nador[0].id).toBe('nador');
  });
});
