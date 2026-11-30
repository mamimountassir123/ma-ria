// GET /functions/v1/marine-forecast?lat=34.05&lon=-6.83   (or ?place=sale)   [&past_days=0..3]
// Returns the normalised 6-day hourly forecast (Open-Meteo marine + weather) with provenance.
// Server-side cache shared by Android, iOS and Web clients (protects the free API quota).
import { adminClient, cachedForecast, cors, json } from '../_shared/deps.ts';
import { placeById } from '../_shared/core/index.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const u = new URL(req.url);
    const place = u.searchParams.get('place');
    let lat = Number(u.searchParams.get('lat'));
    let lon = Number(u.searchParams.get('lon'));
    if (place) {
      const p = placeById(place);
      if (!p) return json({ error: 'unknown place' }, 400);
      lat = p.lat; lon = p.lon;
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return json({ error: 'invalid coordinates' }, 400);
    const pastDays = Number(u.searchParams.get('past_days') ?? 0);
    if (!Number.isInteger(pastDays) || pastDays < 0 || pastDays > 3) return json({ error: 'invalid past_days' }, 400);
    const f = await cachedForecast(adminClient(), lat, lon, 60, pastDays);
    return json(f, 200, { 'Cache-Control': 'public, max-age=600' });
  } catch (e) {
    // Never fabricate: report unavailability explicitly
    return json({ error: 'forecast_unavailable', detail: String((e as Error).message ?? e) }, 502);
  }
});
