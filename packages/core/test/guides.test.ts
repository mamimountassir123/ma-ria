import { describe, expect, it } from 'vitest';
import { GUIDES, GUIDE_SOURCES, guideById, type GuideText } from '../src/guides.ts';
import { SPECIES, speciesById } from '../src/species.ts';

const texts = (g: (typeof GUIDES)[number]): GuideText[] => [
  g.title, g.intro.text,
  ...g.rigs.flatMap((r) => [r.name, r.what, ...(r.when ? [r.when] : []), ...(r.parts ? [r.parts] : [])]),
  ...g.tips.map((x) => x.text), ...g.safety.map((x) => x.text),
];

describe('Guides de technique', () => {
  it('covers spinning, surfcasting and boat fishing', () => {
    expect(guideById('spinning')).not.toBeNull();
    expect(guideById('boat')).not.toBeNull();
    expect(guideById('surfcasting')).not.toBeNull();
    expect(guideById('inconnu')).toBeNull();
  });

  it('cites an existing source for every item', () => {
    const ids = new Set(GUIDE_SOURCES.map((s) => s.id));
    for (const g of GUIDES) {
      const groups = [g.intro.sources, ...g.rigs.map((r) => r.sources), ...g.tips.map((x) => x.sources), ...g.safety.map((x) => x.sources)];
      for (const src of groups) {
        expect(src.length).toBeGreaterThan(0);
        for (const id of src) expect(ids.has(id)).toBe(true);
      }
    }
    for (const s of GUIDE_SOURCES) expect(s.url).toMatch(/^https:\/\//);
  });

  it('has French and Arabic text everywhere', () => {
    for (const g of GUIDES) for (const x of texts(g)) {
      expect(x.fr.trim()).not.toBe('');
      expect(x.ar.trim()).not.toBe('');
      expect(x.ar).toMatch(/[؀-ۿ]/);
    }
  });

  it('stays marked « à valider » until a field expert confirms it', () => {
    for (const g of GUIDES) expect(g.verification).toBe('to_verify');
  });

  it('never shows French emergency numbers (wrong in Morocco)', () => {
    for (const g of GUIDES) for (const x of texts(g)) expect(x.fr).not.toMatch(/\b196\b|pompiers|CROSS|composez|appelez le/i);
  });
});

describe('Espèces ajoutées (céphalopodes et poissons du bord)', () => {
  const added = ['poulpe', 'calamar', 'seiche', 'courbine', 'ombrine', 'tassergal', 'marbre', 'dorade-grise', 'mulet', 'saupe', 'bonite'];

  it('exist with unique ids', () => {
    for (const id of added) expect(speciesById(id)).not.toBeNull();
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(SPECIES.length);
  });

  it('only list local names that cite a source, never as verified', () => {
    for (const id of added) for (const d of speciesById(id)!.darija) {
      expect(d.sources.length).toBeGreaterThan(0);
      expect(d.verification).toBe('reported');
      expect(d.arabic ?? null).toBeNull(); // aucune source ne donne de graphie arabe
    }
  });

  it('use SeaLifeBase for cephalopods and keep legal data empty', () => {
    for (const id of ['poulpe', 'calamar', 'seiche']) {
      const s = speciesById(id)!;
      expect(s.fishbaseUrl).toContain('sealifebase.se');
      expect(s.habitat.sources[0].url).toContain('sealifebase.se');
    }
    for (const id of added) {
      const s = speciesById(id)!;
      for (const f of [s.legalMinSize, s.closures, s.spawning, s.protectionStatus, s.distribution]) {
        expect(f.value).toBeNull();
      }
      expect(s.habitat.verification).toBe('to_verify');
    }
  });
});

import { guidesForSpeciesTechniques, guidesForSpotTechniques } from '../src/guides.ts';

describe('rig guides for fish and spots', () => {
  it('only matches techniques directly', () => {
    expect(guidesForSpeciesTechniques(['surfcasting']).map((g) => g.id)).toEqual(['surfcasting']);
    expect(guidesForSpeciesTechniques(['rock_fishing', 'boat']).map((g) => g.id)).toEqual(['spinning', 'boat']);
    expect(guidesForSpeciesTechniques(['spearfishing'])).toEqual([]);
    expect(guidesForSpotTechniques(['spinning', 'ghtis']).map((g) => g.id)).toEqual(['spinning']);
    expect(guidesForSpotTechniques(['rod', 'other'])).toEqual([]);
  });
});
