import { describe, expect, it } from 'vitest';
import { normalizeSearch, searchSpotCities } from '../src/mesayed_search.ts';
import { spotCities } from '../src/spots.ts';
import { PUBLIC_PLACES } from '../src/public_places.ts';

const ids = (q: string) => searchSpotCities(q).map((m) => m.city.id);

describe('Mesayed search (cities and beaches)', () => {
  it('shows every city when the search is empty', () => {
    expect(searchSpotCities('  ').length).toBe(spotCities().length);
  });

  it('finds a city by its French name, Arabic name or other spellings', () => {
    expect(ids('tanger')).toContain('tanger');
    expect(ids('TANGER')).toContain('tanger');
    expect(ids('طنجة')).toContain('tanger');
    expect(ids('tanja')).toContain('tanger');
  });

  it('ignores accents and Arabic letter variants', () => {
    expect(normalizeSearch('Plagé')).toBe('plage');
    expect(normalizeSearch('أكادير')).toBe(normalizeSearch('اكادير'));
    expect(normalizeSearch('مدينة')).toBe(normalizeSearch('مدينه'));
  });

  it('finds the city of a beach or port by the place name, and lists that place', () => {
    const named = PUBLIC_PLACES.find((p) => p.name && p.name.length > 6)!;
    const word = named.name!.slice(0, 6);
    const m = searchSpotCities(word).find((x) => x.city.id === named.cityId);
    expect(m).toBeDefined();
    if (m!.places.length) expect(m!.places.some((p) => p.id === named.id)).toBe(true);
  });

  it('returns nothing for an unknown name', () => {
    expect(searchSpotCities('zzzqqq')).toEqual([]);
  });
});
