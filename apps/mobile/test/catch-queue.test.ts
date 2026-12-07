import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
  },
}));

import { enqueue, flushQueue, isNetworkError, mergeCatches, readQueue } from '../src/lib/catchQueue';
import type { CatchEntry } from '../src/lib/backend/types';

const entry = (id: string, at: string): CatchEntry => ({
  id, caught_at: at, species_id: 'loup', technique: null, size_cm: null, weight_kg: null, bait: null,
  lat: null, lon: null, notes: null, photo_paths: [], conditions_observed: null, conditions_model: null, model_consent: false,
});

describe('offline logbook queue', () => {
  beforeEach(() => store.clear());

  it('recognises network errors only', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isNetworkError(new Error('Network request failed'))).toBe(true);
    expect(isNetworkError(new Error('new row violates row-level security policy'))).toBe(false);
  });

  it('merges pending and server catches without duplicates, newest first', () => {
    const server = [entry('a', '2026-12-01T10:00:00Z')];
    const merged = mergeCatches(server, [{ ...entry('a', '2026-12-01T10:00:00Z'), pending: true }, { ...entry('b', '2026-12-05T08:00:00Z'), pending: true }]);
    expect(merged.map((c) => c.id)).toEqual(['b', 'a']);
    expect(merged[1].pending).toBeUndefined();
  });

  it('keeps the queue per account', async () => {
    await enqueue('u1', entry('x', '2026-12-01T00:00:00Z'));
    expect(await readQueue('u1')).toHaveLength(1);
    expect(await readQueue('u2')).toHaveLength(0);
  });

  it('sends pending catches with their phone id and empties the queue', async () => {
    await enqueue('u1', entry('x', '2026-12-01T00:00:00Z'));
    await enqueue('u1', entry('y', '2026-12-02T00:00:00Z'));
    const sent: string[] = [];
    const r = await flushQueue('u1', async (c) => { sent.push(c.id); });
    expect(r).toEqual({ sent: 2, error: null });
    expect(sent).toEqual(['x', 'y']);
    expect(await readQueue('u1')).toEqual([]);
  });

  it('stops on network error and keeps the rest for later', async () => {
    await enqueue('u1', entry('x', '2026-12-01T00:00:00Z'));
    await enqueue('u1', entry('y', '2026-12-02T00:00:00Z'));
    const r = await flushQueue('u1', async () => { throw new TypeError('Failed to fetch'); });
    expect(r).toEqual({ sent: 0, error: null });
    expect((await readQueue('u1')).map((c) => c.id)).toEqual(['x', 'y']);
  });

  it('reports a server refusal and keeps the catch', async () => {
    await enqueue('u1', entry('x', '2026-12-01T00:00:00Z'));
    const r = await flushQueue('u1', async () => { throw new Error('permission denied'); });
    expect(r.error?.message).toBe('permission denied');
    expect(await readQueue('u1')).toHaveLength(1);
  });
});
