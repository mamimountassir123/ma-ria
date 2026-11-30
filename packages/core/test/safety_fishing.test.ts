import { describe, expect, it } from 'vitest';
import { assessSafety, swellPower } from '../src/safety.ts';
import { assessActivity, findWindows, TECHNIQUE_CRITERIA } from '../src/fishing.ts';
import { assessDiving } from '../src/diving.ts';
import { TECHNIQUES } from '../src/types.ts';
import { synthForecast } from './fixtures.ts';

const ctx = { lat: 34.05, lon: -6.83, utcOffsetSeconds: 3600 };

describe('safety engine', () => {
  it('calm sea = low risk for every activity', () => {
    const f = synthForecast({ hours: 24, wave: () => 0.4, wind: () => 10, gust: () => 15, swellPeriod: () => 8 });
    for (const a of [...TECHNIQUES, 'diving'] as const) expect(assessSafety(f.hours, 3, a).level).toBe('low');
  });
  it('long powerful swell is high risk for rock fishing even at moderate height', () => {
    const f = synthForecast({ hours: 24, wave: () => 0.9, swellPeriod: () => 15 });
    const s = assessSafety(f.hours, 3, 'rock_fishing');
    expect(['high', 'very_high']).toContain(s.level);
    expect(s.factors.some((x) => x.key === 'long_swell')).toBe(true);
    expect(s.computed).toBe(true);
  });
  it('big waves are very high risk', () => {
    const f = synthForecast({ hours: 24, wave: () => 3.2, swellPeriod: () => 11 });
    expect(assessSafety(f.hours, 0, 'shore').level).toBe('very_high');
  });
  it('thunderstorm and combination of factors escalate risk', () => {
    const f = synthForecast({ hours: 24, code: () => 95 });
    expect(assessSafety(f.hours, 0, 'boat').level).toBe('very_high');
    const g = synthForecast({ hours: 24, wave: () => 1.1, wind: () => 26, swellPeriod: () => 8 });
    const s = assessSafety(g.hours, 0, 'rock_fishing');
    expect(s.level).toBe('high');
    expect(s.factors.some((x) => x.key === 'combination')).toBe(true);
  });
  it('detects rapid deterioration', () => {
    const f = synthForecast({ hours: 24, wave: (i) => (i < 2 ? 0.4 : 1.2), swellPeriod: () => 8 });
    const s = assessSafety(f.hours, 0, 'shore');
    expect(s.factors.some((x) => x.key === 'deterioration')).toBe(true);
    expect(s.level).toBe('moderate');
  });
  it('returns unknown when wave & wind data are missing', () => {
    const f = synthForecast({ hours: 24, wave: () => null, wind: () => null, gust: () => null, swellPeriod: () => null });
    expect(assessSafety(f.hours, 0, 'shore').level).toBe('unknown');
  });
  it('strong current is a diving hazard but not for surfcasting', () => {
    const f = synthForecast({ hours: 24, current: () => 2.0, wave: () => 0.3 });
    expect(assessSafety(f.hours, 0, 'diving').level).toBe('high');
    expect(assessSafety(f.hours, 0, 'surfcasting').level).toBe('moderate');
  });
  it('swell power formula', () => {
    expect(swellPower(2, 10)).toBeCloseTo(19.6, 1);
    expect(swellPower(null, 10)).toBeNull();
  });
});

describe('fishing activity index', () => {
  it('every technique has its own criteria', () => {
    for (const t of TECHNIQUES) expect(TECHNIQUE_CRITERIA[t].length).toBeGreaterThan(4);
  });
  it('safety ALWAYS prevails over fish activity', () => {
    const f = synthForecast({ hours: 48, wave: () => 1.0, swellPeriod: () => 16, wind: () => 12 });
    for (let i = 0; i < 48; i++) {
      const a = assessActivity(f.hours, i, 'rock_fishing', { ...ctx, species: { id: 'x', seasonalPresence: true } });
      expect(a.recommendation).toBe('not_recommended');
    }
  });
  it('explains its result with factors and never claims certainty', () => {
    const f = synthForecast({ hours: 48 });
    const a = assessActivity(f.hours, 10, 'surfcasting', ctx);
    expect(a.factors.length).toBeGreaterThan(3);
    expect(a.factors.every((x) => x.messageKey.startsWith('fish.'))).toBe(true);
    expect(['low', 'moderate', 'favorable']).toContain(a.level);
  });
  it('insufficient data when waves or wind are missing', () => {
    const f = synthForecast({ hours: 24, wave: () => null });
    const a = assessActivity(f.hours, 5, 'shore', ctx);
    expect(a.level).toBe('insufficient_data');
    expect(a.score).toBeNull();
  });
  it('spearfishing prefers flat sea, surfcasting prefers some surf', () => {
    const flat = synthForecast({ hours: 24, wave: () => 0.2 });
    const surf = synthForecast({ hours: 24, wave: () => 1.0, swellPeriod: () => 8 });
    const sf = assessActivity(flat.hours, 8, 'spearfishing', ctx).score!;
    const ss = assessActivity(surf.hours, 8, 'spearfishing', ctx).score!;
    expect(sf).toBeGreaterThan(ss);
    const cf = assessActivity(flat.hours, 8, 'surfcasting', ctx).score!;
    const cs = assessActivity(surf.hours, 8, 'surfcasting', ctx).score!;
    expect(cs).toBeGreaterThan(cf);
  });
  it('seasonal absence (verified) lowers the score', () => {
    const f = synthForecast({ hours: 24 });
    const yes = assessActivity(f.hours, 8, 'shore', { ...ctx, species: { id: 'a', seasonalPresence: true } }).score!;
    const no = assessActivity(f.hours, 8, 'shore', { ...ctx, species: { id: 'a', seasonalPresence: false } }).score!;
    expect(yes).toBeGreaterThan(no);
  });
  it('windows only include low-risk favorable hours', () => {
    const f = synthForecast({ hours: 72, wave: () => 0.7, wind: () => 12, swellPeriod: () => 8, pressure: (i) => 1020 - i * 0.5 });
    const w = findWindows(f.hours, 'surfcasting', ctx, f.hours[0].ts);
    for (const win of w) {
      expect(win.hours).toBeGreaterThanOrEqual(2);
      expect(win.avgScore).toBeGreaterThanOrEqual(65);
    }
    const danger = synthForecast({ hours: 72, wave: () => 3, swellPeriod: () => 14 });
    expect(findWindows(danger.hours, 'surfcasting', ctx, danger.hours[0].ts)).toHaveLength(0);
  });
});

describe('diving', () => {
  it('never infers visibility', () => {
    const f = synthForecast({ hours: 5 });
    const d = assessDiving(f.hours, 0);
    expect(d.visibility).toEqual({ value: null, source: 'unavailable' });
    expect(d.wetsuitHintMm).toBe(7);
  });
});
