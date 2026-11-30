import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SPECIES_PHOTOS } from '@bhar/core';

const ASSETS = path.resolve(__dirname, '../assets/species');
const MAP = fs.readFileSync(path.resolve(__dirname, '../src/lib/speciesImages.ts'), 'utf8');

describe('bundled species photos (Android + offline)', () => {
  it('every credited photo is bundled as a real JPEG and referenced in the image map', () => {
    for (const id of Object.keys(SPECIES_PHOTOS)) {
      const file = path.join(ASSETS, `${id}.jpg`);
      expect(fs.existsSync(file), file).toBe(true);
      const head = fs.readFileSync(file).subarray(0, 3);
      expect([...head]).toEqual([0xff, 0xd8, 0xff]); // JPEG magic number
      expect(MAP).toContain(`require('../../assets/species/${id}.jpg')`);
    }
  });
  it('no bundled photo without a licence credit', () => {
    for (const f of fs.readdirSync(ASSETS)) expect(Object.keys(SPECIES_PHOTOS)).toContain(f.replace(/\.jpg$/, ''));
  });
});
