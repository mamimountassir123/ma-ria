import { describe, expect, it } from 'vitest';
import { feedingNow } from '../src/feeding.ts';
import type { SolunarPeriod } from '../src/astro.ts';

const H = 3600000;
const p = (type: 'major' | 'minor', start: number, end: number): SolunarPeriod => ({ type, start: start * H, end: end * H, center: ((start + end) / 2) * H, cause: 'moonrise' });

describe('feedingNow (carte « Meilleur moment »)', () => {
  const day = [p('minor', 6, 7), p('major', 11, 13), p('minor', 18, 19), p('major', 23, 25)];
  it('finds the next period and skips finished ones', () => {
    const r = feedingNow(day, 8 * H);
    expect(r.current).toBeNull();
    expect(r.next?.start).toBe(11 * H);
    expect(r.upcoming.map((x) => x.start / H)).toEqual([11, 18, 23]);
  });
  it('reports the current period, the major one when two overlap', () => {
    const r = feedingNow([...day, p('minor', 12, 13)], 12.5 * H);
    expect(r.current?.type).toBe('major');
    expect(r.next?.start).toBe(18 * H);
  });
  it('nothing left at the end of the day', () => {
    expect(feedingNow(day.slice(0, 3), 20 * H)).toEqual({ current: null, next: null, upcoming: [] });
  });
});
