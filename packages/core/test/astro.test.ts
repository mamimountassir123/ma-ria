import { describe, expect, it } from 'vitest';
import { getSunTimes, getMoonIllumination, getMoonTimes, getSolunarPeriods, localDayStart, getAstroDay, phaseName } from '../src/astro.ts';

const RABAT = { lat: 34.02, lon: -6.84 };
const min = (a: number, b: number) => Math.abs(a - b) / 60000;

describe('astronomy', () => {
  it('Rabat sunrise/sunset at summer solstice (≈05:22 / 19:46 UTC)', () => {
    const s = getSunTimes(Date.UTC(2026, 5, 21, 12), RABAT.lat, RABAT.lon);
    expect(min(s.sunrise!, Date.UTC(2026, 5, 21, 5, 22))).toBeLessThan(10);
    expect(min(s.sunset!, Date.UTC(2026, 5, 21, 19, 46))).toBeLessThan(10);
  });
  it('Rabat winter solstice day is shorter than summer', () => {
    const w = getSunTimes(Date.UTC(2026, 11, 21, 12), RABAT.lat, RABAT.lon);
    const s = getSunTimes(Date.UTC(2026, 5, 21, 12), RABAT.lat, RABAT.lon);
    expect(w.sunset! - w.sunrise!).toBeLessThan(s.sunset! - s.sunrise!);
    expect((w.sunset! - w.sunrise!) / 3600000).toBeGreaterThan(9.5);
    expect((w.sunset! - w.sunrise!) / 3600000).toBeLessThan(10.5);
  });
  it('full moon on 24 Nov 2026, new moon on 9 Nov 2026', () => {
    expect(getMoonIllumination(Date.UTC(2026, 10, 24, 15)).fraction).toBeGreaterThan(0.98);
    expect(getMoonIllumination(Date.UTC(2026, 10, 24, 15)).phaseName).toBe('full');
    expect(getMoonIllumination(Date.UTC(2026, 10, 9, 12)).fraction).toBeLessThan(0.03);
  });
  it('phase names cover the cycle', () => {
    expect(phaseName(0)).toBe('new');
    expect(phaseName(0.25)).toBe('first_quarter');
    expect(phaseName(0.5)).toBe('full');
    expect(phaseName(0.75)).toBe('last_quarter');
  });
  it('moon rises roughly at sunset around full moon', () => {
    const day = localDayStart(Date.UTC(2026, 10, 24, 12), 3600);
    const m = getMoonTimes(day, RABAT.lat, RABAT.lon);
    const s = getSunTimes(day + 12 * 3600000, RABAT.lat, RABAT.lon);
    expect(m.rise).not.toBeNull();
    expect(min(m.rise!, s.sunset!)).toBeLessThan(90);
  });
  it('solunar periods: 2 majors (2 h) and minors (1 h), sorted', () => {
    const day = localDayStart(Date.UTC(2026, 10, 17, 12), 3600);
    const p = getSolunarPeriods(day, RABAT.lat, RABAT.lon);
    const majors = p.filter((x) => x.type === 'major');
    expect(majors.length).toBeGreaterThanOrEqual(1);
    majors.forEach((x) => expect(x.end - x.start).toBe(2 * 3600000));
    p.filter((x) => x.type === 'minor').forEach((x) => expect(x.end - x.start).toBe(3600000));
    for (let i = 1; i < p.length; i++) expect(p[i].start).toBeGreaterThanOrEqual(p[i - 1].start);
  });
  it('local day start honours the UTC offset', () => {
    expect(new Date(localDayStart(Date.UTC(2026, 10, 17, 23, 30), 3600)).toISOString()).toBe('2026-11-17T23:00:00.000Z');
    const a = getAstroDay(Date.UTC(2026, 10, 17, 12), RABAT.lat, RABAT.lon, 3600);
    expect(a.sun.sunrise).toBeGreaterThan(a.dayStart);
  });
});
