import { describe, expect, it } from 'vitest';
import { feedingAt, feedingForDay } from '../src/feeding.ts';
import { getSolunarPeriods } from '../src/astro.ts';

const RABAT = { lat: 34.02, lon: -6.84 };
const OFF = 3600; // UTC+1

describe('feeding times (solunar)', () => {
  it('returns the solunar periods of the local day, sorted, plus sun times', () => {
    const f = feedingForDay('2026-11-19', RABAT.lat, RABAT.lon, OFF);
    expect(f.dayStart).toBe(Date.UTC(2026, 10, 19) - OFF * 1000);
    expect(f.periods.length).toBeGreaterThan(0);
    for (let k = 1; k < f.periods.length; k++) expect(f.periods[k].start).toBeGreaterThanOrEqual(f.periods[k - 1].start);
    for (const p of f.periods) {
      expect(p.end).toBeGreaterThan(f.dayStart);
      expect(p.start).toBeLessThan(f.dayStart + 86400000);
    }
    // same periods as the underlying astronomy for that local midnight
    expect(f.periods).toEqual(getSolunarPeriods(f.dayStart, RABAT.lat, RABAT.lon).filter((p) => p.end > f.dayStart && p.start < f.dayStart + 86400000));
    expect(f.sunrise).not.toBeNull();
    expect(f.sunset!).toBeGreaterThan(f.sunrise!);
  });

  it('marks an hour with the strongest overlapping period', () => {
    const H = 3600000;
    const periods = [
      { type: 'minor' as const, start: 10 * H, end: 11 * H, center: 10.5 * H, cause: 'moonrise' as const },
      { type: 'major' as const, start: 10.5 * H, end: 12.5 * H, center: 11.5 * H, cause: 'moon_upper_transit' as const },
    ];
    expect(feedingAt(9 * H, periods)).toBeNull();
    expect(feedingAt(10 * H, periods)).toBe('major'); // overlaps both
    expect(feedingAt(12 * H, periods)).toBe('major');
    expect(feedingAt(13 * H, periods)).toBeNull();
    expect(feedingAt(10 * H, [periods[0]])).toBe('minor');
  });
});

import { SPECIES_PHOTOS, speciesPhoto } from '../src/species_photos.ts';
import { SPECIES } from '../src/species.ts';

describe('species photos', () => {
  it('only credited, freely licensed Wikimedia Commons photos of known species', () => {
    for (const [id, p] of Object.entries(SPECIES_PHOTOS)) {
      expect(SPECIES.some((s) => s.id === id)).toBe(true);
      expect(p.url).toMatch(/^https:\/\/(upload|thumb)\.wikimedia\.org\//);
      expect(p.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(p.license).toMatch(/^(CC BY(-SA)? \d\.\d|Public domain)$/);
    }
    expect(speciesPhoto('does-not-exist')).toBeNull();
  });
  it('every species has a credited photo', () => {
    expect(SPECIES.filter((s) => !speciesPhoto(s.id)).map((s) => s.id)).toEqual([]);
  });
});
