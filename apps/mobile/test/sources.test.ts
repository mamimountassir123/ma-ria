import { describe, expect, it } from 'vitest';
import { getPendingSources, setPendingSources, uniqueSources } from '../src/lib/sources';

describe('sources on demand', () => {
  it('lists each source once, even when several facts cite it', () => {
    const a = { title: 'FishBase', url: 'https://fishbase.se' };
    expect(uniqueSources([a, { ...a }, { title: 'Open-Meteo' }, { title: '' }])).toEqual([a, { title: 'Open-Meteo' }]);
  });
  it('hands the list of the screen you came from to the sources page', () => {
    setPendingSources([{ title: 'DAN', url: 'https://dan.org' }, { title: 'DAN', url: 'https://dan.org' }]);
    expect(getPendingSources()).toEqual([{ title: 'DAN', url: 'https://dan.org' }]);
  });
});
