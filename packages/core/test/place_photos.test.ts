import { describe, expect, it } from 'vitest';
import { PLACE_PHOTOS, placePhoto } from '../src/place_photos.ts';

describe('photos des spots', () => {
  it('each fishing place type has a credited photo with a free licence', () => {
    for (const k of ['fishing', 'jetty', 'breakwater', 'port', 'beach', 'cape'] as const) expect(placePhoto(k), k).not.toBeNull();
    for (const p of PLACE_PHOTOS) {
      expect(p.artist.length).toBeGreaterThan(1);
      expect(p.license).toMatch(/^(CC0|CC BY(-SA)? [0-9.]+)$/);
      expect(p.url).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
  it('dive places keep no photo (illustration instead)', () => expect(placePhoto('dive_site')).toBeNull());
});
