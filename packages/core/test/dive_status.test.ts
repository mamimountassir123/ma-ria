import { describe, expect, it } from 'vitest';
import { diveConditions, diveDayViews, worstDiveConditions, DIVE_GREEN_MAX_PERIOD_S, DIVE_GREEN_MAX_WAVE_M } from '../src/diving.ts';
import type { HourlyPoint } from '../src/types.ts';
import { synthForecast } from './fixtures.ts';

/** Calm reference hour: every indicator quiet, waves 0.4 m at 6 s. */
const calm = (o: Partial<HourlyPoint> = {}): HourlyPoint => ({
  time: '2026-06-21T10:00', ts: Date.UTC(2026, 5, 21, 10),
  waveHeight: 0.4, waveDirection: 300, wavePeriod: 6, swellHeight: 0.4, swellDirection: 300, swellPeriod: 6,
  windWaveHeight: 0.1, windWavePeriod: 3, seaLevel: 0, currentVelocity: 0.3, currentDirection: 200, seaTemp: 19,
  windSpeed: 8, windDirection: 330, windGusts: 14, pressure: 1018, weatherCode: 1, airTemp: 22, precipitation: 0, visibility: null,
  ...o,
});
const one = (o: Partial<HourlyPoint> = {}, clarity: Parameters<typeof diveConditions>[2] = null) => diveConditions([calm(o)], 0, clarity);

describe('dive status — green rule (waves < 0.7 m AND period < 8 s)', () => {
  it('green only when both are under the limits and the safety engine is low', () => {
    const c = one();
    expect(c.status).toBe('green');
    expect(c.difficulty).toBe(0);
    expect(c.blockers).toEqual([]);
  });

  it('wave height at or above 0.7 m is never green', () => {
    expect(DIVE_GREEN_MAX_WAVE_M).toBe(0.7);
    expect(one({ waveHeight: 0.69, swellHeight: 0.69 }).status).toBe('green');
    const c = one({ waveHeight: 0.7, swellHeight: 0.5 });
    expect(c.status).toBe('orange');
    expect(c.blockers).toContain('wave');
  });

  it('period at or above 8 s is never green, even with tiny waves', () => {
    expect(DIVE_GREEN_MAX_PERIOD_S).toBe(8);
    expect(one({ wavePeriod: 7.9, swellPeriod: 7.9 }).status).toBe('green');
    const c = one({ waveHeight: 0.2, swellHeight: 0.2, wavePeriod: 6, swellPeriod: 8 });
    expect(c.status).toBe('orange');
    expect(c.blockers).toEqual(['period']);
  });

  it('keeps the least favourable of total sea and swell', () => {
    const c = one({ waveHeight: 0.4, swellHeight: 0.75, wavePeriod: 5, swellPeriod: 11 });
    expect(c.waveHeight).toBe(0.75);
    expect(c.period).toBe(11);
    expect(c.status).not.toBe('green');
  });

  it('missing height or period is never green', () => {
    expect(one({ swellPeriod: null, wavePeriod: null }).status).toBe('orange');
    expect(one({ swellPeriod: null, wavePeriod: null }).blockers).toContain('period_missing');
    // no wave data at all → the safety engine itself says unknown (grey), never green
    const c = one({ waveHeight: null, swellHeight: null });
    expect(c.status).toBe('unknown');
    expect(c.difficulty).toBeNull();
  });
});

describe('dive status — other indicators still count', () => {
  it('moderate wind keeps calm small waves orange', () => {
    const c = one({ windSpeed: 24 }); // diving wind band: moderate from 20 km/h
    expect(c.safety.level).toBe('moderate');
    expect(c.status).toBe('orange');
    expect(c.blockers).toEqual(['safety']);
  });

  it('a current over the diving threshold blocks green', () => {
    expect(one({ currentVelocity: 1.2 }).status).toBe('orange');
  });

  it('a thunderstorm turns it red whatever the waves', () => {
    const c = one({ weatherCode: 95 });
    expect(c.status).toBe('red');
    expect(c.difficulty).toBe(3);
  });

  it('strong wind gives red according to the existing safety thresholds', () => {
    const high = one({ windSpeed: 32 });
    expect(high.safety.level).toBe('high');
    expect(high.status).toBe('red');
    expect(high.difficulty).toBe(2);
    const vh = one({ windSpeed: 45 });
    expect(vh.safety.level).toBe('very_high');
    expect(vh.difficulty).toBe(3);
  });

  it('big waves go orange then red following the diving bands', () => {
    expect(one({ waveHeight: 0.9, swellHeight: 0.9 }).status).toBe('orange'); // moderate band
    expect(one({ waveHeight: 1.3, swellHeight: 1.3 }).status).toBe('red'); // high band
  });

  it('turbid water only blocks green: never worse than orange, safety level unchanged', () => {
    const c = one({}, 'turbid');
    expect(c.status).toBe('orange');
    expect(c.blockers).toEqual(['clarity']);
    expect(c.safety.level).toBe('low');
    expect(one({}, 'moderate').status).toBe('green');
    expect(one({ windSpeed: 32 }, 'turbid').status).toBe('red');
  });

  it('worst of several hours: red > orange > unknown > green', () => {
    const g = one(), o = one({ windSpeed: 24 }), r = one({ windSpeed: 32 }), u = one({ waveHeight: null, swellHeight: null });
    expect(worstDiveConditions([g, o, g])?.status).toBe('orange');
    expect(worstDiveConditions([g, u])?.status).toBe('unknown');
    expect(worstDiveConditions([o, r, g])?.status).toBe('red');
    expect(worstDiveConditions([])).toBeNull();
  });
});

describe('dive day views (day selector)', () => {
  const RABAT = { lat: 34.02, lon: -6.84 };
  it('today = current hour, other days = worst daylight hour, values shown at 12:00', () => {
    // day 1 calm short waves; day 2 calm except a 15 h gust of wind (afternoon)
    const f = synthForecast({
      start: '2026-06-21', hours: 72, wave: () => 0.4, swellPeriod: () => 6, wind: (i) => (i === 24 + 15 ? 33 : 8), gust: () => 15, current: () => 0.3,
    });
    const now = f.hours[9].ts + 60000; // 21/06 at 09:01 local
    const v = diveDayViews(f.hours, f.utcOffsetSeconds, RABAT.lat, RABAT.lon, {}, now);
    expect(v[0].isToday).toBe(true);
    expect(v[0].hourIndex).toBe(9);
    expect(v[0].conditions.status).toBe('green');
    expect(v[1].date).toBe('2026-06-22');
    expect(f.hours[v[1].hourIndex].time.slice(11, 13)).toBe('12');
    expect(v[1].conditions.status).toBe('red');
    expect(v[2].conditions.status).toBe('green');
  });

  it('turbid estimate for one day blocks green that day only', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 48, wave: () => 0.4, swellPeriod: () => 6, wind: () => 8, gust: () => 15, current: () => 0.3 });
    const v = diveDayViews(f.hours, f.utcOffsetSeconds, RABAT.lat, RABAT.lon, { '2026-06-22': 'turbid' }, f.hours[9].ts);
    expect(v.map((d) => d.conditions.status)).toEqual(['green', 'orange']);
  });

  it('default fixture swell (9 s) is never green', () => {
    const f = synthForecast({ start: '2026-06-21', hours: 24, wave: () => 0.3, wind: () => 8, gust: () => 15, current: () => 0.3 });
    const [d] = diveDayViews(f.hours, f.utcOffsetSeconds, RABAT.lat, RABAT.lon, {}, f.hours[9].ts);
    expect(d.conditions.status).toBe('orange');
    expect(d.conditions.blockers).toContain('period');
  });
});
