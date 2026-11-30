import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { speciesById } from '../src/species.ts';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../supabase/seed-content/community');
const content = JSON.parse(fs.readFileSync(path.join(DIR, 'content.json'), 'utf8')) as {
  accounts: { key: string; username: string; display_name: string }[];
  groups: { slug: string; owner: string; technique: string }[];
  posts: { image: string; author: string; group: string | null; species: string | null; technique: string; type: string; body: string }[];
};
const TECHNIQUES = ['rock_fishing', 'shore', 'surfcasting', 'boat', 'spearfishing', 'general'];

describe('Contenu de lancement (équipe Lmaria)', () => {
  it('is published only by clearly labelled team accounts', () => {
    for (const a of content.accounts) {
      expect(a.username).toMatch(/^lmaria\.[a-z0-9_.]{3,23}$/);
      expect(a.display_name).toContain('Lmaria');
    }
  });

  it('references existing accounts, groups, species, techniques and images', () => {
    const keys = new Set(content.accounts.map((a) => a.key));
    const slugs = new Set(content.groups.map((g) => g.slug));
    for (const g of content.groups) { expect(keys.has(g.owner)).toBe(true); expect(TECHNIQUES).toContain(g.technique); }
    for (const p of content.posts) {
      expect(keys.has(p.author)).toBe(true);
      if (p.group) expect(slugs.has(p.group)).toBe(true);
      if (p.species) expect(speciesById(p.species)).not.toBeNull();
      expect(TECHNIQUES).toContain(p.technique);
      expect(['text', 'question']).toContain(p.type); // jamais « catch » : pas une prise réelle
      expect(fs.existsSync(path.join(DIR, 'images', p.image))).toBe(true);
      expect(p.body).toMatch(/[؀-ۿ]/);
    }
  });

  it('feeds both the main feed and the groups', () => {
    expect(content.posts.some((p) => p.group === null)).toBe(true);
    for (const g of content.groups) expect(content.posts.some((p) => p.group === g.slug)).toBe(true);
  });

  it('never states a weight or a precise place (illustration, not an observation)', () => {
    for (const p of content.posts) {
      expect(p.body).not.toMatch(/كيلو|kg|\bkilo|\d/i);
      expect(p.body).not.toMatch(/آسفي|الحسيمة|المهدية|الدار البيضاء|بوعزة|فالشمال/);
    }
  });
});
