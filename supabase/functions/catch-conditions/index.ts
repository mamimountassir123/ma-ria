// POST { lat, lon, caughtAt } → model-reconstructed conditions at the catch time (only called with user consent).
// The result is explicitly labelled as MODEL data, never as a measurement.
import { cors, json } from '../_shared/deps.ts';
import { buildHistoricalUrls, mergeForecast, analyzeTide, type OpenMeteoRaw } from '../_shared/core/index.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { lat, lon, caughtAt } = await req.json();
    const t = new Date(caughtAt);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Number.isNaN(t.getTime())) return json({ error: 'invalid input' }, 400);
    // Use a coarse cell (privacy: the exact spot is not sent to third parties)
    const p = { lat: Math.round(lat * 20) / 20, lon: Math.round(lon * 20) / 20 };
    const local = new Date(t.getTime() + 3600000).toISOString().slice(0, 10);
    const urls = buildHistoricalUrls(p, local, { apiKey: Deno.env.get('OPEN_METEO_API_KEY') || undefined });
    const get = async (u: string) => { const r = await fetch(u); return r.ok ? (await r.json()) as OpenMeteoRaw : null; };
    const [m, w] = await Promise.all([get(urls.marine), get(urls.weather)]);
    if (!m && !w) return json({ error: 'historical_unavailable' }, 502);
    const f = mergeForecast(m, w);
    let best = 0;
    f.hours.forEach((h, i) => { if (Math.abs(h.ts - t.getTime()) < Math.abs(f.hours[best].ts - t.getTime())) best = i; });
    const h = f.hours[best];
    const tide = analyzeTide(f.hours, t.getTime(), f.utcOffsetSeconds);
    return json({
      kind: 'model_reconstruction',
      at: h?.time ?? null,
      cell: p,
      waveHeight: h?.waveHeight ?? null, swellPeriod: h?.swellPeriod ?? null, swellDirection: h?.swellDirection ?? null,
      windSpeed: h?.windSpeed ?? null, windGusts: h?.windGusts ?? null, windDirection: h?.windDirection ?? null,
      seaTemp: h?.seaTemp ?? null, pressure: h?.pressure ?? null, seaLevel: h?.seaLevel ?? null, tideState: tide.state,
      provenance: f.provenance,
    });
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
