import { describe, expect, it } from 'vitest';
import { apneaConditions } from '../src/apnea_conditions.ts';
import { assessSafety } from '../src/safety.ts';
import { synthForecast } from './fixtures.ts';

const calm = { start: '2026-06-21', hours: 24, wave: () => 0.3, swellPeriod: () => 6, wind: () => 8, current: () => 0.3, sst: () => 19, code: () => 1 };

describe('apnea / spearfishing conditions', () => {
  it('takes the level from the safety engine (diving vs spearfishing thresholds)', () => {
    const f = synthForecast(calm);
    for (const mode of ['freediving', 'spearfishing'] as const) {
      const c = apneaConditions(f.hours, 3, mode);
      expect(c.level).toBe(assessSafety(f.hours, 3, mode === 'spearfishing' ? 'spearfishing' : 'diving').level);
      expect(c.level).toBe('low');
    }
  });
  it('calm wind and sunshine never hide a big swell', () => {
    const f = synthForecast({ ...calm, wave: () => 2.2, swellPeriod: () => 14, wind: () => 3, code: () => 0 });
    const c = apneaConditions(f.hours, 3, 'spearfishing');
    expect(['high', 'very_high']).toContain(c.level);
    expect(c.rows.find((r) => r.param === 'waves')!.status).toBe('danger');
    expect(c.rows.find((r) => r.param === 'wind')!.status).toBe('ok');
  });
  it('is never "low" when waves or wind are missing', () => {
    for (const o of [{ wave: () => null }, { wind: () => null }]) {
      const c = apneaConditions(synthForecast({ ...calm, ...o }).hours, 3, 'freediving');
      expect(c.level).toBe('unknown');
      expect(c.missingEssential).toBe(true);
    }
  });
  it('a missing value keeps a high risk high', () => {
    const c = apneaConditions(synthForecast({ ...calm, wave: () => null, wind: () => 60 }).hours, 3, 'freediving');
    expect(['high', 'very_high']).toContain(c.level);
  });
  it('underwater current is always unavailable; thunderstorm marks the weather row', () => {
    const c = apneaConditions(synthForecast({ ...calm, code: () => 95 }).hours, 3, 'freediving');
    const under = c.rows.find((r) => r.param === 'current_underwater')!;
    expect(under).toEqual({ param: 'current_underwater', value: null, extra: null, status: 'unavailable' });
    expect(c.rows.find((r) => r.param === 'weather')!.status).toBe('danger');
    expect(c.level).toBe('very_high');
  });
  it('water temperature is never shown as "safe" (no threshold)', () => {
    const c = apneaConditions(synthForecast({ ...calm, sst: () => 12 }).hours, 3, 'freediving');
    expect(c.rows.find((r) => r.param === 'water_temp')!.status).toBe('info');
  });
  it('reports a coming deterioration even when every row is still calm', () => {
    const c = apneaConditions(synthForecast({ ...calm, wave: (i) => (i >= 5 ? 1.5 : 0.3) }).hours, 3, 'spearfishing');
    expect(c.deterioratesInHours).not.toBeNull();
    expect(c.level).not.toBe('low');
  });
  it('missing data keeps an explicit "moderate" instead of hiding it', () => {
    const c = apneaConditions(synthForecast({ ...calm, wave: () => null, wind: () => 25 }).hours, 3, 'freediving');
    expect(c.missingEssential).toBe(true);
    expect(['moderate', 'high', 'very_high']).toContain(c.level);
  });
  it('no data at all → unknown, no rows', () => {
    const c = apneaConditions([], 0, 'spearfishing');
    expect(c.level).toBe('unknown');
    expect(c.rows).toEqual([]);
  });
});
