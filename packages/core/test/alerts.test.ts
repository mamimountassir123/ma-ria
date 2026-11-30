import { describe, expect, it } from 'vitest';
import { evaluateRule, buildNotification, isQuietTime, confidenceForLead, type AlertRule } from '../src/alerts.ts';
import { synthForecast } from './fixtures.ts';

const base: AlertRule = { id: 'r1', kind: 'safety', locationName: 'Salé', lat: 34.05, lon: -6.83, enabled: true, daysAhead: 3 };

describe('alerts', () => {
  const f = synthForecast({ hours: 72, wave: (i) => (i >= 20 && i < 26 ? 1.1 : i >= 40 && i < 44 ? 0.5 : 0.8), swellPeriod: () => 8 });
  const now = f.hours[0].ts;

  it('triggers when waves go ABOVE 0.9 m and BELOW 0.7 m (user thresholds)', () => {
    const m = evaluateRule(f, { ...base, waveMax: 0.9, waveMin: 0.7, technique: 'surfcasting' }, now);
    const above = m.filter((x) => x.reason === 'threshold_above');
    const below = m.filter((x) => x.reason === 'threshold_below');
    expect(above[0].startTs).toBe(f.hours[20].ts);
    expect(above[0].maxWave).toBe(1.1);
    expect(below[0].startTs).toBe(f.hours[40].ts);
    expect(new Set(m.map((x) => x.dedupKey)).size).toBe(m.length);
  });

  it('disabled rules never trigger', () => {
    expect(evaluateRule(f, { ...base, waveMax: 0.9, enabled: false }, now)).toHaveLength(0);
  });

  it('preference alerts respect the time window and are never sent in high risk', () => {
    const pref: AlertRule = { ...base, kind: 'preference', waveMax: 0.9, windMax: 20, windowStartHour: 5, windowEndHour: 10, technique: 'shore' };
    const m = evaluateRule(f, pref, now);
    expect(m.length).toBeGreaterThan(0);
    for (const x of m) {
      const h = Number(x.startTime.slice(11, 13));
      expect(h).toBeGreaterThanOrEqual(5);
      expect(h).toBeLessThan(10);
    }
    const danger = synthForecast({ hours: 48, wave: () => 0.8, swellPeriod: () => 16 });
    expect(evaluateRule(danger, { ...pref, technique: 'rock_fishing' }, danger.hours[0].ts)).toHaveLength(0);
  });

  it('notification text contains place, date/time, source and confidence (fr & ar)', () => {
    const m = evaluateRule(f, { ...base, waveMax: 0.9 }, now)[0];
    const fr = buildNotification({ ...base }, m, 'fr');
    expect(fr.body).toContain('Salé');
    expect(fr.body).toMatch(/\d{2}:\d{2}/);
    expect(fr.body).toContain('Open-Meteo');
    expect(fr.body).toMatch(/confiance/);
    const ar = buildNotification({ ...base, locationName: 'سلا' }, m, 'ar');
    expect(ar.body).toContain('سلا');
    expect(ar.body).toContain('ثقة');
  });

  it('quiet hours, including overnight ranges', () => {
    const r = { quietStartHour: 22, quietEndHour: 7 };
    expect(isQuietTime(r, Date.UTC(2026, 10, 17, 22, 30), 3600)).toBe(true); // 23:30 local
    expect(isQuietTime(r, Date.UTC(2026, 10, 17, 8), 3600)).toBe(false); // 09:00 local
    expect(isQuietTime({ quietStartHour: null, quietEndHour: null }, 0, 0)).toBe(false);
  });

  it('confidence decreases with lead time', () => {
    expect(confidenceForLead(5)).toBe('high');
    expect(confidenceForLead(48)).toBe('medium');
    expect(confidenceForLead(120)).toBe('low');
  });
});
