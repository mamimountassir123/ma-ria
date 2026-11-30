import { describe, expect, it } from 'vitest';
import { bottomOrbitalVelocity, clarityDays, clarityIndex, waveNumber, type ClaritySpot } from '../src/clarity.ts';
import { localIsoToTs } from '../src/openMeteo.ts';
import type { HourlyPoint } from '../src/types.ts';
import { times } from './fixtures.ts';

/** TEST FIXTURES ONLY — synthetic hourly series (local time UTC+1). */
type Gen = (i: number) => Partial<HourlyPoint>;
function series(n: number, gen: Gen, start = '2026-11-17'): HourlyPoint[] {
  return times(start, n).map((time, i) => ({
    time, ts: localIsoToTs(time, 3600),
    waveHeight: null, waveDirection: null, wavePeriod: null, wavePeakPeriod: null,
    swellHeight: null, swellDirection: null, swellPeriod: null, windWaveHeight: null, windWavePeriod: null,
    seaLevel: null, currentVelocity: null, currentDirection: null, seaTemp: null,
    windSpeed: 5, windDirection: 0, windGusts: 8, pressure: null, weatherCode: null, airTemp: null,
    precipitation: 0, visibility: null,
    ...gen(i),
  }));
}
const swell = (H: number, T: number): Partial<HourlyPoint> => ({ swellHeight: H, swellPeriod: T, waveHeight: H, wavePeriod: T });
const windSea = (H: number, T: number): Partial<HourlyPoint> => ({ windWaveHeight: H, windWavePeriod: T, waveHeight: H, wavePeriod: T });

// Spot complet : 10 m, côte tournée vers l'ouest (270°), historique 72 h + 1 jour.
const spot: ClaritySpot = { depthM: 10, shoreFacingDeg: 270, placeType: 'other' };
const N = 96;
const at = (hs: HourlyPoint[]) => hs[N - 12].ts; // jour 4, midi

describe('physique des vagues', () => {
  it('résout la relation de dispersion ω² = g·k·tanh(k·h)', () => {
    for (const [T, h] of [[6, 10], [14, 10], [10, 3], [8, 200]]) {
      const k = waveNumber(T, h);
      expect(9.81 * k * Math.tanh(k * h)).toBeCloseTo((2 * Math.PI / T) ** 2, 8);
    }
    expect(waveNumber(10, 1000)).toBeCloseTo((2 * Math.PI / 10) ** 2 / 9.81, 6); // eau profonde
  });
  it('une houle longue remue plus le fond qu’une mer de vent de même hauteur', () => {
    const long = bottomOrbitalVelocity(1.5, 14, 10);
    const short = bottomOrbitalVelocity(1.5, 6, 10);
    expect(long).toBeGreaterThan(short);
    expect(long).toBeCloseTo(0.70, 1);
    expect(bottomOrbitalVelocity(1.5, 6, 30)).toBeLessThan(short); // plus profond → moins remué
    expect(bottomOrbitalVelocity(0, 10, 10)).toBe(0);
  });
});

describe('indice de clarté', () => {
  it('houle longue (≥ 12 s) sur fond de 10 m → indice dégradé', () => {
    const hs = series(N, () => swell(1.5, 13));
    const r = clarityIndex(hs, spot, undefined, at(hs));
    expect(r.level).toBe('turbid');
    expect(r.reasons[0].messageKey).toBe('clarity.r.swell_now');
    expect(r.reasons[0].params).toMatchObject({ height: 1.5, period: 13, depth: 10 });
    expect(r.confidence).toBe('high');
    expect(r.computed).toBe(true);
  });

  it('mer de vent courte (6 s) de même hauteur → indice moins dégradé', () => {
    const long = series(N, () => swell(1.5, 13));
    const short = series(N, () => windSea(1.5, 6));
    const a = clarityIndex(long, spot, undefined, at(long));
    const b = clarityIndex(short, spot, undefined, at(short));
    expect(b.score!).toBeGreaterThan(a.score! + 20);
    expect(b.level).not.toBe('good');
  });

  it('mer calme sur 72 h → Bonne', () => {
    const hs = series(N, () => swell(0.4, 8));
    const r = clarityIndex(hs, spot, undefined, at(hs));
    expect(r.level).toBe('good');
    expect(r.reasons[0].messageKey).toBe('clarity.r.calm');
  });

  it('grosse houle 48 h avant puis mer calme → encore Moyenne ou Trouble', () => {
    // 24 h de houle de 2,5 m à 13 s, terminée 48 h avant le midi du jour 4, puis mer calme.
    const ref = N - 12;
    const hs = series(N, (i) => (i <= ref - 48 && i > ref - 72 ? swell(2.5, 13) : swell(0.3, 7)));
    const r = clarityIndex(hs, spot, undefined, hs[ref].ts);
    expect(['moderate', 'turbid']).toContain(r.level);
    expect(r.reasons[0].messageKey).toBe('clarity.r.swell_past');
    // Sans cette houle, l'eau serait claire.
    const calm = series(N, () => swell(0.3, 7));
    expect(clarityIndex(calm, spot, undefined, calm[ref].ts).level).toBe('good');
  });

  it('vent de terre contre vent de mer', () => {
    // Côte tournée vers l'ouest : vent d'ouest (270°) = vent de mer, vent d'est (90°) = vent de terre.
    const onshore = series(N, () => ({ ...swell(0.8, 9), windSpeed: 25, windDirection: 270, windGusts: 32 }));
    const offshore = series(N, () => ({ ...swell(0.8, 9), windSpeed: 15, windDirection: 90, windGusts: 22 }));
    const a = clarityIndex(onshore, spot, undefined, at(onshore));
    const b = clarityIndex(offshore, spot, undefined, at(offshore));
    expect(b.score!).toBeGreaterThan(a.score!);
    expect(a.reasons.map((x) => x.key)).toContain('wind_onshore');
    expect(b.reasons.map((x) => x.key)).toContain('wind_offshore');
    // Orientation inconnue : effet mer/terre ignoré et signalé.
    const c = clarityIndex(onshore, { depthM: 10 }, undefined, at(onshore));
    expect(c.reasons.map((x) => x.key)).not.toContain('wind_onshore');
    expect(c.notes.map((x) => x.key)).toContain('orientation_unknown');
  });

  it('pluie forte près d’un oued → plus trouble ; type de fond pris en compte', () => {
    const rainy = series(N, (i) => ({ ...swell(0.5, 8), precipitation: i > 40 && i < 60 ? 2 : 0 }));
    const dry = clarityIndex(rainy, spot, undefined, at(rainy));
    const river = clarityIndex(rainy, { ...spot, nearRiver: true }, undefined, at(rainy));
    expect(river.score!).toBeLessThan(dry.score!);
    expect(river.reasons.map((x) => x.key)).toContain('rain');
    const sea = series(N, () => swell(1.0, 10));
    const sand = clarityIndex(sea, { ...spot, placeType: 'beach' }, undefined, at(sea));
    const rock = clarityIndex(sea, { ...spot, placeType: 'rocks' }, undefined, at(sea));
    expect(rock.score!).toBeGreaterThan(sand.score!);
  });

  it('données manquantes → unavailable', () => {
    const noPeriod = series(N, () => ({ waveHeight: 1.2 }));
    const r = clarityIndex(noPeriod, spot, undefined, at(noPeriod));
    expect(r).toMatchObject({ level: 'unavailable', score: null, confidence: 'low', reasons: [] });
    expect(clarityIndex([], spot).level).toBe('unavailable');
  });

  it('profondeur ou orientation inconnue → confiance réduite', () => {
    const hs = series(N, () => swell(0.8, 9));
    expect(clarityIndex(hs, spot, undefined, at(hs)).confidence).toBe('high');
    const noDepth = clarityIndex(hs, { shoreFacingDeg: 270 }, undefined, at(hs), { userDepthM: 15 });
    expect(noDepth.confidence).toBe('medium');
    expect(noDepth.depthM).toBe(15);
    expect(noDepth.notes[0]).toMatchObject({ key: 'depth_unknown', params: { depth: 15 } });
    expect(clarityIndex(hs, {}, undefined, at(hs)).confidence).toBe('low');
    // Historique < 72 h (début de série) → confiance réduite aussi.
    const short = clarityIndex(hs, spot, undefined, hs[12].ts);
    expect(short.confidence).toBe('medium');
    expect(short.notes.map((x) => x.key)).toContain('history_short');
  });

  it('ne donne jamais de visibilité en mètres', () => {
    const hs = series(N, () => swell(0.8, 9));
    const r = clarityIndex(hs, spot, undefined, at(hs)) as unknown as Record<string, unknown>;
    expect(Object.keys(r).some((k) => /visib/i.test(k))).toBe(false);
  });
});

describe('indice par jour de prévision', () => {
  it('calcule chaque jour à partir d’aujourd’hui et s’arrête avec la prévision de vagues', () => {
    // 3 jours d'historique + 5 jours de prévision, vagues disponibles seulement sur 7 jours.
    const hs = series(8 * 24, (i) => (i < 7 * 24 ? swell(i >= 96 && i < 120 ? 2 : 0.4, i >= 96 && i < 120 ? 14 : 8) : {}));
    const days = clarityDays(hs, spot, undefined, hs[72 + 9].ts);
    expect(days.map((d) => d.date)).toEqual(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23']);
    expect(days[0].level).toBe('good');
    expect(days[1].level).toBe('turbid'); // jour de la houle
    expect(days[2].level).not.toBe('good'); // le lendemain, l'eau reste trouble
    expect(days[0].confidence).toBe('high');
  });
});
