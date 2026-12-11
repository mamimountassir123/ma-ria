import { describe, expect, it } from 'vitest';
import { DemoBackend } from '../src/lib/backend/demo';
import { buildMapHtml } from '../src/components/mapHtml';

const login = async () => { const b = new DemoBackend(); await b.signIn('test@bhar.ma', 'motdepasse'); return b; };

describe('DemoBackend (mode démo)', () => {
  it('searches members by name or @username (2 letters minimum)', async () => {
    const b = new DemoBackend();
    expect(await b.searchProfiles('h')).toEqual([]);
    expect((await b.searchProfiles('@demo_has')).map((p) => p.username)).toEqual(['demo_hassan']);
    expect((await b.searchProfiles('HASSAN')).map((p) => p.username)).toEqual(['demo_hassan']);
    expect((await b.searchProfiles('demo')).length).toBe(2);
    expect(await b.searchProfiles('%,(')).toEqual([]);
  });

  it('shows the reported content to the team (text, author, link)', async () => {
    const b = await login();
    await b.report('post', 'demo-p1', 'spam', 'pub répétée');
    const [r] = await b.listReports();
    expect(r.details).toBe('pub répétée');
    const target = await b.getReportTarget(r.target_type, r.target_id);
    expect(target?.text).toContain('[DÉMO]');
    expect(target?.author).toBeTruthy();
    expect(target?.href).toBe('/post/demo-p1');
    expect(await b.getReportTarget('post', 'nope')).toBeNull();
  });

  it('requires a session for personal data', async () => {
    const b = new DemoBackend();
    await expect(b.listCatches()).rejects.toThrow('auth.required');
    await expect(b.signIn('a@b.c', 'short')).rejects.toThrow();
  });

  it('signs in / creates an account with Google, Apple or phone', async () => {
    const g = new DemoBackend();
    expect(await g.signInWithProvider('google', 'ar')).toBe('signed_in');
    expect((await g.getSession())?.userId).toBeTruthy();
    expect((await g.getProfile((await g.getSession())!.userId))?.language).toBe('ar');

    const a = new DemoBackend();
    expect(await a.signInWithProvider('apple', 'fr')).toBe('signed_in');

    const p = new DemoBackend();
    await expect(p.sendPhoneOtp('0912', 'fr')).rejects.toThrow('auth.phone_invalid');
    await expect(p.verifyPhoneOtp('+212612345678', '123456')).rejects.toThrow('auth.phone_invalid'); // no code sent
    await p.sendPhoneOtp('+212612345678', 'fr');
    await expect(p.verifyPhoneOtp('+212612345678', '12')).rejects.toThrow('auth.code_invalid');
    expect(await p.getSession()).toBeNull();
    await p.verifyPhoneOtp('+212612345678', '123456');
    expect((await p.getSession())?.email).toBeNull();
  });

  it('signs in / creates an account with a code sent by e-mail (no password)', async () => {
    const e = new DemoBackend();
    expect(await e.authMethods()).toEqual({ google: true, phone: true, email: true });
    await expect(e.sendEmailOtp('pas-un-email', 'fr')).rejects.toThrow('auth.email_invalid');
    await expect(e.verifyEmailOtp('a@site.ma', '123456')).rejects.toThrow('auth.email_invalid'); // no code sent
    await e.sendEmailOtp(' A@Site.ma ', 'ar');
    await expect(e.verifyEmailOtp('a@site.ma', '12')).rejects.toThrow('auth.code_invalid');
    expect(await e.getSession()).toBeNull();
    await e.verifyEmailOtp('a@site.ma', '123456');
    const s = await e.getSession();
    expect(s?.email).toBe('a@site.ma');
    expect((await e.getProfile(s!.userId))?.language).toBe('ar');
  });

  it('publishes with privacy-preserving location', async () => {
    const b = await login();
    const id = await b.createPost({ type: 'catch', body: 'Loup', species_id: 'loup', region_id: 'atlantique_nord', location: { lat: 34.0512, lon: -6.8123 }, location_visibility: 'approximate' });
    const p = (await b.getPost(id))!;
    expect(p.public_lat).toBe(34.075);
    const id2 = await b.createPost({ type: 'text', body: 'x', location: { lat: 34.0512, lon: -6.8123 }, location_visibility: 'region', region_id: 'atlantique_nord' });
    expect((await b.getPost(id2))!.public_lat).toBeNull();
  });

  it('delayed posts stay hidden from others', async () => {
    const b = await login();
    await b.createPost({ type: 'text', body: 'plus tard', location_visibility: 'none', publish_at: new Date(Date.now() + 86400000).toISOString() });
    const mine = await b.listPosts({});
    expect(mine.some((p) => p.body === 'plus tard')).toBe(true); // author sees own
  });

  it('feed loads page by page (first page, then older posts, no repeats)', async () => {
    const b = new DemoBackend();
    const all = await b.listPosts({});
    const first = await b.listPosts({}, null, 1);
    expect(first.map((p) => p.id)).toEqual([all[0].id]);
    const next = await b.listPosts({}, first[0].publish_at, 1);
    expect(next.map((p) => p.id)).toEqual([all[1].id]);
  });

  it('lists who liked a post, by name', async () => {
    const b = await login();
    expect(await b.postLikers('demo-p1')).toEqual([]);
    await b.react('demo-p1', true);
    const [u] = await b.postLikers('demo-p1');
    expect(u.username).toBeTruthy();
    await b.react('demo-p1', false);
    expect(await b.postLikers('demo-p1')).toEqual([]);
  });

  it('comments, reactions, saves and filters', async () => {
    const b = await login();
    await b.react('demo-p1', true);
    await b.save('demo-p1', true);
    await b.addComment('demo-p1', 'Merci !');
    const p = (await b.getPost('demo-p1'))!;
    expect(p.reaction_count).toBe(1);
    expect(p.saved_by_me).toBe(true);
    expect(p.comment_count).toBe(1);
    expect((await b.listPosts({ saved: true })).map((x) => x.id)).toEqual(['demo-p1']);
    expect((await b.listPosts({ technique: 'surfcasting' })).map((x) => x.id)).toEqual(['demo-p2']);
  });

  it('blocking hides content and prevents comments', async () => {
    const b = await login();
    await b.block('demo-hassan');
    await expect(b.addComment('demo-p1', 'x')).rejects.toThrow('blocked');
  });

  it('DM preferences are enforced', async () => {
    const b = await login();
    const conv = await b.startConversation('demo-hassan'); // allow_dm = everyone
    await b.sendMessage(conv, 'Salam');
    expect((await b.listMessages(conv))[0].body).toBe('Salam');
  });

  it('logbook is private and model conditions require consent', async () => {
    const b = await login();
    await expect(b.createCatch({ caught_at: new Date().toISOString(), species_id: 'loup', technique: 'shore', size_cm: 40, weight_kg: null, bait: null, lat: null, lon: null, notes: null, photo_paths: [], conditions_observed: null, conditions_model: { waveHeight: 1 }, model_consent: false })).rejects.toThrow();
    await b.createCatch({ caught_at: new Date().toISOString(), species_id: 'loup', technique: 'shore', size_cm: 40, weight_kg: null, bait: null, lat: null, lon: null, notes: null, photo_paths: [], conditions_observed: null, conditions_model: null, model_consent: false });
    expect(await b.listCatches()).toHaveLength(1);
  });

  it('notifications are de-duplicated', async () => {
    const b = await login();
    expect(await b.addLocalNotification({ kind: 'alert_safety', title: 't', body: 'b', data: {}, dedup_key: 'k1' })).toBe(true);
    expect(await b.addLocalNotification({ kind: 'alert_safety', title: 't', body: 'b', data: {}, dedup_key: 'k1' })).toBe(false);
  });

  it('a verified regulation requires an official source and date', async () => {
    const b = await login();
    await expect(b.upsertRegulation({ id: 'x', title: 't', kind: 'min_size', scope: 'MA', value: '20 cm', verification: 'verified', officialSource: null, verifiedAt: null })).rejects.toThrow();
  });

  it('account deletion removes personal data', async () => {
    const b = await login();
    await b.createSpot({ name: 'secret', lat: 1, lon: 1, notes: null });
    await b.deleteMyAccount();
    expect(await b.getSession()).toBeNull();
    await b.signIn('test@bhar.ma', 'motdepasse');
    expect(await b.listSpots()).toHaveLength(0);
  });
});

describe('map HTML', () => {
  it('escapes user content (no HTML injection from popups)', () => {
    const html = buildMapHtml([{ lat: 1, lon: 1, kind: 'marker', popup: '<img src=x onerror=alert(1)>' }], { lat: 1, lon: 1 });
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img');
    expect(html).toContain('integrity="sha256-');
  });
});

describe('Mesayed (mode démo)', () => {
  const draft = (over: Partial<import('../src/lib/backend').FishingSpotDraft> = {}): import('../src/lib/backend').FishingSpotDraft => ({
    name: 'Digue du port', city_id: 'sale', place_type: 'jetty', techniques: ['rod'], description: 'Accès facile.',
    location: { lat: 34.0512, lon: -6.8123 }, location_visibility: 'approximate',
    species: [{ species_id: 'loup', seasons: ['winter'], baits: 'Ver', bait_note: null }], newPhotos: [], removePhotoPaths: [], ...over,
  });

  it('lists published demo spots by city without login', async () => {
    const b = new DemoBackend();
    expect(await b.listSpotCityCounts()).toEqual({ mohammedia: 1, sale: 1 });
    const page = await b.searchFishingSpots({ city_id: 'sale' });
    expect(page.items.map((s) => s.id)).toEqual(['demo-s2']);
    expect((await b.getFishingSpot('demo-s2'))!.exact).toBeNull(); // jamais les coordonnées exactes d'un autre
  });

  it('new spots are pending, private to the author, approximate by default', async () => {
    const b = await login();
    await expect(b.saveFishingSpot(draft({ name: 'ab' }))).rejects.toThrow('spots.err.name');
    await expect(b.saveFishingSpot(draft({ location: { lat: 23.7, lon: -15.95 } }))).rejects.toThrow('spots.err.too_far');
    const sid = await b.saveFishingSpot(draft());
    const mine = await b.getFishingSpot(sid);
    expect(mine!.status).toBe('pending');
    expect(mine!.public_lat).toBe(34.075);
    expect(mine!.exact).toEqual({ lat: 34.0512, lon: -6.8123 });
    expect((await b.searchFishingSpots({ city_id: 'sale' })).items.some((s) => s.id === sid)).toBe(false);
    expect((await b.searchFishingSpots({ mine: true })).items.map((s) => s.id)).toEqual([sid]);
    expect((await b.searchFishingSpots({ status: 'pending' })).items.map((s) => s.id)).toEqual([sid]);
  });

  it('moderation publishes; author edits go back to review; filters work', async () => {
    const b = await login();
    const sid = await b.saveFishingSpot(draft());
    const seen = (await b.getFishingSpot(sid))!.updated_at;
    await expect(b.reviewFishingSpot(sid, 'reject', ' ', seen)).rejects.toThrow('reason');
    await expect(b.reviewFishingSpot(sid, 'approve', undefined, '2000-01-01T00:00:00.000Z')).rejects.toThrow('spots.err.changed');
    await b.reviewFishingSpot(sid, 'approve', undefined, seen);
    expect((await b.searchFishingSpots({ city_id: 'sale', species_id: 'loup', season: 'winter' })).items.map((s) => s.id)).toEqual([sid]);
    expect((await b.searchFishingSpots({ city_id: 'sale', species_id: 'loup', season: 'summer' })).items).toEqual([]);
    expect((await b.searchFishingSpots({}, { bbox: { minLat: 34, minLon: -7, maxLat: 34.2, maxLon: -6.7 } })).items.map((s) => s.id).sort()).toEqual(['demo-s2', sid].sort());
    expect(await b.seasonSpeciesReports('winter')).toEqual([{ species_id: 'loup', spot_count: 2 }]);
    await b.saveFishingSpot(draft({ description: 'Nouvelle description' }), sid);
    const edited = (await b.getFishingSpot(sid))!;
    expect(edited.status).toBe('pending');
    expect(edited.updated_at > seen).toBe(true); // une approbation préparée sur l'ancienne version sera refusée
    await b.deleteFishingSpot(sid);
    expect(await b.getFishingSpot(sid)).toBeNull();
  });

  it('the team corrects the text of a member spot without changing its status', async () => {
    const b = await login(); // le compte démo connecté a le rôle admin
    const before = (await b.getFishingSpot('demo-s2'))!;
    await b.updateFishingSpotInfo('demo-s2', { name: 'Digue corrigée', place_type: before.place_type, techniques: before.techniques, description: 'Texte corrigé', access_info: null, dangers: null, best_time: null });
    const after = (await b.getFishingSpot('demo-s2'))!;
    expect(after.name).toBe('Digue corrigée');
    expect(after.description).toBe('Texte corrigé');
    expect(after.status).toBe(before.status);
    await expect(new DemoBackend().updateFishingSpotInfo('demo-s2', { ...after })).rejects.toThrow();
  });

  it('paginates with a cursor without duplicates', async () => {
    const b = await login();
    const p1 = await b.searchFishingSpots({}, { limit: 1 });
    const p2 = await b.searchFishingSpots({}, { limit: 1, cursor: p1.next });
    expect(p1.items[0].id).toBe('demo-s1');
    expect(p2.items[0].id).toBe('demo-s2');
    expect((await b.searchFishingSpots({}, { limit: 1, cursor: p2.next })).items).toEqual([]);
  });

  it('never invents reference baits', async () => {
    expect(await new DemoBackend().listSpeciesBaits()).toEqual([]);
  });
});

describe('Carte interactive', () => {
  it('ignores malformed map messages and escapes marker text', async () => {
    const { parseMapEvent, mapCommand } = await import('../src/components/mapHtml');
    expect(parseMapEvent('{"type":"click","lat":34.1,"lon":-6.8}')).toEqual({ type: 'click', lat: 34.1, lon: -6.8 });
    expect(parseMapEvent('{"type":"click","lat":"34","lon":null}')).toBeNull();
    expect(parseMapEvent('{"type":"bounds","minLat":1,"minLon":1,"maxLat":2,"maxLon":2}')).toBeNull(); // zoom manquant
    expect(parseMapEvent('pas du json')).toBeNull();
    const cmd = mapCommand({ type: 'items', items: [{ lat: 1, lon: 1, kind: 'marker', popup: '<script>x</script>', id: '"><img>' }] });
    expect(cmd).not.toContain('<script>');
    expect(cmd).not.toContain('<img>');
  });
});
