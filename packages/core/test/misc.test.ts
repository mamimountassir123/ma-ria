import { describe, expect, it } from 'vitest';
import { DICTIONARIES, t, formatLocalDateTime, compass, isRTL, fmt, baseLang } from '../src/i18n.ts';
import { publicLocation, snapToGrid, isPublished } from '../src/privacy.ts';
import { checkSpam, checkCatch } from '../src/moderation.ts';
import { SPECIES, searchSpecies, isDisplayableFact, REGULATION_SEED, CALENDAR_SEED, type Species } from '../src/species.ts';
import { findPlacesInText, PLACES } from '../src/places.ts';
import { computeStats } from '../src/stats.ts';

describe('i18n', () => {
  it('Arabic dictionary covers every French key', () => {
    const missing = Object.keys(DICTIONARIES.fr).filter((k) => !(k in DICTIONARIES.ar));
    expect(missing).toEqual([]);
  });
  it('English and Darija only use known keys, keep placeholders, and fall back cleanly', () => {
    for (const l of ['en', 'dar'] as const) {
      const dict = DICTIONARIES[l];
      expect(Object.keys(dict).filter((k) => !(k in DICTIONARIES.fr))).toEqual([]);
      for (const [k, v] of Object.entries(dict)) {
        const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
        expect([k, ph(v)]).toEqual([k, ph(DICTIONARIES.fr[k])]);
      }
    }
    // home screen + safety texts are fully translated
    const homeKeys = Object.keys(DICTIONARIES.fr).filter((k) => /^(home|simple|short|tile|help|risk|reco|safety|tab|tide|m|feed|table|row|community|time|post|place|pub|leisure|rigs|rigd|bar|tidec|fishtile|dive)\./.test(k));
    expect(homeKeys.filter((k) => !(k in DICTIONARIES.en))).toEqual([]);
    expect(homeKeys.filter((k) => !(k in DICTIONARIES.dar))).toEqual([]);
    expect(t('en', 'risk.high')).toBe('High');
    expect(t('dar', 'profile.export_data')).toBe(t('ar', 'profile.export_data')); // dar → ar fallback
    expect(t('en', 'profile.export_data')).toBe('Export my data'); // profile now translated (03/12/2026)
    expect(t('en', 'admin.title')).toBe(t('fr', 'admin.title')); // en → fr fallback
    expect(isRTL('dar')).toBe(true);
    expect(isRTL('en')).toBe(false);
    expect(baseLang('dar')).toBe('ar');
    expect(formatLocalDateTime('2026-11-17T06:00', 'en')).toBe('Tue 17 Nov, 06:00');
    expect(compass(225, 'en')).toBe('SW');
  });
  it('interpolates and formats dates deterministically', () => {
    expect(t('fr', 'safety.wave.2', { value: 1.5 })).toContain('1.5 m');
    expect(formatLocalDateTime('2026-11-17T06:00', 'fr')).toBe('mar. 17 nov., 06:00');
    expect(formatLocalDateTime('2026-11-17T06:00', 'ar')).toBe('الثلاثاء 17 نونبر, 06:00');
    expect(compass(0)).toBe('N');
    expect(compass(225)).toBe('SO');
    expect(compass(null)).toBe('—');
    expect(isRTL('ar')).toBe(true);
    expect(fmt(null, 'm', 'fr')).toBe('indisponible');
  });
});

describe('privacy', () => {
  it('never exposes exact coordinates unless explicitly chosen', () => {
    expect(publicLocation(34.0512, -6.8123, 'none', 'atlantique_nord')).toEqual({ lat: null, lon: null, regionId: null, precision: 'none' });
    expect(publicLocation(34.0512, -6.8123, 'region', 'atlantique_nord').lat).toBeNull();
    const a = publicLocation(34.0512, -6.8123, 'approximate', 'x');
    expect(a.lat).not.toBe(34.0512);
    expect(Math.abs(a.lat! - 34.0512)).toBeLessThan(0.05);
    expect(publicLocation(34.0512, -6.8123, 'exact', 'x').lat).toBe(34.0512);
  });
  it('approximation is deterministic (cannot be averaged out)', () => {
    expect(snapToGrid(34.0512)).toBe(snapToGrid(34.0599));
    expect(snapToGrid(-6.8123)).toBe(-6.825);
  });
  it('delayed publication', () => {
    expect(isPublished(null)).toBe(true);
    expect(isPublished('2099-01-01T00:00:00Z')).toBe(false);
  });
});

describe('moderation', () => {
  it('flags spam', () => {
    expect(checkSpam('Belle prise de loup ce matin à Salé !').review).toBe(false);
    const s = checkSpam('PROMO http://a.com http://b.com http://c.com whatsapp 0612345678');
    expect(s.block).toBe(true);
    expect(checkSpam('même texte répété ici', ['Même texte répété ici']).reasons).toContain('duplicate');
  });
  it('catch guard only enforces VERIFIED rules', () => {
    expect(checkCatch('loup', 5).allowed).toBe(true); // legal size not verified → no invented rule
    expect(checkCatch('loup', 5).warnUnverified).toBe(true);
    const fake: Species = { ...SPECIES[0], legalMinSize: { value: { value: 30, unit: 'cm' }, verification: 'verified', sources: [] }, protectionStatus: { value: null, verification: 'to_verify', sources: [] } };
    expect(checkCatch(fake.id, 20, [fake])).toMatchObject({ allowed: false, reason: 'below_legal_size' });
    const prot: Species = { ...fake, protectionStatus: { value: 'Espèce protégée', verification: 'verified', sources: [] } };
    expect(checkCatch(prot.id, 50, [prot])).toMatchObject({ allowed: false, reason: 'protected' });
  });
});

describe('species & regulations', () => {
  it('has the 16 priority species with French + scientific names', () => {
    const pri = SPECIES.filter((s) => s.priority);
    expect(pri).toHaveLength(16);
    pri.forEach((s) => { expect(s.frName).toBeTruthy(); expect(s.scientificName).toMatch(/^[A-Z][a-z]+ [a-z]+$/); });
  });
  it('every darija name cites at least one source and is not marked verified', () => {
    for (const s of SPECIES) for (const d of s.darija) {
      expect(d.sources.length).toBeGreaterThan(0);
      expect(d.verification).not.toBe('verified');
    }
  });
  it('no invented legal size, spawning or distribution', () => {
    for (const s of SPECIES) {
      expect(isDisplayableFact(s.legalMinSize)).toBe(false);
      expect(s.spawning.value).toBeNull();
      expect(s.distribution.value).toBeNull();
    }
    expect(REGULATION_SEED.every((r) => r.verification !== 'verified' || (r.officialSource && r.verifiedAt))).toBe(true);
    expect(CALENDAR_SEED.every((c) => c.sources.length > 0)).toBe(true);
  });
  it('search across fr / darija / scientific', () => {
    expect(searchSpecies('kabaila')[0].id).toBe('maquereau');
    expect(searchSpecies('sparus')[0].id).toBe('dorade-royale');
    expect(searchSpecies('Dorade')[0].id).toBe('dorade-royale');
    expect(searchSpecies('سردين')[0].id).toBe('sardine');
  });
});

describe('places', () => {
  it('finds places in French and Arabic text, in order', () => {
    expect(findPlacesInText('Compare les conditions de Salé et Mohammedia').map((p) => p.id)).toEqual(['sale', 'mohammedia']);
    expect(findPlacesInText('واش البحر هادئ غدا في طنجة')[0].id).toBe('tanger');
    expect(PLACES.every((p) => p.lat > 20 && p.lat < 36 && p.lon < -1)).toBe(true);
  });
});

describe('logbook stats', () => {
  it('aggregates by species, technique, month and conditions', () => {
    const s = computeStats([
      { id: '1', caughtAt: '2026-03-02T06:00:00Z', speciesId: 'loup', technique: 'rock_fishing', sizeCm: 45, weightKg: 1.2, conditions: { waveHeight: 0.8, tideState: 'rising' } },
      { id: '2', caughtAt: '2026-03-09T06:00:00Z', speciesId: 'loup', technique: 'surfcasting', sizeCm: 52, weightKg: null, conditions: { waveHeight: 1.2 } },
      { id: '3', caughtAt: '2026-07-01T06:00:00Z', speciesId: null, technique: null, sizeCm: null, weightKg: null },
    ]);
    expect(s.total).toBe(3);
    expect(s.bySpecies.loup).toBe(2);
    expect(s.byMonth[2]).toBe(2);
    expect(s.biggestCm).toBe(52);
    expect(s.avgWaveOnCatch).toBe(1);
    expect(s.byWaveBand['0.5-1']).toBe(1);
    expect(s.byTide.rising).toBe(1);
  });
});

import { cleanSearch } from '../src/search.ts';
describe('member search input (cleanSearch)', () => {
  it('keeps names in any script and removes filter / LIKE characters', () => {
    expect(cleanSearch('@mami_99')).toBe('mami_99');
    expect(cleanSearch('  يوسف  الصياد ')).toBe('يوسف الصياد');
    expect(cleanSearch(`a,b)%*\\'"(c`)).toBe('abc');
    expect(cleanSearch('x'.repeat(80)).length).toBe(40);
  });
});
