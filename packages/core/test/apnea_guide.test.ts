import { describe, expect, it } from 'vitest';
import {
  APNEA_GUIDE_SOURCES, CONDITION_EXPLAINERS, DISCIPLINES, SAFETY_RULES, SPEAR_SPECIES, SPEAR_STYLES, apneaSource, apneaText, spearStylesForSpecies,
  type GuidePoint, type LText,
} from '../src/apnea_guide.ts';
import { SPECIES } from '../src/species.ts';

const allPoints = (): GuidePoint[] => [
  ...DISCIPLINES.flatMap((d) => [...d.what, ...d.how, ...d.equipment, ...d.skills, ...d.physical, ...d.environment, ...d.risks]),
  ...SPEAR_STYLES.flatMap((s) => [...s.description, ...s.environment, ...s.equipment, ...s.experience, ...s.techniques, ...s.conditions, ...s.dangers]),
  ...SPEAR_SPECIES.flatMap((s) => [...s.points, ...s.protection]),
];
const texts = (): LText[] => [
  ...allPoints().map((p) => p.text), ...SAFETY_RULES.map((r) => r.text), ...CONDITION_EXPLAINERS.map((c) => c.text),
  ...DISCIPLINES.map((d) => d.name), ...SPEAR_STYLES.map((s) => s.name), ...SPEAR_STYLES.flatMap((s) => s.species.map((x) => x.why)),
];

describe('freediving & spearfishing guide — integrity', () => {
  it('has the 9 requested disciplines and 8 spearfishing styles', () => {
    expect(DISCIPLINES.map((d) => d.code)).toEqual(['STA', 'DYN', 'DNF', 'FIM', 'CWT', 'CWTB', 'CNF', 'VWT', 'NLT']);
    expect(SPEAR_STYLES.map((s) => s.id)).toEqual(['shore', 'rocky_reef', 'shallow', 'deep', 'blue_water', 'hole', 'reef_hunting', 'boat']);
  });
  it('every documented point cites known sources; general points cite none', () => {
    for (const p of [...allPoints(), ...SAFETY_RULES, ...CONDITION_EXPLAINERS]) {
      if (p.basis === 'documented') {
        expect(p.sources.length).toBeGreaterThan(0);
        for (const s of p.sources) expect(apneaSource(s), s).not.toBeNull();
      } else expect(p.sources).toEqual([]);
    }
    const ids = APNEA_GUIDE_SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of APNEA_GUIDE_SOURCES) expect(s.url).toMatch(/^https:\/\//);
  });
  it('every documented point carries a verbatim quote', () => {
    for (const p of [...allPoints(), ...SAFETY_RULES, ...CONDITION_EXPLAINERS]) {
      if (p.basis === 'documented') expect((p as { quote?: string }).quote ?? '', JSON.stringify(p.text.fr)).not.toBe('');
    }
  });
  it('species links cite only sources quoted in that species note', () => {
    for (const s of SPEAR_STYLES) for (const x of s.species) {
      const note = SPEAR_SPECIES.find((n) => n.speciesId === x.speciesId)!;
      expect(note, x.speciesId).toBeDefined();
      for (const src of x.sources) expect(note.points.some((p) => p.sources.includes(src) && p.quote), `${s.id}/${x.speciesId}/${src}`).toBe(true);
    }
  });
  it('every text exists in French, Arabic and Darija', () => {
    for (const t of texts()) {
      expect(t.fr.trim()).not.toBe('');
      expect(t.ar.trim()).not.toBe('');
      expect(t.dar.trim()).not.toBe('');
    }
  });
  it('every discipline and style has each requested section, and at least one risk', () => {
    for (const d of DISCIPLINES) for (const k of ['what', 'how', 'equipment', 'skills', 'physical', 'environment', 'risks'] as const) expect(d[k].length, `${d.id}.${k}`).toBeGreaterThan(0);
    for (const s of SPEAR_STYLES) for (const k of ['description', 'environment', 'equipment', 'experience', 'techniques', 'conditions', 'dangers'] as const) expect(s[k].length, `${s.id}.${k}`).toBeGreaterThan(0);
  });
  it('VWT, NLT, deep and blue-water hunting are expert only', () => {
    expect(DISCIPLINES.filter((d) => d.expertOnly).map((d) => d.code)).toEqual(['VWT', 'NLT']);
    expect(SPEAR_STYLES.filter((s) => s.expertOnly).map((s) => s.id).sort()).toEqual(['blue_water', 'deep']);
  });
  it('links only to species that exist in Lmaria, with a source', () => {
    const ids = new Set(SPECIES.map((s) => s.id));
    for (const s of SPEAR_STYLES) for (const x of s.species) {
      expect(ids.has(x.speciesId), x.speciesId).toBe(true);
      expect(x.sources.length).toBeGreaterThan(0);
    }
    for (const n of SPEAR_SPECIES) expect(ids.has(n.speciesId), n.speciesId).toBe(true);
    expect(spearStylesForSpecies('sar').length).toBeGreaterThan(1);
  });
  it('has the mandatory safety rules and never gives a depth or breath-hold target', () => {
    const ids = SAFETY_RULES.map((r) => r.id);
    for (const k of ['never_alone', 'no_hyperventilation', 'blackout', 'no_caves', 'limits', 'rules', 'one_up_one_down']) expect(ids).toContain(k);
    for (const t of texts()) expect(t.fr).not.toMatch(/(objectif|visez|atteignez)\s+\d+\s*m/i);
  });
  it('no Moroccan legal text is shown as a rule (only found, to verify)', () => {
    for (const t of texts()) expect(t.fr).not.toMatch(/décret|dahir|arrêté|loi n°/i);
  });
  it('picks the language, darija falling back to arabic', () => {
    const t = { fr: 'a', ar: 'b', dar: '' };
    expect(apneaText(t, 'fr')).toBe('a');
    expect(apneaText(t, 'en')).toBe('a');
    expect(apneaText(t, 'ar')).toBe('b');
    expect(apneaText(t, 'dar')).toBe('b');
  });
});
