import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PLACES, SPECIES } from '@bhar/core';
import { ACCOUNTS, SPOTS } from '../../../supabase/examples/seed-example-spots.mjs';

// Mêmes contraintes que la base (migrations core + mesayed) : un spot d'exemple invalide ferait échouer le script.
const SPOT_TECH = ['rod', 'surfcasting', 'spinning', 'ghtis', 'other'];
const PROFILE_TECH = ['rock_fishing', 'shore', 'surfcasting', 'boat', 'spearfishing', 'general'];
const PLACE_TYPES = ['beach', 'rocks', 'jetty', 'port', 'cliff', 'estuary', 'other'];
const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
const km = (a: number, b: number, c: number, d: number) => {
  const r = Math.PI / 180;
  const h = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
};

type Spot = { by: string; city: string; name: string; place: string; tech: string[]; lat: number; lon: number; img: number[]; species: { species_id: string; seasons: string[]; baits: string | null }[] };

describe('comptes et spots d’exemple (supabase/examples)', () => {
  it('comptes clairement signalés comme exemples, techniques valides', () => {
    for (const a of ACCOUNTS as { username: string; display_name: string; techniques: string[] }[]) {
      expect(a.username).toMatch(/^exemple_[a-z]+$/);
      expect(a.display_name).toContain('(exemple)');
      for (const t of a.techniques) expect(PROFILE_TECH).toContain(t);
    }
  });
  it('spots valides pour la base : ville, distance < 60 km, Maroc, espèces, saisons, images', () => {
    const keys = (ACCOUNTS as { key: string }[]).map((a) => a.key);
    for (const s of SPOTS as Spot[]) {
      expect(keys).toContain(s.by);
      const city = PLACES.find((p) => p.id === s.city)!;
      expect(city, s.city).toBeTruthy();
      expect(km(s.lat, s.lon, city.lat, city.lon)).toBeLessThan(60);
      expect(s.lat).toBeGreaterThan(20.5); expect(s.lat).toBeLessThan(36.2);
      expect(s.lon).toBeGreaterThan(-17.5); expect(s.lon).toBeLessThan(-0.9);
      expect(`[Exemple] ${s.name}`.length).toBeLessThanOrEqual(80);
      expect(PLACE_TYPES).toContain(s.place);
      for (const t of s.tech) expect(SPOT_TECH).toContain(t);
      expect(s.img.length).toBeGreaterThan(0);
      for (const n of s.img) expect(fs.existsSync(path.resolve(__dirname, `../../../supabase/examples/images/exemple-${n}.jpg`))).toBe(true);
      for (const x of s.species) {
        expect(SPECIES.some((sp) => sp.id === x.species_id), x.species_id).toBe(true);
        for (const se of x.seasons) expect(SEASONS).toContain(se);
        expect((x.baits ?? '').length).toBeLessThanOrEqual(200);
      }
    }
  });
});
