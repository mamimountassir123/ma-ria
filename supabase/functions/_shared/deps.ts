// Shared helpers for BHAR edge functions (Deno, Supabase).
// Domain logic comes from @bhar/core, copied into ./core by `npm run sync:functions`
// (the CI checks that the copy is identical to packages/core/src).
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { fetchForecast, mergeForecast, type MarineForecast } from './core/index.ts';

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', ...extra } });

export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
}

/** Client acting as the calling user (RLS applies). */
export function userClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
}

const OM_KEY = () => Deno.env.get('OPEN_METEO_API_KEY') || undefined;

/** Cached forecast (forecast_cache table, server-only). Cell key rounded to ~0.05° (~5 km). */
/** `pastDays` (0..3) adds past hours: the water-clarity index needs the last 72 h of waves. */
export async function cachedForecast(db: SupabaseClient, lat: number, lon: number, ttlMinutes = 60, pastDays = 0): Promise<MarineForecast & { cached: boolean }> {
  const rl = Math.round(lat * 20) / 20;
  const ro = Math.round(lon * 20) / 20;
  const key = `om:${rl.toFixed(2)}:${ro.toFixed(2)}${pastDays ? `:p${pastDays}` : ''}`;
  const { data } = await db.from('forecast_cache').select('payload, expires_at').eq('key', key).maybeSingle();
  if (data && new Date(data.expires_at).getTime() > Date.now()) return { ...(data.payload as MarineForecast), cached: true };
  const f = await fetchForecast({ lat: rl, lon: ro }, { apiKey: OM_KEY(), pastDays });
  await db.from('forecast_cache').upsert({ key, lat: rl, lon: ro, payload: f, fetched_at: new Date().toISOString(), expires_at: new Date(Date.now() + ttlMinutes * 60000).toISOString() });
  return { ...f, cached: false };
}

export { mergeForecast };
