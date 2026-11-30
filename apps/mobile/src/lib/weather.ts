import { useCallback, useEffect, useState } from 'react';
import { fetchLandWeather, type LandWeather } from '@bhar/core';

/** Météo générale (Open-Meteo Forecast, en direct). Erreurs affichées, jamais remplacées par des valeurs inventées. */
const memo = new Map<string, { at: number; data: LandWeather }>();
const TTL = 20 * 60000;

export async function loadWeather(lat: number, lon: number, force = false): Promise<LandWeather> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const hit = memo.get(key);
  if (!force && hit && Date.now() - hit.at < TTL) return hit.data;
  const data = await fetchLandWeather({ lat, lon });
  memo.set(key, { at: Date.now(), data });
  return data;
}

export function useWeather(lat: number, lon: number) {
  const [data, setData] = useState<LandWeather | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async (force = false) => {
    setLoading(true); setError(null);
    try { setData(await loadWeather(lat, lon, force)); }
    catch (e) { setError((e as Error).message); setData(null); }
    finally { setLoading(false); }
  }, [lat, lon]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: () => load(true) };
}
