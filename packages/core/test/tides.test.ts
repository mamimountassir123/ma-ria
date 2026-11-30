import { describe, expect, it } from 'vitest';
import { analyzeTide, detectTideEvents, dailyTideCurve } from '../src/tides.ts';
import { synthForecast } from './fixtures.ts';

describe('tides', () => {
  const f = synthForecast({ hours: 72, seaLevel: (i) => 1.2 * Math.sin((2 * Math.PI * (i - 1)) / 12.42) });
  it('detects alternating high/low waters of a semi-diurnal tide', () => {
    const ev = detectTideEvents(f.hours, f.utcOffsetSeconds);
    expect(ev.length).toBeGreaterThanOrEqual(10);
    for (let i = 1; i < ev.length; i++) expect(ev[i].type).not.toBe(ev[i - 1].type);
    // first high at i-1 = 12.42/4 → i ≈ 4.105 h
    const firstHigh = ev.find((e) => e.type === 'high')!;
    const expected = f.hours[0].ts + 4.105 * 3600000;
    expect(Math.abs(firstHigh.ts - expected)).toBeLessThan(15 * 60000);
    expect(firstHigh.height).toBeGreaterThan(1.1);
    expect(firstHigh.height).toBeLessThanOrEqual(1.21);
  });
  it('gives state, next event and range', () => {
    const now = f.hours[2].ts;
    const t = analyzeTide(f.hours, now, f.utcOffsetSeconds);
    expect(t.state).toBe('rising');
    expect(t.next?.type).toBe('high');
    expect(t.verticalDatum).toBe('MSL');
    const later = analyzeTide(f.hours, f.hours[8].ts, f.utcOffsetSeconds);
    expect(later.state).toBe('falling');
    expect(later.range).toBeGreaterThan(2.2);
  });
  it('returns unknown when sea level is missing', () => {
    const g = synthForecast({ hours: 48, seaLevel: () => null });
    const t = analyzeTide(g.hours, g.hours[0].ts);
    expect(t.state).toBe('unknown');
    expect(t.events).toHaveLength(0);
    expect(t.next).toBeNull();
  });
  it('daily curve keeps 24 hours of the local day', () => {
    expect(dailyTideCurve(f.hours, '2026-11-18')).toHaveLength(24);
  });
});
