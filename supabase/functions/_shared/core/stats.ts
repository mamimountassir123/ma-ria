import type { Technique } from './types.ts';

/** Personal logbook statistics (computed client-side on the user's own private data). */
export interface CatchRecord {
  id: string;
  caughtAt: string; // ISO
  speciesId: string | null;
  technique: Technique | null;
  sizeCm: number | null;
  weightKg: number | null;
  conditions?: { waveHeight?: number | null; windSpeed?: number | null; tideState?: string | null; seaTemp?: number | null } | null;
}

export interface LogbookStats {
  total: number;
  bySpecies: Record<string, number>;
  byTechnique: Record<string, number>;
  byMonth: number[]; // 12 buckets
  biggestCm: number | null;
  avgWaveOnCatch: number | null;
  byTide: Record<string, number>;
  byWaveBand: Record<'<0.5' | '0.5-1' | '1-1.5' | '>1.5', number>;
}

export function computeStats(list: CatchRecord[]): LogbookStats {
  const s: LogbookStats = {
    total: list.length, bySpecies: {}, byTechnique: {}, byMonth: Array(12).fill(0), biggestCm: null,
    avgWaveOnCatch: null, byTide: {}, byWaveBand: { '<0.5': 0, '0.5-1': 0, '1-1.5': 0, '>1.5': 0 },
  };
  const waves: number[] = [];
  for (const c of list) {
    const sp = c.speciesId ?? 'unknown';
    s.bySpecies[sp] = (s.bySpecies[sp] ?? 0) + 1;
    const te = c.technique ?? 'unknown';
    s.byTechnique[te] = (s.byTechnique[te] ?? 0) + 1;
    const m = new Date(c.caughtAt).getUTCMonth();
    if (!Number.isNaN(m)) s.byMonth[m]++;
    if (c.sizeCm !== null && (s.biggestCm === null || c.sizeCm > s.biggestCm)) s.biggestCm = c.sizeCm;
    const w = c.conditions?.waveHeight;
    if (w !== null && w !== undefined) {
      waves.push(w);
      s.byWaveBand[w < 0.5 ? '<0.5' : w < 1 ? '0.5-1' : w < 1.5 ? '1-1.5' : '>1.5']++;
    }
    const td = c.conditions?.tideState;
    if (td) s.byTide[td] = (s.byTide[td] ?? 0) + 1;
  }
  s.avgWaveOnCatch = waves.length ? Math.round((waves.reduce((a, b) => a + b, 0) / waves.length) * 100) / 100 : null;
  return s;
}
