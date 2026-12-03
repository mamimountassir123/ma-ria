import { describe, expect, it } from 'vitest';
import { daySummaries, deepWaterWavelength, slotIndicators, waveSteepness, weekComparison, weekSlots, WEEK_ACTIVITIES } from '../src/week.ts';
import { synthForecast } from './fixtures.ts';

/** TEST FIXTURES ONLY — synthetic Open-Meteo-shaped series (see fixtures.ts). */
const CTX = { lat: 34.02, lon: -6.84, utcOffsetSeconds: 3600 };

describe('7-day marine indicators (week.ts)', () => {
  it('computes wavelength and steepness from linear theory, never invents', () => {
    expect(deepWaterWavelength(10)).toBe(156); // 9.81·100 / 2π ≈ 156 m
    expect(deepWaterWavelength(null)).toBeNull();
    expect(waveSteepness(1.56, 10)).toBeCloseTo(0.01, 3);
    expect(waveSteepness(null, 10)).toBeNull();
    expect(waveSteepness(1, null)).toBeNull();
  });

  it('gives one calculation per hourly slot over 7 local days', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 24 * 9 });
    const now = f.hours[10].ts;
    const slots = weekSlots(f, now);
    const dates = new Set(slots.map((s) => s.time.slice(0, 10)));
    expect(dates.size).toBe(7);
    expect(slots.length).toBe(24 * 7);
    const s = slots[12];
    expect(s.waveEnergy).toBeCloseTo(0.49 * 0.6 * 0.6 * 9, 1);
    expect(s.subsurfaceCurrent).toBeNull();
    expect(s.currentSpeed).toBe(0.5);
  });

  it('confidence decreases with the forecast horizon', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 24 * 8 });
    const now = f.hours[0].ts;
    const slots = weekSlots(f, now);
    expect(slots.find((s) => s.leadHours === 6)!.confidence).toBe('high');
    expect(slots.find((s) => s.leadHours === 48)!.confidence).toBe('medium');
    expect(slots.find((s) => s.leadHours === 120)!.confidence).toBe('low');
  });

  it('missing wind or waves → insufficient data, never a low difficulty', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 48, wave: () => 0.3, wind: (i) => (i >= 24 ? null : 5) });
    const s = slotIndicators(f, 30, f.hours[0].ts);
    expect(s.insufficient).toBe(true);
    for (const a of WEEK_ACTIVITIES) expect(s.difficulty[a]).toBe('unknown');
    const ok = slotIndicators(f, 5, f.hours[0].ts);
    expect(ok.insufficient).toBe(false);
    expect(ok.difficulty.boat).toBe('low');
  });

  it('a danger stays visible even when some data is missing', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 24, wave: () => 3.5, wind: () => null });
    const s = slotIndicators(f, 5, f.hours[0].ts);
    expect(['high', 'very_high']).toContain(s.difficulty.boat);
  });

  it('daily summaries and weekly comparison follow the safety engine', () => {
    // calm first 3 days, rough day 4, calm again, wind missing on day 6
    const f = synthForecast({
      start: '2026-06-21', hours: 24 * 7,
      wave: (i) => (i >= 72 && i < 96 ? 3 : 0.4),
      wind: (i) => (i >= 120 && i < 144 ? null : 8),
    });
    const now = f.hours[0].ts;
    const slots = weekSlots(f, now);
    const days = daySummaries(f, 'shore', CTX, now, {}, slots);
    expect(days.length).toBe(7);
    expect(days[0].activities.boat.worst).toBe('low');
    expect(['high', 'very_high']).toContain(days[3].activities.boat.worst);
    expect(days[3].waveMax).toBe(3);
    expect(days[5].dataSlots).toBe(0);
    expect(days[5].activities.boat.best).toBeNull();
    expect(days[5].activities.boat.unknownSlots).toBe(24);
    expect(days[3].warnings.length).toBeGreaterThan(0);

    const cmp = weekComparison(slots, days, now);
    const boat = cmp.activities.boat;
    expect(boat.least.every((p) => p.level === 'low')).toBe(true);
    expect(boat.most.length).toBeGreaterThan(0);
    expect(boat.most[0].startTime.startsWith('2026-06-24')).toBe(true);
    expect(cmp.insufficient.length).toBe(1);
    expect(cmp.insufficient[0].hours).toBe(24);
    expect(cmp.trend.length).toBe(7);
  });
});
