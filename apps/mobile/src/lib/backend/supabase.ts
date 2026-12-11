import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { cleanSearch, validateSpot, type BBox, type CalendarEntry, type FishingSeason, type Lang, type RegulationRecord, type Species, type VerifiedField, type LocalName } from '@bhar/core';
import { config } from '../config';
import type {
  AppNotification, AuthMethods, Backend, CatchEntry, Comment, Conversation, DataSource, FeedFilters, Group, Message, NewObservation, NewPost,
  Liker, OAuthProvider, OAuthResult, Observation, Post, Profile, ProfileStats, Report, ReportReason, ReportTarget, Role, Session, Spot, StoredAlertRule,
  FishingSpot, FishingSpotDraft, FishingSpotInfo, FishingSpotSpecies, FishingSpotSummary, SpeciesBait, SpotCursor, SpotPage, SpotQuery,
} from './types';

const PAGE = 20;
// fishing_spots est lisible colonne par colonne (reviewed_by n'est pas exposé) : jamais de select('*')
const SPOT_COLUMNS = 'id, author_id, city_id, name, place_type, techniques, description, access_info, dangers, best_time, depth_m, shore_facing_deg, near_river, location_visibility, public_lat, public_lon, status, rejection_reason, is_removed, created_at, updated_at';

function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

const ext = (uri: string, mime?: string) => {
  const m = mime?.split('/')[1] ?? uri.split('?')[0].split('.').pop() ?? 'jpg';
  return m.replace('jpeg', 'jpg').replace('quicktime', 'mov').slice(0, 5);
};
const uuid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const;
  sb: SupabaseClient;
  private uid: string | null = null;

  constructor() {
    this.sb = createClient(config.supabaseUrl, config.supabaseAnonKey, {
      auth: {
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
      },
    });
    this.sb.auth.getSession().then(({ data }) => (this.uid = data.session?.user.id ?? null));
    this.sb.auth.onAuthStateChange((_e, s) => (this.uid = s?.user.id ?? null));
  }

  private me(): string {
    if (!this.uid) throw new Error('auth.required');
    return this.uid;
  }

  // ---------- auth ----------
  async getSession(): Promise<Session | null> {
    const { data } = await this.sb.auth.getSession();
    this.uid = data.session?.user.id ?? null;
    return data.session ? { userId: data.session.user.id, email: data.session.user.email ?? null } : null;
  }
  onAuthChange(cb: (s: Session | null) => void) {
    const { data } = this.sb.auth.onAuthStateChange((_e, s) => cb(s ? { userId: s.user.id, email: s.user.email ?? null } : null));
    return () => data.subscription.unsubscribe();
  }
  async signIn(email: string, password: string) {
    const { error } = await this.sb.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }
  async signUp(email: string, password: string, username: string, lang: Lang) {
    const { data, error } = await this.sb.auth.signUp({ email, password, options: { data: { username, language: lang } } });
    if (error) throw new Error(error.message);
    return { needsConfirmation: !data.session };
  }
  async signInWithProvider(provider: OAuthProvider, lang: Lang): Promise<OAuthResult> {
    // Web: full-page redirect; the session is picked up from the URL on return (detectSessionInUrl).
    if (Platform.OS === 'web') {
      const { error } = await this.sb.auth.signInWithOAuth({ provider, options: { redirectTo: `${globalThis.location?.origin}/` } });
      if (error) throw new Error(error.message);
      return 'redirecting';
    }
    let fullName: string | null = null;
    if (provider === 'apple' && Platform.OS === 'ios') {
      // Native Sign in with Apple (required UX on iOS), then exchange the identity token with Supabase.
      const Apple = await import('expo-apple-authentication');
      let cred;
      try {
        cred = await Apple.signInAsync({ requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL] });
      } catch (e) {
        if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return 'cancelled';
        throw e;
      }
      if (!cred.identityToken) throw new Error('Apple: identity token manquant');
      const { error } = await this.sb.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken });
      if (error) throw new Error(error.message);
      // Apple only shares the name on the very first authorisation.
      fullName = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ') || null;
    } else {
      // Android (and Apple outside iOS): OAuth in an in-app browser session, back to the app.
      // createURL gives bhar://auth in a build and exp://<host>/--/auth in Expo Go (a fixed
      // bhar:// link never returns to Expo Go). Both must be allowed in Supabase → URL Configuration.
      const redirectTo = Linking.createURL('auth');
      const { data, error } = await this.sb.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect: true } });
      if (error) throw new Error(error.message);
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return 'cancelled';
      await this.sessionFromRedirect(res.url);
    }
    await this.initNewAccount(lang, fullName);
    return 'signed_in';
  }
  /** Accepts both the implicit (#access_token=…) and PKCE (?code=…) redirect formats. */
  async sessionFromRedirect(url: string) {
    const params = new URLSearchParams((url.split('#')[1] ?? '') + '&' + (url.split('?')[1]?.split('#')[0] ?? ''));
    const errDesc = params.get('error_description');
    if (errDesc) throw new Error(errDesc);
    const code = params.get('code');
    if (code) {
      const { error } = await this.sb.auth.exchangeCodeForSession(code);
      if (error) throw new Error(error.message);
      return;
    }
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    if (!access_token || !refresh_token) throw new Error('auth.cancelled');
    const { error } = await this.sb.auth.setSession({ access_token, refresh_token });
    if (error) throw new Error(error.message);
  }
  /** First sign-in through Google/Apple: store the chosen app language (and Apple name if shared). */
  private async initNewAccount(lang: Lang, fullName: string | null) {
    const { data } = await this.sb.auth.getUser();
    const u = data.user;
    if (!u) return;
    this.uid = u.id;
    const isNew = !u.last_sign_in_at || Math.abs(Date.parse(u.last_sign_in_at) - Date.parse(u.created_at)) < 60_000;
    if (!isNew) return;
    const patch: Record<string, string> = { language: lang };
    if (fullName) patch.display_name = fullName.slice(0, 60);
    await this.sb.from('profiles').update(patch).eq('id', u.id);
  }
  async sendPhoneOtp(phone: string, lang: Lang) {
    // `data` is only used when the number has no account yet (handle_new_user trigger).
    const { error } = await this.sb.auth.signInWithOtp({ phone, options: { channel: 'sms', data: { language: lang } } });
    if (error) throw new Error(error.message);
  }
  async verifyPhoneOtp(phone: string, code: string) {
    const { data, error } = await this.sb.auth.verifyOtp({ phone, token: code.trim(), type: 'sms' });
    if (error) throw new Error(error.message);
    this.uid = data.user?.id ?? this.uid;
  }
  async sendEmailOtp(email: string, lang: Lang) {
    const { error } = await this.sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, data: { language: lang } } });
    if (error) throw new Error(error.message);
  }
  async verifyEmailOtp(email: string, code: string) {
    const { data, error } = await this.sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    if (error) throw new Error(error.message);
    this.uid = data.user?.id ?? this.uid;
  }
  private methods: AuthMethods | null = null;
  async authMethods(): Promise<AuthMethods> {
    if (this.methods) return this.methods;
    try {
      const r = await fetch(`${config.supabaseUrl}/auth/v1/settings`, { headers: { apikey: config.supabaseAnonKey } });
      const j = (await r.json()) as { external?: Record<string, boolean> };
      const e = j.external ?? {};
      this.methods = { google: !!e.google, phone: !!e.phone, email: e.email !== false };
      return this.methods;
    } catch {
      return { google: true, phone: true, email: true }; // offline: show everything, errors are explained on use
    }
  }
  async resetPassword(email: string) {
    const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: Platform.OS === 'web' ? `${globalThis.location?.origin}/auth?mode=update` : Linking.createURL('auth', { queryParams: { mode: 'update' } }) });
    if (error) throw new Error(error.message);
  }
  async updatePassword(newPassword: string) {
    const { error } = await this.sb.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
  }
  async signOut() { await this.sb.auth.signOut(); }
  async myRoles(): Promise<Role[]> {
    if (!this.uid) return [];
    const d = must(await this.sb.from('user_roles').select('role').eq('user_id', this.uid));
    return (d ?? []).map((r: { role: Role }) => r.role);
  }

  // ---------- profiles ----------
  async getProfile(id: string) {
    return must(await this.sb.from('profiles').select('*').eq('id', id).maybeSingle()) as Profile | null;
  }
  async searchProfiles(query: string) {
    const q = cleanSearch(query);
    if (q.length < 2) return [];
    const rows = must(await this.sb.from('profiles').select('*')
      .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`)
      .eq('is_suspended', false)
      .order('username').limit(20)) as Profile[];
    return rows;
  }
  async updateMyProfile(p: Partial<Profile>) {
    const { id: _i, is_suspended: _s, ...rest } = p;
    must(await this.sb.from('profiles').update(rest).eq('id', this.me()));
  }
  async getStats(id: string): Promise<ProfileStats> {
    const d = must(await this.sb.from('profile_stats').select('*').eq('id', id).maybeSingle()) as ProfileStats | null;
    return d ?? { followers: 0, following: 0, posts: 0 };
  }
  async followState(id: string) {
    if (!this.uid) return 'none' as const;
    const d = must(await this.sb.from('follows').select('status').eq('follower_id', this.uid).eq('followee_id', id).maybeSingle()) as { status: 'pending' | 'accepted' } | null;
    return d?.status ?? 'none';
  }
  async follow(id: string) { must(await this.sb.from('follows').insert({ follower_id: this.me(), followee_id: id })); }
  async unfollow(id: string) { must(await this.sb.from('follows').delete().eq('follower_id', this.me()).eq('followee_id', id)); }
  async block(id: string) { must(await this.sb.from('blocks').insert({ blocker_id: this.me(), blocked_id: id })); }
  async publicCatchStats(id: string) {
    return must(await this.sb.rpc('public_catch_stats', { uid: id })) as { total: number; species: Record<string, number> } | null;
  }
  async exportMyData() { return must(await this.sb.rpc('export_my_data')); }
  async deleteMyAccount() {
    // 1. Remove the user's own files (photos, avatar): deleting the account row does not delete
    //    Storage objects. Owner-delete is allowed by the "media owner delete" policy. Best effort:
    //    a storage error must never block the account deletion itself.
    const uid = this.me();
    for (const bucket of ['media', 'avatars']) {
      try {
        // Files can sit in sub-folders (e.g. `${uid}/spots/…`): folder entries have id === null.
        const collect = async (dir: string, depth = 0): Promise<string[]> => {
          const { data } = await this.sb.storage.from(bucket).list(dir, { limit: 1000 });
          const out: string[] = [];
          for (const e of data ?? []) {
            if (e.id === null) { if (depth < 3) out.push(...(await collect(`${dir}/${e.name}`, depth + 1))); }
            else out.push(`${dir}/${e.name}`);
          }
          return out;
        };
        for (let round = 0; round < 20; round++) {
          const paths = await collect(uid);
          if (!paths.length) break;
          const { data: removed, error } = await this.sb.storage.from(bucket).remove(paths);
          if (error || !removed?.length) break;
        }
      } catch { /* continue with the account deletion */ }
    }
    // 2. Delete the account: cascades to the profile and all personal rows.
    must(await this.sb.rpc('delete_my_account'));
    await this.sb.auth.signOut();
  }

  // ---------- media ----------
  private async upload(uri: string, mime?: string): Promise<string> {
    const path = `${this.me()}/${uuid()}.${ext(uri, mime)}`;
    const body = await (await fetch(uri)).arrayBuffer();
    must(await this.sb.storage.from('media').upload(path, body, { contentType: mime ?? 'image/jpeg', upsert: false }));
    return path;
  }
  private async signed(paths: string[]): Promise<Record<string, string>> {
    if (!paths.length) return {};
    const d = must(await this.sb.storage.from('media').createSignedUrls(paths, 3600));
    return Object.fromEntries((d ?? []).map((x) => [x.path ?? '', x.signedUrl ?? '']));
  }

  // ---------- feed ----------
  async listPosts(f: FeedFilters, before?: string | null, limit = PAGE): Promise<Post[]> {
    let q = this.sb.from('feed').select('*').eq('is_removed', false).order('publish_at', { ascending: false }).limit(limit);
    if (f.region_id) q = q.eq('region_id', f.region_id);
    if (f.technique) q = q.eq('technique', f.technique);
    if (f.species_id) q = q.eq('species_id', f.species_id);
    if (f.type) q = q.eq('type', f.type);
    if (f.group_id) q = q.eq('group_id', f.group_id);
    else if (!f.author_id) q = q.is('group_id', null);
    if (f.author_id) q = q.eq('author_id', f.author_id);
    if (f.saved) q = q.eq('saved_by_me', true);
    if (f.following && this.uid) {
      const fol = must(await this.sb.from('follows').select('followee_id').eq('follower_id', this.uid).eq('status', 'accepted')) as { followee_id: string }[];
      q = q.in('author_id', [this.uid, ...fol.map((x) => x.followee_id)]);
    }
    if (before) q = q.lt('publish_at', before);
    const rows = must(await q) as Omit<Post, 'media'>[];
    return this.attachMedia(rows);
  }
  private async attachMedia(rows: Omit<Post, 'media'>[]): Promise<Post[]> {
    if (!rows.length) return [];
    const media = must(await this.sb.from('post_media').select('post_id, path, kind, position').in('post_id', rows.map((r) => r.id)).order('position')) as { post_id: string; path: string; kind: 'image' | 'video' }[];
    const urls = await this.signed(media.map((m) => m.path));
    const authors = [...new Set(rows.map((r) => r.author_id))];
    // Badge « équipe » optionnel : si la colonne manque (migration pas encore appliquée), le fil reste affiché, sans badge.
    const teamRes = await this.sb.from('profiles').select('id').in('id', authors).eq('is_team', true);
    const team = new Set(((teamRes.error ? [] : teamRes.data) as { id: string }[]).map((x) => x.id));
    return rows.map((r) => ({ ...r, author_is_team: team.has(r.author_id), media: media.filter((m) => m.post_id === r.id).map((m) => ({ path: m.path, kind: m.kind, url: urls[m.path] ?? '' })) }));
  }
  async getPost(id: string) {
    const r = must(await this.sb.from('feed').select('*').eq('id', id).maybeSingle()) as Omit<Post, 'media'> | null;
    return r ? (await this.attachMedia([r]))[0] : null;
  }
  async createPost(p: NewPost) {
    const id = uuid();
    const { location, mediaUris, ...rest } = p;
    must(await this.sb.from('posts').insert({ id, author_id: this.me(), ...rest, publish_at: p.publish_at ?? undefined }));
    if (location && p.location_visibility !== 'none') {
      must(await this.sb.from('post_private_locations').insert({ post_id: id, lat: location.lat, lon: location.lon }));
    }
    let i = 0;
    for (const m of mediaUris ?? []) {
      const path = await this.upload(m.uri, m.mime);
      must(await this.sb.from('post_media').insert({ post_id: id, path, kind: m.kind, position: i++ }));
    }
    return id;
  }
  async deletePost(id: string) { must(await this.sb.from('posts').delete().eq('id', id)); }
  async react(id: string, on: boolean) {
    if (on) must(await this.sb.from('reactions').upsert({ post_id: id, user_id: this.me(), kind: 'like' }));
    else must(await this.sb.from('reactions').delete().eq('post_id', id).eq('user_id', this.me()));
  }
  async postLikers(id: string): Promise<Liker[]> {
    const rows = must(await this.sb.from('reactions').select('user_id, profiles(username, display_name, avatar_url)')
      .eq('post_id', id).order('created_at', { ascending: false }).limit(100)) as unknown as { user_id: string; profiles: { username: string; display_name: string | null; avatar_url: string | null } | null }[];
    return (rows ?? []).filter((r) => r.profiles).map((r) => ({ user_id: r.user_id, username: r.profiles!.username, display_name: r.profiles!.display_name, avatar_url: r.profiles!.avatar_url }));
  }
  async save(id: string, on: boolean) {
    if (on) must(await this.sb.from('saves').upsert({ post_id: id, user_id: this.me() }));
    else must(await this.sb.from('saves').delete().eq('post_id', id).eq('user_id', this.me()));
  }
  async listComments(postId: string): Promise<Comment[]> {
    const d = must(await this.sb.from('comments').select('id, post_id, author_id, body, created_at, profiles(username)').eq('post_id', postId).eq('is_removed', false).order('created_at')) as unknown as (Omit<Comment, 'username'> & { profiles: { username: string } | null })[];
    return d.map(({ profiles, ...c }) => ({ ...c, username: profiles?.username ?? '?' }));
  }
  async addComment(postId: string, body: string) { must(await this.sb.from('comments').insert({ post_id: postId, author_id: this.me(), body })); }
  async report(target_type: string, target_id: string, reason: ReportReason, details?: string) {
    const r = await this.sb.from('reports').insert({ reporter_id: this.me(), target_type, target_id, reason, details });
    if (r.error && !r.error.message.includes('duplicate')) throw new Error(r.error.message);
  }

  // ---------- groups ----------
  async listGroups(): Promise<Group[]> {
    const groups = must(await this.sb.from('groups').select('*, group_members(count)').order('name')) as (Group & { group_members: { count: number }[] })[];
    const mine = this.uid ? (must(await this.sb.from('group_members').select('group_id, role, status').eq('user_id', this.uid)) as { group_id: string; role: Group['my_role']; status: Group['my_status'] }[]) : [];
    return groups.map(({ group_members, ...g }) => {
      const m = mine.find((x) => x.group_id === g.id);
      return { ...g, member_count: group_members?.[0]?.count ?? 0, my_role: m?.role ?? null, my_status: m?.status ?? null };
    });
  }
  async getGroup(id: string) { return (await this.listGroups()).find((g) => g.id === id) ?? null; }
  async createGroup(g: Parameters<Backend['createGroup']>[0]) {
    const d = must(await this.sb.from('groups').insert({ ...g, created_by: this.me() }).select('id').single()) as { id: string };
    return d.id;
  }
  async joinGroup(id: string) { must(await this.sb.from('group_members').insert({ group_id: id, user_id: this.me() })); }
  async leaveGroup(id: string) { must(await this.sb.from('group_members').delete().eq('group_id', id).eq('user_id', this.me())); }

  // ---------- observations ----------
  async listObservations(region_id?: string | null): Promise<Observation[]> {
    let q = this.sb.from('observations').select('*, profiles(username)').eq('is_removed', false).order('observed_at', { ascending: false }).limit(50);
    if (region_id) q = q.eq('region_id', region_id);
    const d = must(await q) as unknown as (Omit<Observation, 'username'> & { profiles: { username: string } | null })[];
    return d.map(({ profiles, ...o }) => ({ ...o, username: profiles?.username ?? '?' }));
  }
  async createObservation(o: NewObservation) {
    const id = uuid();
    const { location, ...rest } = o;
    must(await this.sb.from('observations').insert({ id, author_id: this.me(), ...rest }));
    if (location && o.location_visibility !== 'none') must(await this.sb.from('observation_private_locations').insert({ observation_id: id, ...{ lat: location.lat, lon: location.lon } }));
  }

  // ---------- personal ----------
  async listCatches() { return must(await this.sb.from('catches').select('*').order('caught_at', { ascending: false })) as CatchEntry[]; }
  async createCatch(c: Omit<CatchEntry, 'id'> & { id?: string }) {
    const { spot_name: _s, ...rest } = c;
    const r = await this.sb.from('catches').insert({ ...rest, user_id: this.me() });
    // Prise déjà envoyée (synchronisation hors ligne relancée) : même id → rien à refaire.
    if (r.error && (r.error as { code?: string }).code === '23505' && c.id) return;
    must(r);
  }
  async deleteCatch(id: string) { must(await this.sb.from('catches').delete().eq('id', id)); }
  async listSpots() { return must(await this.sb.from('spots').select('id, name, lat, lon, notes').order('name')) as Spot[]; }
  async createSpot(s: Omit<Spot, 'id'>) { must(await this.sb.from('spots').insert({ ...s, owner_id: this.me() })); }
  async deleteSpot(id: string) { must(await this.sb.from('spots').delete().eq('id', id)); }

  // ---------- Mesayed ----------
  async listSpotCityCounts() {
    const d = must(await this.sb.rpc('fishing_spot_city_counts')) as { city_id: string; spot_count: number }[];
    return Object.fromEntries(d.map((x) => [x.city_id, x.spot_count]));
  }
  async searchFishingSpots(q: SpotQuery, opts: { bbox?: BBox | null; cursor?: SpotCursor | null; limit?: number } = {}): Promise<SpotPage> {
    const limit = opts.limit ?? (opts.bbox ? 200 : PAGE);
    const rows = must(await this.sb.rpc('search_fishing_spots', {
      p_city: q.city_id ?? null, p_place_type: q.place_type ?? null, p_technique: q.technique ?? null,
      p_species: q.species_id ?? null, p_season: q.season ?? null,
      p_min_lat: opts.bbox?.minLat ?? null, p_min_lon: opts.bbox?.minLon ?? null, p_max_lat: opts.bbox?.maxLat ?? null, p_max_lon: opts.bbox?.maxLon ?? null,
      p_before: opts.cursor?.before ?? null, p_before_id: opts.cursor?.before_id ?? null,
      p_limit: limit, p_mine: q.mine ?? false, p_status: q.status ?? null,
      // p_q envoyé seulement s'il y a un texte : les autres appels restent compatibles avec l'ancienne fonction
      ...(q.q?.trim() ? { p_q: q.q.trim() } : {}),
    })) as (Omit<FishingSpotSummary, 'cover_url'> & { cover_path: string | null })[];
    const urls = await this.signed(rows.map((r) => r.cover_path).filter((p): p is string => !!p));
    const items = rows.map(({ cover_path, ...r }) => ({ ...r, cover_url: cover_path ? urls[cover_path] ?? null : null }));
    const last = items[items.length - 1];
    return { items, next: items.length === limit && last ? { before: last.created_at, before_id: last.id } : null };
  }
  async getFishingSpot(id: string): Promise<FishingSpot | null> {
    const s = must(await this.sb.from('fishing_spots').select(SPOT_COLUMNS + ', profiles!fishing_spots_author_id_fkey(username)').eq('id', id).maybeSingle()) as (Record<string, unknown> & { profiles: { username: string } | null }) | null;
    if (!s) return null;
    const [species, media, exact] = await Promise.all([
      this.sb.from('fishing_spot_species').select('species_id, seasons, baits, bait_note').eq('spot_id', id).then(must),
      this.sb.from('fishing_spot_media').select('path, position').eq('spot_id', id).order('position').then(must),
      this.sb.from('fishing_spot_locations').select('lat, lon').eq('spot_id', id).maybeSingle().then(must),
    ]);
    const paths = (media as { path: string }[]).map((m) => m.path);
    const urls = await this.signed(paths);
    const { profiles, ...row } = s;
    const photos = paths.map((p) => ({ path: p, url: urls[p] ?? '', kind: 'image' as const }));
    return {
      ...(row as unknown as Omit<FishingSpot, 'username' | 'species' | 'photos' | 'exact' | 'species_ids' | 'cover_url' | 'photo_count'>),
      username: profiles?.username ?? '?',
      species: species as FishingSpotSpecies[],
      species_ids: (species as FishingSpotSpecies[]).map((x) => x.species_id),
      photos, photo_count: photos.length, cover_url: photos[0]?.url ?? null,
      exact: (exact as { lat: number; lon: number } | null) ?? null,
    };
  }
  async updateFishingSpotInfo(id: string, i: FishingSpotInfo): Promise<void> {
    must(await this.sb.from('fishing_spots').update({
      name: i.name.trim(), place_type: i.place_type, techniques: i.techniques, description: (i.description ?? '').trim(),
      access_info: i.access_info?.trim() || null, dangers: i.dangers?.trim() || null, best_time: i.best_time?.trim() || null,
    }).eq('id', id));
  }
  async saveFishingSpot(d: FishingSpotDraft, id?: string): Promise<string> {
    const errors = validateSpot({ ...d, photoCount: d.photoCount ?? d.newPhotos.length });
    if (errors.length) throw new Error(errors[0]);
    const row = {
      name: d.name.trim(), city_id: d.city_id, place_type: d.place_type, techniques: d.techniques,
      description: (d.description ?? '').trim(), access_info: d.access_info?.trim() || null, dangers: d.dangers?.trim() || null,
      best_time: d.best_time?.trim() || null, location_visibility: d.location_visibility,
      // champs de clarté : envoyés seulement s'ils sont fournis (undefined = inchangé)
      ...(d.depth_m !== undefined ? { depth_m: d.depth_m } : {}),
      ...(d.shore_facing_deg !== undefined ? { shore_facing_deg: d.shore_facing_deg } : {}),
      ...(d.near_river !== undefined ? { near_river: d.near_river } : {}),
    };
    const sid = id ?? uuid();
    if (id) must(await this.sb.from('fishing_spots').update(row).eq('id', id));
    else must(await this.sb.from('fishing_spots').insert({ id: sid, author_id: this.me(), ...row }));
    must(await this.sb.from('fishing_spot_locations').upsert({ spot_id: sid, lat: d.location!.lat, lon: d.location!.lon }));
    must(await this.sb.from('fishing_spot_species').delete().eq('spot_id', sid));
    if (d.species.length) {
      must(await this.sb.from('fishing_spot_species').insert(d.species.map((x) => ({
        spot_id: sid, species_id: x.species_id, seasons: x.seasons, baits: x.baits?.trim() || null, bait_note: x.bait_note?.trim() || null,
      }))));
    }
    if (d.removePhotoPaths.length) {
      must(await this.sb.from('fishing_spot_media').delete().eq('spot_id', sid).in('path', d.removePhotoPaths));
      await this.sb.storage.from('media').remove(d.removePhotoPaths);
    }
    const kept = must(await this.sb.from('fishing_spot_media').select('position').eq('spot_id', sid)) as { position: number }[];
    const used = new Set(kept.map((k) => k.position));
    for (const ph of d.newPhotos) {
      const e = ext(ph.uri, ph.mime);
      if (!['jpg', 'png', 'webp'].includes(e)) throw new Error('spots.err.photos');
      const path = `${this.me()}/spots/${uuid()}.${e}`;
      const body = await (await fetch(ph.uri)).arrayBuffer();
      if (body.byteLength > 10 * 1024 * 1024) throw new Error('spots.err.photos');
      must(await this.sb.storage.from('media').upload(path, body, { contentType: ph.mime ?? 'image/jpeg', upsert: false }));
      let pos = 0; while (used.has(pos)) pos++;
      used.add(pos);
      must(await this.sb.from('fishing_spot_media').insert({ spot_id: sid, path, position: pos }));
    }
    return sid;
  }
  async deleteFishingSpot(id: string) {
    const media = must(await this.sb.from('fishing_spot_media').select('path').eq('spot_id', id)) as { path: string }[];
    must(await this.sb.from('fishing_spots').delete().eq('id', id));
    if (media.length) await this.sb.storage.from('media').remove(media.map((m) => m.path));
  }
  async reviewFishingSpot(id: string, decision: 'approve' | 'reject', reason: string | undefined, seenUpdatedAt: string) {
    const r = await this.sb.rpc('review_fishing_spot', { spot: id, decision, reason: reason ?? null, seen: seenUpdatedAt });
    if (r.error?.code === '40001') throw new Error('spots.err.changed');
    must(r);
  }
  async seasonSpeciesReports(season: FishingSeason, cityId?: string | null) {
    return must(await this.sb.rpc('season_species_reports', { p_season: season, p_city: cityId ?? null })) as { species_id: string; spot_count: number }[];
  }
  async listSpeciesBaits() {
    return must(await this.sb.from('species_baits').select('id, species_id, bait_fr, bait_ar, explanation_fr, explanation_ar, seasons, sources, verified_at').eq('verification', 'verified')) as SpeciesBait[];
  }
  async listAlertRules(): Promise<StoredAlertRule[]> {
    const d = must(await this.sb.from('alert_rules').select('*').order('created_at')) as Record<string, unknown>[];
    return d.map((r) => ({
      id: r.id as string, kind: r.kind as 'safety' | 'preference', locationName: r.location_name as string, place_id: r.place_id as string | null,
      lat: r.lat as number, lon: r.lon as number, technique: r.technique as StoredAlertRule['technique'], speciesId: r.species_id as string | null,
      waveMax: r.wave_max as number | null, waveMin: r.wave_min as number | null, windMax: r.wind_max as number | null, tide: r.tide as StoredAlertRule['tide'],
      windowStartHour: (r.window_start_hour as number | null) ?? undefined, windowEndHour: (r.window_end_hour as number | null) ?? undefined,
      daysAhead: r.days_ahead as number, minActivity: r.min_activity as StoredAlertRule['minActivity'],
      quietStartHour: r.quiet_start_hour as number | null, quietEndHour: r.quiet_end_hour as number | null, enabled: r.enabled as boolean,
    }));
  }
  async saveAlertRule(r: StoredAlertRule) {
    const row = {
      user_id: this.me(), kind: r.kind, location_name: r.locationName, place_id: r.place_id ?? null, lat: r.lat, lon: r.lon,
      technique: r.technique ?? null, species_id: r.speciesId ?? null, wave_max: r.waveMax ?? null, wave_min: r.waveMin ?? null, wind_max: r.windMax ?? null,
      tide: r.tide ?? null, window_start_hour: r.windowStartHour ?? null, window_end_hour: r.windowEndHour ?? null, days_ahead: r.daysAhead ?? 2,
      min_activity: r.minActivity ?? null, quiet_start_hour: r.quietStartHour ?? null, quiet_end_hour: r.quietEndHour ?? null, enabled: r.enabled,
    };
    if (r.id && !r.id.startsWith('new')) must(await this.sb.from('alert_rules').update(row).eq('id', r.id));
    else must(await this.sb.from('alert_rules').insert(row));
  }
  async deleteAlertRule(id: string) { must(await this.sb.from('alert_rules').delete().eq('id', id)); }
  async listNotifications() { return must(await this.sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(100)) as AppNotification[]; }
  async markNotificationRead(id: string) { must(await this.sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id)); }
  async addLocalNotification() { return false; /* server-generated only (alerts-dispatch) */ }
  async registerPushToken(token: string, platform: 'ios' | 'android' | 'web') {
    must(await this.sb.from('push_tokens').upsert({ token, user_id: this.me(), platform, last_seen_at: new Date().toISOString() }));
  }

  // ---------- messaging ----------
  async listConversations(): Promise<Conversation[]> {
    const me = this.me();
    const mem = must(await this.sb.from('conversation_members').select('conversation_id, user_id, profiles(username)')) as unknown as { conversation_id: string; user_id: string; profiles: { username: string } | null }[];
    const convIds = [...new Set(mem.map((m) => m.conversation_id))];
    const out: Conversation[] = [];
    for (const c of convIds) {
      const other = mem.find((m) => m.conversation_id === c && m.user_id !== me);
      const last = must(await this.sb.from('messages').select('body, created_at').eq('conversation_id', c).order('created_at', { ascending: false }).limit(1).maybeSingle()) as { body: string; created_at: string } | null;
      out.push({ id: c, other: { id: other?.user_id ?? '', username: other?.profiles?.username ?? '?' }, last_message: last?.body ?? null, last_at: last?.created_at ?? null });
    }
    return out.sort((a, b) => (b.last_at ?? '').localeCompare(a.last_at ?? ''));
  }
  async startConversation(userId: string) { return must(await this.sb.rpc('start_conversation', { other: userId })) as string; }
  async listMessages(conversationId: string) { return must(await this.sb.from('messages').select('*').eq('conversation_id', conversationId).order('created_at')) as Message[]; }
  async sendMessage(conversationId: string, body: string) { must(await this.sb.from('messages').insert({ conversation_id: conversationId, sender_id: this.me(), body })); }

  // ---------- reference data ----------
  async listSpecies(): Promise<Species[]> {
    const rows = must(await this.sb.from('species').select('*, species_local_names(*)').order('fr_name')) as Record<string, unknown>[];
    const vf = <T,>(v: unknown): VerifiedField<T> => (v as VerifiedField<T>) ?? { value: null, verification: 'to_verify', sources: [] };
    return rows.map((r) => ({
      id: r.id as string, frName: r.fr_name as string, arName: r.ar_name as string, scientificName: r.scientific_name as string,
      altScientificNames: r.alt_scientific_names as string[], techniques: r.techniques as Species['techniques'],
      darija: ((r.species_local_names as Record<string, unknown>[]) ?? []).map((n) => ({ name: n.name, arabic: n.arabic, region: n.region, verification: n.verification, sources: n.sources, note: n.note }) as LocalName),
      description: vf(r.description), habitat: vf(r.habitat), feeding: vf(r.feeding), distribution: vf(r.distribution), depthRangeM: vf(r.depth_range),
      tempRangeC: vf(r.temp_range), spawning: vf(r.spawning), legalMinSize: vf(r.legal_min_size), protectionStatus: vf(r.protection_status), closures: vf(r.closures),
      photoUrl: r.photo_url as string | null, fishbaseUrl: r.fishbase_url as string, priority: r.priority as boolean,
    }));
  }
  async listRegulations(): Promise<RegulationRecord[]> {
    const rows = must(await this.sb.from('regulations').select('*')) as Record<string, unknown>[];
    return rows.map((r) => ({ id: r.id as string, title: r.title as string, kind: r.kind as RegulationRecord['kind'], speciesId: r.species_id as string | null, scope: r.scope as string, value: r.value as string | null, verification: r.verification as RegulationRecord['verification'], officialSource: r.official_source as RegulationRecord['officialSource'], verifiedAt: r.verified_at as string | null }));
  }
  async listCalendar(): Promise<CalendarEntry[]> {
    const rows = must(await this.sb.from('species_calendar').select('*')) as Record<string, unknown>[];
    return rows.map((r) => ({ speciesId: r.species_id as string, region: r.region_id as string, kind: r.kind as CalendarEntry['kind'], months: r.months as number[], verification: r.verification as CalendarEntry['verification'], sources: r.sources as CalendarEntry['sources'], note: r.note as string | undefined }));
  }
  async listSources() { return must(await this.sb.from('data_sources').select('*').order('name')) as DataSource[]; }

  // ---------- admin ----------
  async listReports() { return must(await this.sb.from('reports').select('*').eq('status', 'open').order('created_at', { ascending: false })) as Report[]; }
  async getReportTarget(type: string, tid: string): Promise<ReportTarget | null> {
    const name = (pr: unknown) => (pr as { username?: string } | null)?.username ?? null;
    if (type === 'post') {
      const p = await this.getPost(tid);
      return p ? { author_id: p.author_id, author: p.username, title: null, text: p.body, photo_url: p.media.find((m) => m.kind === 'image')?.url ?? null, created_at: p.created_at, removed: p.is_removed, href: `/post/${p.id}` } : null;
    }
    if (type === 'fishing_spot') {
      const f = await this.getFishingSpot(tid);
      return f ? { author_id: f.author_id, author: f.username, title: f.name, text: f.description, photo_url: f.photos[0]?.url ?? null, created_at: f.created_at, removed: f.status !== 'published', href: `/mesayed/${f.id}` } : null;
    }
    if (type === 'comment') {
      const c = must(await this.sb.from('comments').select('author_id, post_id, body, is_removed, created_at, profiles(username)').eq('id', tid).maybeSingle()) as { author_id: string; post_id: string; body: string; is_removed: boolean; created_at: string; profiles: unknown } | null;
      return c ? { author_id: c.author_id, author: name(c.profiles), title: null, text: c.body, photo_url: null, created_at: c.created_at, removed: c.is_removed, href: `/post/${c.post_id}` } : null;
    }
    if (type === 'user') {
      const u = await this.getProfile(tid);
      return u ? { author_id: u.id, author: u.username, title: u.display_name, text: u.bio, photo_url: u.avatar_url, created_at: null, removed: !!u.is_suspended, href: `/user/${u.id}` } : null;
    }
    if (type === 'group') {
      const g = must(await this.sb.from('groups').select('name, description, created_by, created_at').eq('id', tid).maybeSingle()) as { name: string; description: string | null; created_by: string | null; created_at: string } | null;
      return g ? { author_id: g.created_by, author: null, title: g.name, text: g.description, photo_url: null, created_at: g.created_at, removed: false, href: `/group/${tid}` } : null;
    }
    if (type === 'message') {
      const m = must(await this.sb.from('messages').select('sender_id, body, is_removed, created_at, profiles(username)').eq('id', tid).maybeSingle()) as { sender_id: string; body: string; is_removed: boolean; created_at: string; profiles: unknown } | null;
      return m ? { author_id: m.sender_id, author: name(m.profiles), title: null, text: m.body, photo_url: null, created_at: m.created_at, removed: m.is_removed, href: null } : null;
    }
    if (type === 'observation') {
      const o = must(await this.sb.from('observations').select('author_id, body, is_removed, created_at, profiles(username)').eq('id', tid).maybeSingle()) as { author_id: string; body: string | null; is_removed: boolean; created_at: string; profiles: unknown } | null;
      return o ? { author_id: o.author_id, author: name(o.profiles), title: null, text: o.body, photo_url: null, created_at: o.created_at, removed: o.is_removed, href: null } : null;
    }
    return null;
  }
  async moderate(target_type: string, target_id: string, action: string, note?: string) { must(await this.sb.rpc('moderate', { target_type, target_id, action, note: note ?? null })); }
  async upsertRegulation(r: RegulationRecord) {
    must(await this.sb.from('regulations').upsert({ id: r.id, title: r.title, kind: r.kind, species_id: r.speciesId ?? null, scope: r.scope, value: r.value ?? null, verification: r.verification, official_source: r.officialSource, verified_at: r.verifiedAt }));
  }
  async upsertCalendar(e: CalendarEntry) {
    must(await this.sb.from('species_calendar').insert({ species_id: e.speciesId, region_id: e.region, kind: e.kind, months: e.months, verification: e.verification, sources: e.sources, note: e.note ?? null }));
  }
  async updateSpeciesField(id: string, field: string, value: unknown) { must(await this.sb.from('species').update({ [field]: value }).eq('id', id)); }
  async getSetting(key: string) { return (must(await this.sb.from('app_settings').select('value').eq('key', key).maybeSingle()) as { value: unknown } | null)?.value ?? null; }
  async setSetting(key: string, value: unknown) { must(await this.sb.from('app_settings').upsert({ key, value, updated_by: this.me() })); }

  // ---------- server helpers ----------
  async assistant(question: string, lang: Lang, placeId?: string) {
    const { data, error } = await this.sb.functions.invoke('assistant', { body: { question, lang, placeId } });
    if (error) return null;
    return data;
  }
  async catchConditions(lat: number, lon: number, caughtAt: string) {
    const { data, error } = await this.sb.functions.invoke('catch-conditions', { body: { lat, lon, caughtAt } });
    return error ? null : data;
  }
  marineForecastUrl() { return `${config.supabaseUrl}/functions/v1/marine-forecast`; }
}
