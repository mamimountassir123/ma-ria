// POST { question, lang, placeId? } → BHAR assistant answer built only from BHAR data.
import { adminClient, cachedForecast, cors, json, userClient } from '../_shared/deps.ts';
import { answer, type Lang } from '../_shared/core/index.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { question, lang = 'fr', placeId } = await req.json();
    if (typeof question !== 'string' || question.length > 500) return json({ error: 'invalid question' }, 400);
    const admin = adminClient();
    const user = userClient(req);
    const { data: cal } = await user.from('species_calendar').select('species_id, region_id, kind, months, verification, sources').eq('verification', 'verified');
    const res = await answer(question, (['fr', 'ar', 'en', 'dar'].includes(lang) ? lang : 'fr') as Lang, {
      defaultPlaceId: placeId,
      getForecast: (p) => cachedForecast(admin, p.lat, p.lon),
      calendar: (cal ?? []).map((c) => ({ speciesId: c.species_id, region: c.region_id, kind: c.kind, months: c.months, verification: c.verification, sources: c.sources })),
      recentObservations: async (p) => {
        // RLS applies (user client): only observations the caller may see; last 24 h, same region
        const { data } = await user.from('observations').select('body, observed_at, sea_state, profiles(username)')
          .eq('region_id', p.region).gte('observed_at', new Date(Date.now() - 86400000).toISOString()).order('observed_at', { ascending: false }).limit(3);
        type Row = { body: string | null; observed_at: string; sea_state: string | null; profiles: { username: string } | { username: string }[] | null };
        return ((data ?? []) as unknown as Row[]).map((o) => ({
          author: '@' + ((Array.isArray(o.profiles) ? o.profiles[0]?.username : o.profiles?.username) ?? '?'), createdAt: o.observed_at, text: [o.sea_state, o.body].filter(Boolean).join(' — '),
        }));
      },
    });
    return json(res);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
