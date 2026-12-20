import { useCallback, useEffect, useState } from 'react';
import { fetchForecast, fetchGrid, type MarineForecast } from '@bhar/core';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getBackend } from './backend';

/**
 * Marine data access shared by all platforms:
 *  1) the BHAR backend edge function `marine-forecast` (server cache, same data for every client);
 *  2) if the backend is not configured or unreachable, Open-Meteo directly.
 * Errors are surfaced — never replaced by invented values.
 */
const memo = new Map<string, { at: number; data: MarineForecast }>();
const inflight = new Map<string, Promise<MarineForecast>>();
const TTL = 20 * 60000;
/** Au-delà, les prévisions gardées sur le téléphone ne sont plus montrées (trop vieilles). */
const MAX_STALE = 12 * 3600000;
const STORE_PREFIX = 'bhar:fc:';

/** Prévision gardée sur le téléphone (affichée tout de suite au lancement, puis mise à jour). */
async function readStored(key: string): Promise<{ at: number; data: MarineForecast } | null> {
  try {
    const v = await AsyncStorage.getItem(STORE_PREFIX + key);
    if (!v) return null;
    const x = JSON.parse(v) as { at: number; data: MarineForecast };
    return Date.now() - x.at < MAX_STALE ? x : null;
  } catch { return null; }
}
function writeStored(key: string, x: { at: number; data: MarineForecast }) {
  AsyncStorage.setItem(STORE_PREFIX + key, JSON.stringify(x)).catch(() => {});
}

/**
 * Une seule demande par lieu pour la semaine : toujours avec 3 jours d'historique (indice de clarté),
 * partagée par l'accueil, la plongée, la semaine, le guide… Les écrans qui ne veulent pas le passé
 * reçoivent la même réponse, coupée au début de la journée locale (comme Open-Meteo sans past_days).
 */
const fetchKey = (lat: number, lon: number, days: number) => `${lat.toFixed(2)},${lon.toFixed(2)},${days <= 7 ? 7 : days}`;
function trimPast(f: MarineForecast, pastDays: number): MarineForecast {
  if (pastDays >= 3) return f;
  const today = new Date(Date.now() + f.utcOffsetSeconds * 1000).toISOString().slice(0, 10);
  const from = new Date(Date.parse(today + 'T00:00:00Z') - pastDays * 86400000).toISOString().slice(0, 10);
  return { ...f, hours: f.hours.filter((h) => h.time.slice(0, 10) >= from) };
}

async function fetchFresh(lat: number, lon: number, days: number): Promise<MarineForecast> {
  const url = days <= 7 ? getBackend().marineForecastUrl() : null;
  if (url) {
    try {
      const r = await fetch(`${url}?lat=${lat}&lon=${lon}&past_days=3`);
      if (r.ok) return (await r.json()) as MarineForecast;
    } catch { /* fall back to direct */ }
  }
  return fetchForecast({ lat, lon }, days > 7 ? { forecastDays: days } : { pastDays: 3 });
}

/** `pastDays` (0..3) prepends past hours (water-clarity index: last 72 h of waves). */
export async function loadForecast(lat: number, lon: number, force = false, days = 7, pastDays = 0): Promise<MarineForecast> {
  const key = fetchKey(lat, lon, days);
  const hit = memo.get(key);
  if (!force && hit && Date.now() - hit.at < TTL) return trimPast(hit.data, pastDays);
  let p = inflight.get(key);
  if (!p) {
    p = fetchFresh(lat, lon, days).then((data) => {
      const x = { at: Date.now(), data };
      memo.set(key, x);
      writeStored(key, x);
      return data;
    }).finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return trimPast(await p, pastDays);
}

/** Dernière prévision connue (mémoire puis téléphone), même ancienne, ou null. */
async function lastKnown(lat: number, lon: number, days: number, pastDays: number): Promise<{ at: number; data: MarineForecast } | null> {
  const key = fetchKey(lat, lon, days);
  const x = memo.get(key) ?? (await readStored(key));
  if (!x) return null;
  if (!memo.has(key)) memo.set(key, x);
  return { at: x.at, data: trimPast(x.data, pastDays) };
}

/**
 * Prévisions d'un lieu, sans attente au lancement : la dernière prévision connue s'affiche tout de
 * suite, puis la nouvelle la remplace dès qu'elle arrive (si l'ancienne a plus de 20 min).
 * `loading` reste vrai pendant la mise à jour ; `updatedAt` dit de quand datent les données.
 */
export function useForecast(lat: number, lon: number, days = 7, pastDays = 0) {
  const [data, setData] = useState<MarineForecast | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async (force = false) => {
    setLoading(true); setError(null);
    let shown = false;
    if (!force) {
      const old = await lastKnown(lat, lon, days, pastDays);
      if (old) {
        setData(old.data); setUpdatedAt(old.at); shown = true;
        if (Date.now() - old.at < TTL) { setLoading(false); return; }
      }
    }
    try {
      setData(await loadForecast(lat, lon, force, days, pastDays));
      setUpdatedAt(Date.now());
    } catch (e) {
      // Hors ligne : on garde la dernière prévision affichée plutôt qu'un écran d'erreur.
      if (!shown) { setError((e as Error).message); setData(null); }
    } finally { setLoading(false); }
  }, [lat, lon, days, pastDays]);
  useEffect(() => { load(); }, [load]);
  return { data, error, loading, updatedAt, reload: () => load(true) };
}

let gridMemo: { at: number; data: MarineForecast[]; key: string } | null = null;
export async function loadGrid(points: { lat: number; lon: number }[]): Promise<MarineForecast[]> {
  const key = points.map((p) => `${p.lat},${p.lon}`).join('|');
  if (gridMemo && gridMemo.key === key && Date.now() - gridMemo.at < TTL) return gridMemo.data;
  const data = await fetchGrid(points);
  gridMemo = { at: Date.now(), data, key };
  return data;
}
