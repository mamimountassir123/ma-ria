import { describe, expect, it } from 'vitest';
import { diveDays } from '../src/diving.ts';
import { synthForecast } from './fixtures.ts';

const RABAT = { lat: 34.02, lon: -6.84 };

describe('dive planner (diveDays)', () => {
  it('finds daylight low-risk windows only, from the safety engine', () => {
    // day 1 calm all day; day 2 rough from 12h (waves 2 m > diving thresholds)
    const f = synthForecast({ start: '2026-06-21', hours: 48, wave: (i) => (i >= 36 ? 2 : 0.3), wind: () => 8, current: () => 0.3, sst: () => 19, seaLevel: (i) => Math.sin((i / 12.42) * 2 * Math.PI) });
    const days = diveDays(f.hours, f.utcOffsetSeconds, RABAT.lat, RABAT.lon, 0);
    expect(days.map((d) => d.date)).toEqual(['2026-06-21', '2026-06-22']);
    const [d1, d2] = days;
    expect(d1.worst).toBe('low');
    expect(d1.windows.length).toBe(1);
    // daylight only: Rabat sunrise ≈ 05:22 UTC → first full daylight hour is 06h
    expect(Number(d1.windows[0].start.slice(11, 13))).toBeGreaterThanOrEqual(5);
    expect(Number(d1.windows[0].end.slice(11, 13))).toBeLessThanOrEqual(20);
    expect(d2.windows.every((w) => Number(w.end.slice(11, 13)) <= 12)).toBe(true);
    expect(['high', 'very_high']).toContain(d2.worst);
    expect(d1.seaTempMin).toBe(19);
    expect(d1.tideTurns.length).toBeGreaterThan(0);
  });
  it('never counts hours without data as safe', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 24, wave: () => null, wind: () => null });
    const [d] = diveDays(f.hours, f.utcOffsetSeconds, RABAT.lat, RABAT.lon, 0);
    expect(d.windows).toEqual([]);
    expect(d.worst).toBe('unknown');
  });
});
