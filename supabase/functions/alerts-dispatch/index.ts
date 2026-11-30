// Hourly job (pg_cron → POST). Evaluates every enabled alert rule against the cached forecast,
// stores in-app notifications (deduplicated) and sends Expo push notifications.
import { adminClient, cachedForecast, cors, json } from '../_shared/deps.ts';
import { buildNotification, evaluateRule, isQuietTime, type AlertRule, type Lang } from '../_shared/core/index.ts';

interface RuleRow {
  id: string; user_id: string; kind: 'preference' | 'safety'; location_name: string; lat: number; lon: number;
  technique: AlertRule['technique']; species_id: string | null; wave_max: number | null; wave_min: number | null; wind_max: number | null;
  tide: 'rising' | 'falling' | null; window_start_hour: number | null; window_end_hour: number | null; days_ahead: number;
  min_activity: 'moderate' | 'favorable' | null; quiet_start_hour: number | null; quiet_end_hour: number | null; enabled: boolean;
  profiles: { language: Lang } | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const secret = Deno.env.get('CRON_SECRET');
  const auth = req.headers.get('Authorization')?.replace('Bearer ', '') ?? req.headers.get('x-cron-secret');
  if (!secret || auth !== secret) return json({ error: 'forbidden' }, 403);

  const db = adminClient();
  const { data: settings } = await db.from('app_settings').select('value').eq('key', 'notifications').maybeSingle();
  const maxPerDay = (settings?.value as { maxPerUserPerDay?: number } | null)?.maxPerUserPerDay ?? 4;

  const { data: rules, error } = await db.from('alert_rules').select('*, profiles(language)').eq('enabled', true).limit(5000);
  if (error) return json({ error: error.message }, 500);

  const now = Date.now();
  const forecasts = new Map<string, Awaited<ReturnType<typeof cachedForecast>> | null>();
  const sentToday = new Map<string, number>();
  let created = 0, pushed = 0, skippedQuiet = 0, failedForecast = 0;

  for (const r of (rules ?? []) as RuleRow[]) {
    const cell = `${(Math.round(r.lat * 20) / 20).toFixed(2)}:${(Math.round(r.lon * 20) / 20).toFixed(2)}`;
    if (!forecasts.has(cell)) {
      try { forecasts.set(cell, await cachedForecast(db, r.lat, r.lon)); } catch { forecasts.set(cell, null); }
    }
    const f = forecasts.get(cell);
    if (!f) { failedForecast++; continue; } // no data → no alert (never invent)

    const rule: AlertRule = {
      id: r.id, kind: r.kind, locationName: r.location_name, lat: r.lat, lon: r.lon, technique: r.technique, speciesId: r.species_id,
      waveMax: r.wave_max, waveMin: r.wave_min, windMax: r.wind_max, tide: r.tide,
      windowStartHour: r.window_start_hour ?? undefined, windowEndHour: r.window_end_hour ?? undefined,
      daysAhead: r.days_ahead, minActivity: r.min_activity, quietStartHour: r.quiet_start_hour, quietEndHour: r.quiet_end_hour, enabled: r.enabled,
    };
    if (isQuietTime(rule, now, f.utcOffsetSeconds)) { skippedQuiet++; continue; } // retried next hour; dedup prevents repeats

    const matches = evaluateRule(f, rule, now).slice(0, 2); // at most the 2 nearest windows per run
    const lang: Lang = r.profiles?.language ?? 'fr';
    for (const m of matches) {
      if (!sentToday.has(r.user_id)) {
        const { count } = await db.from('notifications').select('id', { count: 'exact', head: true })
          .eq('user_id', r.user_id).gte('created_at', new Date(now - 86400000).toISOString()).like('kind', 'alert_%');
        sentToday.set(r.user_id, count ?? 0);
      }
      // Safety alerts are never throttled; preference alerts are capped per day.
      if (m.kind === 'preference' && sentToday.get(r.user_id)! >= maxPerDay) continue;
      const n = buildNotification(rule, m, lang);
      const { data: ins } = await db.from('notifications')
        .upsert({ user_id: r.user_id, kind: `alert_${m.kind}`, title: n.title, body: n.body, data: { ...n.data, lat: r.lat, lon: r.lon, place: r.location_name, source: 'Open-Meteo' }, dedup_key: m.dedupKey },
          { onConflict: 'user_id,dedup_key', ignoreDuplicates: true })
        .select('id');
      if (!ins?.length) continue; // already notified
      created++;
      sentToday.set(r.user_id, sentToday.get(r.user_id)! + 1);
      const { data: tokens } = await db.from('push_tokens').select('token').eq('user_id', r.user_id).neq('platform', 'web');
      if (tokens?.length) {
        const res = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(Deno.env.get('EXPO_ACCESS_TOKEN') ? { Authorization: `Bearer ${Deno.env.get('EXPO_ACCESS_TOKEN')}` } : {}) },
          body: JSON.stringify(tokens.map((t) => ({ to: t.token, title: n.title, body: n.body, data: { ...n.data, notificationId: ins[0].id }, sound: m.kind === 'safety' ? 'default' : null, priority: m.kind === 'safety' ? 'high' : 'default' }))),
        });
        if (res.ok) { pushed += tokens.length; await db.from('notifications').update({ push_sent_at: new Date().toISOString() }).eq('id', ins[0].id); }
      }
    }
  }
  return json({ rules: rules?.length ?? 0, created, pushed, skippedQuiet, failedForecast });
});
