/**
 * DEMO backend — used ONLY when Supabase is not configured. Clearly identified in the UI
 * by a permanent banner. Everything lives in memory (lost on reload). Marine data are NOT
 * simulated: they always come from Open-Meteo.
 */
import { cleanSearch, SPECIES, REGULATION_SEED, CALENDAR_SEED, type Lang, type RegulationRecord, type CalendarEntry, publicLocation, matchesSpot, validateSpot, type BBox, type FishingSeason, normalizePhone, isValidOtp, isValidEmail, isValidEmailOtp } from '@bhar/core';
import type {
  AppNotification, Backend, CatchEntry, Comment, Conversation, DataSource, FeedFilters, Group, Message, NewObservation, NewPost,
  Liker, OAuthProvider, OAuthResult, Observation, Post, Profile, ProfileStats, Report, ReportReason, ReportTarget, Role, Session, Spot, StoredAlertRule,
  FishingSpot, FishingSpotDraft, FishingSpotInfo, FishingSpotSummary, SpeciesBait, SpotCursor, SpotPage, SpotQuery,
} from './types';

let n = 0;
const id = () => `demo-${Date.now().toString(36)}-${(n++).toString(36)}`;
const now = () => new Date().toISOString();
const ago = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

const ME = 'demo-me';

type DemoSpot = Omit<FishingSpot, 'username' | 'species_ids' | 'cover_url' | 'photo_count' | 'exact'> & { exactLat: number; exactLon: number; is_removed: boolean };
const OTHER = 'demo-hassan';

const profile = (pid: string, username: string, extra: Partial<Profile> = {}): Profile => ({
  id: pid, username, display_name: username, avatar_url: null, bio: null, city: null, region_id: 'atlantique_nord',
  techniques: [], favorite_species: [], experience_level: null, is_private: false, show_catch_stats: false, allow_dm: 'followers', language: 'fr', ...extra,
});

export class DemoBackend implements Backend {
  readonly mode = 'demo' as const;
  private session: Session | null = null;
  private listeners = new Set<(s: Session | null) => void>();
  private profiles: Profile[] = [
    profile(ME, 'demo_pecheur', { display_name: 'Pêcheur démo', city: 'Salé', techniques: ['rock_fishing', 'surfcasting'], bio: '[DÉMO] Compte de démonstration.' }),
    profile(OTHER, 'demo_hassan', { display_name: 'Hassan (démo)', city: 'Mohammedia', techniques: ['surfcasting'], allow_dm: 'everyone' }),
  ];
  private follows: { a: string; b: string; status: 'accepted' | 'pending' }[] = [];
  private blocks: { a: string; b: string }[] = [];
  private posts: (Omit<Post, 'username' | 'display_name' | 'avatar_url' | 'reaction_count' | 'comment_count' | 'reacted_by_me' | 'saved_by_me'>)[] = [];
  private comments: Comment[] = [];
  private reactions = new Set<string>();
  private saves = new Set<string>();
  private groups: (Group & { members: { user: string; role: 'owner' | 'moderator' | 'member' }[] })[] = [];
  private observations: Observation[] = [];
  private catches: CatchEntry[] = [];
  private spots: Spot[] = [];
  private fishingSpots: DemoSpot[] = [];
  private rules: StoredAlertRule[] = [];
  private notifications: (AppNotification & { dedup_key?: string })[] = [];
  private convs: { id: string; members: string[] }[] = [];
  private messages: Message[] = [];
  private reports: Report[] = [];
  private settings: Record<string, unknown> = {};
  private regulations: RegulationRecord[] = [...REGULATION_SEED];
  private calendar: CalendarEntry[] = [...CALENDAR_SEED];

  constructor() {
    const base = { species_id: null, technique: null, group_id: null, shared_post_id: null, location_visibility: 'region' as const, public_lat: null, public_lon: null, caught_at: null, catch_size_cm: null, catch_weight_kg: null, bait: null, conditions_observed: null, conditions_model: null, is_removed: false, media: [] };
    this.posts.push(
      { ...base, id: 'demo-p1', author_id: OTHER, type: 'tip', body: '[DÉMO] Exemple de conseil : vérifiez toujours la période de la houle avant d\'aller sur les rochers.', region_id: 'atlantique_nord', technique: 'rock_fishing', publish_at: ago(5), created_at: ago(5) },
      { ...base, id: 'demo-p2', author_id: OTHER, type: 'question', body: '[DÉMO] Exemple de question : quel montage utilisez-vous en surfcasting par mer formée ?', region_id: 'atlantique_nord', technique: 'surfcasting', publish_at: ago(20), created_at: ago(20) },
    );
    const g = (slug: string, name: string, kind: Group['kind'], extra: Partial<Group> = {}) =>
      this.groups.push({ id: `demo-g-${slug}`, slug, name, description: '[DÉMO] Groupe de démonstration', kind, region_id: null, technique: null, species_id: null, is_private: false, members: [{ user: OTHER, role: 'owner' }], ...extra });
    g('rock-fishing-maroc', 'Rock Fishing Maroc', 'technique', { technique: 'rock_fishing' });
    g('surfcasting-maroc', 'Surfcasting Maroc', 'technique', { technique: 'surfcasting' });
    g('peche-a-sale', 'Pêche à Salé', 'city', { region_id: 'atlantique_nord' });
    g('passion-dorade', 'Passion Dorade', 'species', { species_id: 'dorade-royale' });
    // [DÉMO] spots fictifs, signalés comme tels (mode démo uniquement)
    const spot = (sid: string, city_id: string, name: string, place_type: DemoSpot['place_type'], techniques: DemoSpot['techniques'], lat: number, lon: number, species: DemoSpot['species'], h: number): DemoSpot => {
      const loc = publicLocation(lat, lon, 'approximate', null);
      return { id: sid, author_id: OTHER, city_id, name, place_type, techniques, description: '[DÉMO] Spot fictif de démonstration — ne pas utiliser pour pêcher.', access_info: null, dangers: '[DÉMO] Exemple : rochers glissants à marée haute.', best_time: null, location_visibility: 'approximate', public_lat: loc.lat, public_lon: loc.lon, exactLat: lat, exactLon: lon, status: 'published', rejection_reason: null, is_removed: false, created_at: ago(h), updated_at: ago(h), species, photos: [] };
    };
    this.fishingSpots.push(
      spot('demo-s1', 'mohammedia', '[DÉMO] Rochers de démonstration', 'rocks', ['rod', 'spinning'], 33.72, -7.38, [{ species_id: 'loup', seasons: ['autumn', 'winter'], baits: '[DÉMO] exemple', bait_note: null }], 30),
      spot('demo-s2', 'sale', '[DÉMO] Plage de démonstration', 'beach', ['surfcasting'], 34.06, -6.81, [{ species_id: 'sar', seasons: ['summer', 'autumn'], baits: null, bait_note: null }], 50),
    );
  }

  private me() {
    if (!this.session) throw new Error('auth.required');
    return this.session.userId;
  }
  private blocked(a: string, b: string) { return this.blocks.some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)); }
  private emit() { this.listeners.forEach((l) => l(this.session)); }

  // auth (demo: any email/password ≥ 8 chars)
  async getSession() { return this.session; }
  onAuthChange(cb: (s: Session | null) => void) { this.listeners.add(cb); return () => this.listeners.delete(cb); }
  async signIn(email: string, password: string) {
    if (password.length < 8) throw new Error('Mot de passe : 8 caractères minimum');
    this.session = { userId: ME, email }; this.emit();
  }
  async signUp(email: string, password: string, username: string, lang: Lang) {
    await this.signIn(email, password);
    const p = this.profiles.find((x) => x.id === ME)!;
    if (username) p.username = username.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 30) || p.username;
    p.language = lang;
    return { needsConfirmation: false };
  }
  // demo: no real provider / SMS — the demo banner makes this explicit.
  async signInWithProvider(provider: OAuthProvider, lang: Lang): Promise<OAuthResult> {
    this.session = { userId: ME, email: `demo-${provider}@bhar.invalid` };
    this.profiles.find((x) => x.id === ME)!.language = lang;
    this.emit();
    return 'signed_in';
  }
  private pendingPhone: string | null = null;
  async sendPhoneOtp(phone: string, lang: Lang) {
    if (!normalizePhone(phone)) throw new Error('auth.phone_invalid');
    this.pendingPhone = normalizePhone(phone);
    this.profiles.find((x) => x.id === ME)!.language = lang;
  }
  async verifyPhoneOtp(phone: string, code: string) {
    if (!this.pendingPhone || this.pendingPhone !== normalizePhone(phone)) throw new Error('auth.phone_invalid');
    if (!isValidOtp(code)) throw new Error('auth.code_invalid');
    this.pendingPhone = null;
    this.session = { userId: ME, email: null }; this.emit();
  }
  private pendingEmail: string | null = null;
  async sendEmailOtp(email: string, lang: Lang) {
    if (!isValidEmail(email)) throw new Error('auth.email_invalid');
    this.pendingEmail = email.trim().toLowerCase();
    this.profiles.find((x) => x.id === ME)!.language = lang;
  }
  async verifyEmailOtp(email: string, code: string) {
    if (!this.pendingEmail || this.pendingEmail !== email.trim().toLowerCase()) throw new Error('auth.email_invalid');
    if (!isValidEmailOtp(code)) throw new Error('auth.code_invalid');
    this.session = { userId: ME, email: this.pendingEmail }; this.pendingEmail = null; this.emit();
  }
  async authMethods() { return { google: true, phone: true, email: true }; }
  async resetPassword() { /* demo: nothing to send */ }
  async updatePassword() {}
  async signOut() { this.session = null; this.emit(); }
  async myRoles(): Promise<Role[]> { return this.session ? ['admin'] : []; } // demo account can explore admin screens

  // profiles
  async getProfile(pid: string) { const p = this.profiles.find((x) => x.id === pid) ?? null; return p && this.session && this.blocked(p.id, this.session.userId) ? null : p; }
  async searchProfiles(query: string) {
    const q = cleanSearch(query).toLowerCase();
    if (q.length < 2) return [];
    return this.profiles.filter((p) => !p.is_suspended && !(this.session && this.blocked(p.id, this.session.userId))
      && (p.username.toLowerCase().includes(q) || (p.display_name ?? '').toLowerCase().includes(q))).slice(0, 20);
  }
  async updateMyProfile(p: Partial<Profile>) { Object.assign(this.profiles.find((x) => x.id === this.me())!, p, { id: this.me() }); }
  async getStats(pid: string): Promise<ProfileStats> {
    return { followers: this.follows.filter((f) => f.b === pid && f.status === 'accepted').length, following: this.follows.filter((f) => f.a === pid && f.status === 'accepted').length, posts: this.posts.filter((p) => p.author_id === pid && !p.is_removed).length };
  }
  async followState(pid: string) { return this.follows.find((f) => f.a === this.session?.userId && f.b === pid)?.status ?? 'none'; }
  async follow(pid: string) {
    if (this.blocked(this.me(), pid)) throw new Error('blocked');
    const priv = this.profiles.find((x) => x.id === pid)?.is_private;
    this.follows.push({ a: this.me(), b: pid, status: priv ? 'pending' : 'accepted' });
  }
  async unfollow(pid: string) { this.follows = this.follows.filter((f) => !(f.a === this.me() && f.b === pid)); }
  async block(pid: string) { this.blocks.push({ a: this.me(), b: pid }); this.follows = this.follows.filter((f) => !((f.a === pid && f.b === this.me()) || (f.b === pid && f.a === this.me()))); }
  async publicCatchStats(pid: string) {
    const p = this.profiles.find((x) => x.id === pid);
    if (!p || (!p.show_catch_stats && pid !== this.session?.userId)) return null;
    const list = pid === ME ? this.catches : [];
    const species: Record<string, number> = {};
    list.forEach((c) => (species[c.species_id ?? 'unknown'] = (species[c.species_id ?? 'unknown'] ?? 0) + 1));
    return { total: list.length, species };
  }
  async exportMyData() { return { profile: this.profiles.find((x) => x.id === this.me()), posts: this.posts.filter((p) => p.author_id === this.me()), catches: this.catches, spots: this.spots, alert_rules: this.rules, exported_at: now(), demo: true }; }
  async deleteMyAccount() {
    const me = this.me();
    this.posts = this.posts.filter((p) => p.author_id !== me); this.catches = []; this.spots = []; this.rules = []; this.notifications = [];
    await this.signOut();
  }

  // feed
  private view(p: DemoBackend['posts'][number]): Post {
    const a = this.profiles.find((x) => x.id === p.author_id)!;
    const uid = this.session?.userId ?? '';
    return { ...p, username: a.username, display_name: a.display_name, avatar_url: a.avatar_url, reaction_count: [...this.reactions].filter((r) => r.startsWith(p.id + ':')).length, comment_count: this.comments.filter((c) => c.post_id === p.id).length, reacted_by_me: this.reactions.has(`${p.id}:${uid}`), saved_by_me: this.saves.has(`${p.id}:${uid}`) };
  }
  private visible(p: DemoBackend['posts'][number]) {
    const uid = this.session?.userId ?? '';
    if (p.author_id === uid) return true;
    if (p.is_removed || new Date(p.publish_at).getTime() > Date.now() || this.blocked(p.author_id, uid)) return false;
    const a = this.profiles.find((x) => x.id === p.author_id);
    return !a?.is_private || this.follows.some((f) => f.a === uid && f.b === p.author_id && f.status === 'accepted');
  }
  async listPosts(f: FeedFilters, before?: string | null, limit = 20) {
    const uid = this.session?.userId ?? '';
    return this.posts
      .filter((p) => this.visible(p))
      .filter((p) => (f.group_id ? p.group_id === f.group_id : f.author_id ? true : !p.group_id))
      .filter((p) => (!f.region_id || p.region_id === f.region_id) && (!f.technique || p.technique === f.technique) && (!f.species_id || p.species_id === f.species_id) && (!f.type || p.type === f.type) && (!f.author_id || p.author_id === f.author_id))
      .filter((p) => !f.saved || this.saves.has(`${p.id}:${uid}`))
      .filter((p) => !f.following || p.author_id === uid || this.follows.some((x) => x.a === uid && x.b === p.author_id && x.status === 'accepted'))
      .filter((p) => !before || p.publish_at < before)
      .sort((a, b) => b.publish_at.localeCompare(a.publish_at))
      .slice(0, limit)
      .map((p) => this.view(p));
  }
  async getPost(pid: string) { const p = this.posts.find((x) => x.id === pid); return p && this.visible(p) ? this.view(p) : null; }
  async createPost(p: NewPost) {
    const pid = id();
    const loc = p.location ? publicLocation(p.location.lat, p.location.lon, p.location_visibility, p.region_id ?? null) : null;
    const publish = p.publish_at && new Date(p.publish_at) > new Date() ? p.publish_at : now();
    this.posts.push({
      id: pid, author_id: this.me(), type: p.type, body: p.body, species_id: p.species_id ?? null, technique: p.technique ?? null, region_id: p.region_id ?? null,
      group_id: p.group_id ?? null, shared_post_id: p.shared_post_id ?? null, location_visibility: p.location_visibility, public_lat: loc?.lat ?? null, public_lon: loc?.lon ?? null,
      publish_at: publish, caught_at: p.caught_at ?? null, catch_size_cm: p.catch_size_cm ?? null, catch_weight_kg: p.catch_weight_kg ?? null, bait: p.bait ?? null,
      conditions_observed: p.conditions_observed ?? null, conditions_model: p.conditions_model ?? null, is_removed: false, created_at: now(),
      media: (p.mediaUris ?? []).map((m) => ({ path: m.uri, url: m.uri, kind: m.kind })),
    });
    return pid;
  }
  async deletePost(pid: string) { this.posts = this.posts.filter((p) => !(p.id === pid && p.author_id === this.me())); }
  async react(pid: string, on: boolean) { const k = `${pid}:${this.me()}`; if (on) this.reactions.add(k); else this.reactions.delete(k); }
  async postLikers(pid: string): Promise<Liker[]> {
    return [...this.reactions].filter((r) => r.startsWith(pid + ':')).reverse()
      .map((r) => this.profiles.find((p) => p.id === r.slice(pid.length + 1)))
      .filter((p): p is Profile => !!p)
      .map((p) => ({ user_id: p.id, username: p.username, display_name: p.display_name, avatar_url: p.avatar_url }));
  }
  async save(pid: string, on: boolean) { const k = `${pid}:${this.me()}`; if (on) this.saves.add(k); else this.saves.delete(k); }
  async listComments(pid: string) { return this.comments.filter((c) => c.post_id === pid && !this.blocked(c.author_id, this.session?.userId ?? '')); }
  async addComment(pid: string, body: string) {
    const p = this.posts.find((x) => x.id === pid);
    if (p && this.blocked(p.author_id, this.me())) throw new Error('blocked');
    this.comments.push({ id: id(), post_id: pid, author_id: this.me(), username: this.profiles.find((x) => x.id === this.me())!.username, body, created_at: now() });
  }
  async report(target_type: string, target_id: string, reason: ReportReason, details?: string) {
    if (this.reports.some((r) => r.reporter_id === this.me() && r.target_id === target_id)) return;
    this.reports.push({ id: id(), target_type, target_id, reason, details: details ?? null, status: 'open', created_at: now(), reporter_id: this.me() });
  }

  // groups
  async listGroups(): Promise<Group[]> {
    const uid = this.session?.userId;
    return this.groups.map(({ members, ...g }) => { const m = members.find((x) => x.user === uid); return { ...g, member_count: members.length, my_role: m?.role ?? null, my_status: m ? 'active' : null }; });
  }
  async getGroup(gid: string) { return (await this.listGroups()).find((g) => g.id === gid) ?? null; }
  async createGroup(g: Parameters<Backend['createGroup']>[0]) {
    if (this.groups.some((x) => x.slug === g.slug)) throw new Error('slug déjà utilisé');
    const gid = id(); this.groups.push({ ...g, id: gid, members: [{ user: this.me(), role: 'owner' }] }); return gid;
  }
  async joinGroup(gid: string) { const g = this.groups.find((x) => x.id === gid)!; if (!g.members.some((m) => m.user === this.me())) g.members.push({ user: this.me(), role: 'member' }); }
  async leaveGroup(gid: string) { const g = this.groups.find((x) => x.id === gid)!; g.members = g.members.filter((m) => m.user !== this.me()); }

  // observations
  async listObservations(region_id?: string | null) { return this.observations.filter((o) => !region_id || o.region_id === region_id).sort((a, b) => b.observed_at.localeCompare(a.observed_at)); }
  async createObservation(o: NewObservation) {
    const loc = o.location ? publicLocation(o.location.lat, o.location.lon, o.location_visibility, o.region_id) : null;
    const { location: _l, ...rest } = o;
    this.observations.push({ ...rest, id: id(), author_id: this.me(), username: this.profiles.find((x) => x.id === this.me())!.username, public_lat: loc?.lat ?? null, public_lon: loc?.lon ?? null, created_at: now() });
  }

  // personal
  async listCatches() { this.me(); return [...this.catches].sort((a, b) => b.caught_at.localeCompare(a.caught_at)); }
  async createCatch(c: Omit<CatchEntry, 'id'> & { id?: string }) { this.me(); if (!c.model_consent && c.conditions_model) throw new Error('consent required'); if (c.id && this.catches.some((x) => x.id === c.id)) return; this.catches.push({ ...c, id: c.id ?? id() }); }
  async deleteCatch(cid: string) { this.catches = this.catches.filter((c) => c.id !== cid); }
  async listSpots() { this.me(); return this.spots; }
  async createSpot(s: Omit<Spot, 'id'>) { this.me(); this.spots.push({ ...s, id: id() }); }
  async deleteSpot(sid: string) { this.spots = this.spots.filter((s) => s.id !== sid); }

  // Mesayed (démo : même règles que le serveur — en attente à la création, auteur ou staff seulement)
  private canSeeSpot(s: DemoSpot) {
    const me = this.session?.userId;
    return s.author_id === me || (s.status === 'published' && !s.is_removed && !(me && this.blocked(s.author_id, me)));
  }
  private summary(s: DemoSpot): FishingSpotSummary {
    const { exactLat: _a, exactLon: _b, species, photos, access_info: _c, dangers: _d, best_time: _e, ...rest } = s;
    return { ...rest, username: this.profiles.find((p) => p.id === s.author_id)?.username ?? '?', species_ids: species.map((x) => x.species_id).sort(), cover_url: photos[0]?.url ?? null, photo_count: photos.length };
  }
  async listSpotCityCounts() {
    const out: Record<string, number> = {};
    for (const s of this.fishingSpots) if (s.status === 'published' && !s.is_removed && this.canSeeSpot(s)) out[s.city_id] = (out[s.city_id] ?? 0) + 1;
    return out;
  }
  async searchFishingSpots(q: SpotQuery, opts: { bbox?: BBox | null; cursor?: SpotCursor | null; limit?: number } = {}): Promise<SpotPage> {
    const limit = Math.min(Math.max(opts.limit ?? (opts.bbox ? 200 : 20), 1), 300);
    const me = this.session?.userId;
    const staff = !!me && (await this.myRoles()).length > 0;
    const c = opts.cursor;
    const items = this.fishingSpots
      .filter((s) => (q.mine ? s.author_id === me : q.status && staff ? s.status === q.status : s.status === 'published' && !s.is_removed && this.canSeeSpot(s)))
      .filter((s) => matchesSpot(s, q, opts.bbox))
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
      .filter((s) => !c || s.created_at < c.before || (s.created_at === c.before && s.id < c.before_id))
      .slice(0, limit)
      .map((s) => this.summary(s));
    const last = items[items.length - 1];
    return { items, next: items.length === limit && last ? { before: last.created_at, before_id: last.id } : null };
  }
  async getFishingSpot(sid: string): Promise<FishingSpot | null> {
    const s = this.fishingSpots.find((x) => x.id === sid);
    if (!s || !(this.canSeeSpot(s) || (await this.myRoles()).length)) return null;
    return {
      ...this.summary(s), access_info: s.access_info, dangers: s.dangers, best_time: s.best_time, species: s.species, photos: s.photos,
      exact: s.author_id === this.session?.userId ? { lat: s.exactLat, lon: s.exactLon } : null,
    };
  }
  async updateFishingSpotInfo(sid: string, i: FishingSpotInfo): Promise<void> {
    const s = this.fishingSpots.find((x) => x.id === sid);
    if (!s) throw new Error('spots.not_found');
    const me = this.me();
    if (s.author_id !== me && !(await this.myRoles()).length) throw new Error('auth.forbidden');
    Object.assign(s, { name: i.name.trim(), place_type: i.place_type, techniques: i.techniques, description: (i.description ?? '').trim(),
      access_info: i.access_info?.trim() || null, dangers: i.dangers?.trim() || null, best_time: i.best_time?.trim() || null, updated_at: new Date().toISOString() });
  }
  async saveFishingSpot(d: FishingSpotDraft, sid?: string): Promise<string> {
    const me = this.me();
    const errors = validateSpot({ ...d, photoCount: d.photoCount ?? d.newPhotos.length });
    if (errors.length) throw new Error(errors[0]);
    const existing = sid ? this.fishingSpots.find((x) => x.id === sid) : undefined;
    if (sid && (!existing || (existing.author_id !== me && !(await this.myRoles()).length))) throw new Error('forbidden');
    const loc = publicLocation(d.location!.lat, d.location!.lon, d.location_visibility, null);
    const fields = {
      name: d.name.trim(), city_id: d.city_id, place_type: d.place_type!, techniques: d.techniques, description: (d.description ?? '').trim(),
      access_info: d.access_info?.trim() || null, dangers: d.dangers?.trim() || null, best_time: d.best_time?.trim() || null,
      location_visibility: d.location_visibility, depth_m: d.depth_m ?? null, shore_facing_deg: d.shore_facing_deg ?? null, near_river: d.near_river ?? null, public_lat: loc.lat, public_lon: loc.lon, exactLat: d.location!.lat, exactLon: d.location!.lon,
      species: d.species.map((x) => ({ species_id: x.species_id, seasons: x.seasons, baits: x.baits?.trim() || null, bait_note: x.bait_note?.trim() || null })),
    };
    const newPhotos = d.newPhotos.map((p) => ({ path: `${me}/spots/${id()}.jpg`, url: p.uri, kind: 'image' as const }));
    if (existing) {
      Object.assign(existing, fields, { photos: [...existing.photos.filter((p) => !d.removePhotoPaths.includes(p.path)), ...newPhotos].slice(0, 6) });
      existing.updated_at = new Date(Math.max(Date.now(), Date.parse(existing.updated_at) + 1)).toISOString();
      if (existing.author_id === me) { existing.status = 'pending'; existing.rejection_reason = null; } // une modification repasse en validation
      return existing.id;
    }
    const nid = id();
    this.fishingSpots.push({ id: nid, author_id: me, status: 'pending', rejection_reason: null, is_removed: false, created_at: now(), updated_at: now(), photos: newPhotos.slice(0, 6), ...fields });
    return nid;
  }
  async deleteFishingSpot(sid: string) {
    const me = this.me();
    const s = this.fishingSpots.find((x) => x.id === sid);
    if (!s) return;
    if (s.author_id !== me && !(await this.myRoles()).length) throw new Error('forbidden');
    this.fishingSpots = this.fishingSpots.filter((x) => x.id !== sid);
  }
  async reviewFishingSpot(sid: string, decision: 'approve' | 'reject', reason: string | undefined, seenUpdatedAt: string) {
    this.me();
    if (!(await this.myRoles()).length) throw new Error('forbidden');
    if (decision === 'reject' && !reason?.trim()) throw new Error('reason required');
    const s = this.fishingSpots.find((x) => x.id === sid);
    if (!s) throw new Error('spot not found');
    if (s.updated_at !== seenUpdatedAt) throw new Error('spots.err.changed');
    s.updated_at = now();
    s.status = decision === 'approve' ? 'published' : 'rejected';
    s.rejection_reason = decision === 'reject' ? reason!.trim().slice(0, 500) : null;
  }
  async seasonSpeciesReports(season: FishingSeason, cityId?: string | null) {
    const n: Record<string, number> = {};
    for (const s of this.fishingSpots) {
      if (s.status !== 'published' || s.is_removed || !this.canSeeSpot(s) || (cityId && s.city_id !== cityId)) continue;
      for (const x of s.species) if (x.seasons.includes(season)) n[x.species_id] = (n[x.species_id] ?? 0) + 1;
    }
    return Object.entries(n).map(([species_id, spot_count]) => ({ species_id, spot_count })).sort((a, b) => b.spot_count - a.spot_count || a.species_id.localeCompare(b.species_id));
  }
  async listSpeciesBaits() { return [] as SpeciesBait[]; } // aucune donnée vérifiée n'est inventée en démo
  async listAlertRules() { this.me(); return this.rules; }
  async saveAlertRule(r: StoredAlertRule) {
    this.me();
    if (r.id && !r.id.startsWith('new')) this.rules = this.rules.map((x) => (x.id === r.id ? r : x));
    else this.rules.push({ ...r, id: id() });
  }
  async deleteAlertRule(rid: string) { this.rules = this.rules.filter((r) => r.id !== rid); }
  async listNotifications() { return [...this.notifications].sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async markNotificationRead(nid: string) { const x = this.notifications.find((y) => y.id === nid); if (x) x.read_at = now(); }
  async addLocalNotification(nn: Omit<AppNotification, 'id' | 'read_at' | 'created_at'> & { dedup_key: string }) {
    if (this.notifications.some((x) => x.dedup_key === nn.dedup_key)) return false;
    this.notifications.push({ ...nn, id: id(), read_at: null, created_at: now() });
    return true;
  }
  async registerPushToken() {}

  // messaging
  async listConversations(): Promise<Conversation[]> {
    const me = this.me();
    return this.convs.filter((c) => c.members.includes(me)).map((c) => {
      const other = c.members.find((m) => m !== me)!;
      const msgs = this.messages.filter((m) => m.conversation_id === c.id);
      const last = msgs[msgs.length - 1];
      return { id: c.id, other: { id: other, username: this.profiles.find((p) => p.id === other)?.username ?? '?' }, last_message: last?.body ?? null, last_at: last?.created_at ?? null };
    });
  }
  async startConversation(uid: string) {
    const me = this.me();
    const target = this.profiles.find((p) => p.id === uid);
    if (!target || this.blocked(me, uid)) throw new Error('blocked');
    if (target.allow_dm === 'nobody') throw new Error('Ce membre n\'accepte pas les messages');
    if (target.allow_dm === 'followers' && !this.follows.some((f) => f.a === me && f.b === uid && f.status === 'accepted')) throw new Error('Ce membre accepte uniquement les messages de ses abonnés');
    const ex = this.convs.find((c) => c.members.includes(me) && c.members.includes(uid));
    if (ex) return ex.id;
    const cid = id(); this.convs.push({ id: cid, members: [me, uid] }); return cid;
  }
  async listMessages(cid: string) { return this.messages.filter((m) => m.conversation_id === cid); }
  async sendMessage(cid: string, body: string) { this.messages.push({ id: id(), conversation_id: cid, sender_id: this.me(), body, created_at: now() }); }

  // reference data (seed from @bhar/core)
  async listSpecies() { return SPECIES; }
  async listRegulations() { return this.regulations; }
  async listCalendar() { return this.calendar; }
  async listSources(): Promise<DataSource[]> {
    return [
      { id: 'open-meteo-marine', name: 'Open-Meteo Marine API', url: 'https://open-meteo.com/en/docs/marine-weather-api', kind: 'model', terms: 'Gratuit non commercial, attribution', free_tier: '10 000 appels/jour', limitations: 'Grille ~8 km ; pas pour la navigation', status: 'active', last_checked: '2026-11-17' },
      { id: 'open-meteo-weather', name: 'Open-Meteo Forecast API', url: 'https://open-meteo.com/en/docs', kind: 'model', terms: 'Idem', free_tier: '10 000 appels/jour', limitations: 'Pas un avertissement officiel', status: 'active', last_checked: '2026-11-17' },
      { id: 'copernicus-marine', name: 'Copernicus Marine Service', url: 'https://marine.copernicus.eu', kind: 'model', terms: 'Compte gratuit requis', free_tier: 'Gratuit', limitations: 'Intégration prévue côté serveur', status: 'planned', last_checked: '2026-11-17' },
      { id: 'dgm', name: 'Direction Générale de la Météorologie', url: 'https://www.marocmeteo.ma', kind: 'official', terms: 'Bulletins officiels', free_tier: '—', limitations: 'Pas d\'API publique identifiée', status: 'planned', last_checked: '2026-11-17' },
    ];
  }

  // admin
  async listReports() { return this.reports.filter((r) => r.status === 'open'); }
  async getReportTarget(type: string, tid: string): Promise<ReportTarget | null> {
    const who = (uid: string) => this.profiles.find((x) => x.id === uid)?.username ?? null;
    if (type === 'post') {
      const p = this.posts.find((x) => x.id === tid);
      return p ? { author_id: p.author_id, author: who(p.author_id), title: null, text: p.body, photo_url: p.media.find((m) => m.kind === 'image')?.url ?? null, created_at: p.created_at, removed: p.is_removed, href: `/post/${p.id}` } : null;
    }
    if (type === 'fishing_spot') {
      const f = await this.getFishingSpot(tid);
      return f ? { author_id: f.author_id, author: f.username, title: f.name, text: f.description, photo_url: f.photos[0]?.url ?? null, created_at: f.created_at, removed: f.status !== 'published', href: `/mesayed/${f.id}` } : null;
    }
    if (type === 'comment') {
      const c = this.comments.find((x) => x.id === tid);
      return c ? { author_id: c.author_id, author: who(c.author_id), title: null, text: c.body, photo_url: null, created_at: c.created_at, removed: false, href: `/post/${c.post_id}` } : null;
    }
    if (type === 'user') {
      const u = this.profiles.find((x) => x.id === tid);
      return u ? { author_id: u.id, author: u.username, title: u.display_name, text: u.bio, photo_url: u.avatar_url, created_at: null, removed: !!u.is_suspended, href: `/user/${u.id}` } : null;
    }
    if (type === 'group') {
      const g = this.groups.find((x) => x.id === tid);
      return g ? { author_id: null, author: null, title: g.name, text: g.description, photo_url: null, created_at: null, removed: false, href: `/group/${tid}` } : null;
    }
    if (type === 'message') {
      const m = this.messages.find((x) => x.id === tid);
      return m ? { author_id: m.sender_id, author: who(m.sender_id), title: null, text: m.body, photo_url: null, created_at: m.created_at, removed: false, href: null } : null;
    }
    return null;
  }
  async moderate(target_type: string, target_id: string, action: string) {
    if (target_type === 'post') { const p = this.posts.find((x) => x.id === target_id); if (p) p.is_removed = action === 'remove'; }
    if (target_type === 'user') { const p = this.profiles.find((x) => x.id === target_id); if (p) p.is_suspended = action === 'suspend'; }
    this.reports.filter((r) => r.target_id === target_id).forEach((r) => (r.status = action === 'dismiss_report' ? 'dismissed' : 'resolved'));
  }
  async upsertRegulation(r: RegulationRecord) {
    if (r.verification === 'verified' && (!r.officialSource || !r.verifiedAt)) throw new Error('Une règle vérifiée exige une source officielle et une date');
    this.regulations = [...this.regulations.filter((x) => x.id !== r.id), r];
  }
  async upsertCalendar(e: CalendarEntry) {
    if (e.verification === 'verified' && !e.sources.length) throw new Error('Une entrée vérifiée exige une source');
    this.calendar.push(e);
  }
  async updateSpeciesField() { throw new Error('Mode démo : édition des espèces disponible avec le backend Supabase'); }
  async getSetting(key: string) { return this.settings[key] ?? null; }
  async setSetting(key: string, value: unknown) { this.settings[key] = value; }

  async assistant() { return null; } // computed on-device in demo mode
  async catchConditions() { return null; }
  marineForecastUrl() { return null; }
}
