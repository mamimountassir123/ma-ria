import { useCallback, useEffect, useState } from 'react';
import { fetchForecast, fetchGrid, type MarineForecast } from '@bhar/core';
import { getBackend } from './backend';

/**
 * Marine data access shared by all platforms:
 *  1) the BHAR backend edge function `marine-forecast` (server cache, same data for every client);
 *  2) if the backend is not configured or unreachable, Open-Meteo directly.
 * Errors are surfaced — never replaced by invented values.
 */
const memo = new Map<string, { at: number; data: MarineForecast }>();
const TTL = 20 * 60000;

/**
 * `days` > 7 (e.g. the 15-day table) is fetched directly from Open-Meteo: the server function
 * returns the standard 7 days. Sea data (waves, tide, currents) only exists for ~9 days; later
 * hours stay null (shown as "—"), weather goes to 16 days.
 */
/** `pastDays` (0..3) prepends past hours (water-clarity index: last 72 h of waves). */
export async function loadForecast(lat: number, lon: number, force = false, days = 7, pastDays = 0): Promise<MarineForecast> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)},${days},${pastDays}`;
  const hit = memo.get(key);
  if (!force && hit && Date.now() - hit.at < TTL) return hit.data;
  let data: MarineForecast | null = null;
  const url = days <= 7 ? getBackend().marineForecastUrl() : null;
  if (url) {
    try {
      const r = await fetch(`${url}?lat=${lat}&lon=${lon}${pastDays ? `&past_days=${pastDays}` : ''}`);
      if (r.ok) data = (await r.json()) as MarineForecast;
    } catch { /* fall back to direct */ }
  }
  if (!data) data = await fetchForecast({ lat, lon }, { ...(days > 7 ? { forecastDays: days } : {}), ...(pastDays ? { pastDays } : {}) });
  memo.set(key, { at: Date.now(), data });
  return data;
}

export function useForecast(lat: number, lon: number, days = 7, pastDays = 0) {
  const [data, setData] = useState<MarineForecast | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async (force = false) => {
    setLoading(true); setError(null);
    try { setData(await loadForecast(lat, lon, force, days, pastDays)); }
    catch (e) { setError((e as Error).message); setData(null); }
    finally { setLoading(false); }
  }, [lat, lon, days, pastDays]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, reload: () => load(true) };
}

let gridMemo: { at: number; data: MarineForecast[]; key: string } | null = null;
export async function loadGrid(points: { lat: number; lon: number }[]): Promise<MarineForecast[]> {
  const key = points.map((p) => `${p.lat},${p.lon}`).join('|');
  if (gridMemo && gridMemo.key === key && Date.now() - gridMemo.at < TTL) return gridMemo.data;
  const data = await fetchGrid(points);
  gridMemo = { at: Date.now(), data, key };
  return data;
}
