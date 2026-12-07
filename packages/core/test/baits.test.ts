import { describe, expect, it } from 'vitest';
import { BAITS, BAIT_SOURCES, baitsForSpecies, searchBaits } from '../src/baits.ts';
import { SPECIES } from '../src/species.ts';

describe('appâts (الطعوم)', () => {
  const srcIds = new Set(BAIT_SOURCES.map((s) => s.id));
  it('every bait cites known sources with a verbatim quote, and stays to_verify', () => {
    for (const b of BAITS) {
      expect(b.sources.length, b.id).toBeGreaterThan(0);
      for (const s of b.sources) expect(srcIds.has(s), `${b.id} → ${s}`).toBe(true);
      expect(b.quote.length, b.id).toBeGreaterThan(10);
      expect(b.verification).toBe('to_verify');
      expect(b.desc.fr && b.desc.ar, b.id).toBeTruthy();
    }
  });
  it('every darija name is sourced, quoted, and at least medium confidence', () => {
    for (const b of BAITS) for (const d of b.darija) {
      expect(srcIds.has(d.source), `${b.id}/${d.name}`).toBe(true);
      expect(d.quote.length).toBeGreaterThan(5);
      expect(['medium', 'high']).toContain(d.confidence);
    }
  });
  it('linked species exist in the species list', () => {
    const ids = new Set(SPECIES.map((s) => s.id));
    for (const b of BAITS) for (const s of b.species) expect(ids.has(s), `${b.id} → ${s}`).toBe(true);
  });
  it('ids are unique', () => expect(new Set(BAITS.map((b) => b.id)).size).toBe(BAITS.length));
  it('search in French, Arabic and darija, ignoring accents and hamza', () => {
    expect(searchBaits('crevette').map((b) => b.id)).toEqual(['crevette']);
    expect(searchBaits('القمرون').map((b) => b.id)).toEqual(['crevette']);
    expect(searchBaits('بوزروك').map((b) => b.id)).toEqual(['moule']);
    expect(searchBaits('arenicole').map((b) => b.id)).toEqual(['arenicole']);
    expect(searchBaits('الاسقمري').map((b) => b.id)).toEqual(['maquereau']);
    expect(searchBaits('')).toHaveLength(BAITS.length);
  });
  it('finds baits for a species', () => {
    expect(baitsForSpecies('mulet').map((b) => b.id)).toEqual(expect.arrayContaining(['pain', 'pelote', 'ver-de-sable']));
  });
});
