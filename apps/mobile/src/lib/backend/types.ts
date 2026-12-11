import type {
  LocationVisibility, Technique, Lang, AlertRule, Species, RegulationRecord, CalendarEntry,
  BBox, FishingSeason, SourceRef, SpotFilters, SpotInput, SpotLocationVisibility, SpotPlaceType, SpotStatus, SpotTechnique,
} from '@bhar/core';

export type PostType = 'text' | 'catch' | 'trip' | 'tip' | 'question' | 'observation';

export interface Liker { user_id: string; username: string; display_name: string | null; avatar_url: string | null }

export interface Profile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  region_id: string | null;
  techniques: Technique[];
  favorite_species: string[];
  experience_level: 'beginner' | 'intermediate' | 'advanced' | 'expert' | null;
  is_private: boolean;
  show_catch_stats: boolean;
  allow_dm: 'everyone' | 'followers' | 'nobody';
  language: Lang;
  is_suspended?: boolean;
}

export interface ProfileStats { followers: number; following: number; posts: number }

export interface Media { path: string; url: string; kind: 'image' | 'video' }

export interface Post {
  id: string;
  author_id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  /** Compte de l'équipe Mouja (badge ; ses photos sont des images d'illustration) */
  author_is_team?: boolean;
  type: PostType;
  body: string | null;
  species_id: string | null;
  technique: Technique | null;
  region_id: string | null;
  group_id: string | null;
  shared_post_id: string | null;
  location_visibility: LocationVisibility;
  public_lat: number | null;
  public_lon: number | null;
  publish_at: string;
  caught_at: string | null;
  catch_size_cm: number | null;
  catch_weight_kg: number | null;
  bait: string | null;
  conditions_observed: Record<string, unknown> | null;
  conditions_model: Record<string, unknown> | null;
  is_removed: boolean;
  created_at: string;
  reaction_count: number;
  comment_count: number;
  reacted_by_me: boolean;
  saved_by_me: boolean;
  media: Media[];
}

export interface NewPost {
  type: PostType;
  body: string;
  species_id?: string | null;
  technique?: Technique | null;
  region_id?: string | null;
  group_id?: string | null;
  shared_post_id?: string | null;
  location?: { lat: number; lon: number } | null;
  location_visibility: LocationVisibility;
  publish_at?: string | null;
  caught_at?: string | null;
  catch_size_cm?: number | null;
  catch_weight_kg?: number | null;
  bait?: string | null;
  conditions_observed?: Record<string, unknown> | null;
  conditions_model?: Record<string, unknown> | null;
  mediaUris?: { uri: string; kind: 'image' | 'video'; mime?: string }[];
}

export interface Comment { id: string; post_id: string; author_id: string; username: string; body: string; created_at: string }

export interface Group {
  id: string; slug: string; name: string; description: string | null;
  kind: 'city' | 'region' | 'technique' | 'species' | 'type';
  region_id: string | null; technique: Technique | null; species_id: string | null; is_private: boolean;
  member_count?: number; my_role?: 'owner' | 'moderator' | 'member' | null; my_status?: 'active' | 'pending' | null;
}

export interface Observation {
  id: string; author_id: string; username: string; region_id: string | null; place_id: string | null;
  location_visibility: LocationVisibility; public_lat: number | null; public_lon: number | null;
  observed_at: string; sea_state: string | null; visibility_m: number | null; current_strength: string | null;
  fish_presence: string | null; fish_activity: string | null; access_state: string | null; body: string | null; created_at: string;
}
export type NewObservation = Omit<Observation, 'id' | 'author_id' | 'username' | 'public_lat' | 'public_lon' | 'created_at'> & { location?: { lat: number; lon: number } | null };

export interface CatchEntry {
  id: string; caught_at: string; species_id: string | null; technique: Technique | null; size_cm: number | null; weight_kg: number | null;
  bait: string | null; spot_name?: string | null; lat: number | null; lon: number | null; notes: string | null; photo_paths: string[];
  conditions_observed: Record<string, unknown> | null; conditions_model: Record<string, unknown> | null; model_consent: boolean;
}

export interface Spot { id: string; name: string; lat: number; lon: number; notes: string | null }

// ---------- Mesayed (spots de pêche communautaires) ----------
export interface FishingSpotSpecies { species_id: string; seasons: FishingSeason[]; baits: string | null; bait_note: string | null }

export interface FishingSpotSummary {
  id: string; author_id: string; username: string; city_id: string; name: string;
  place_type: SpotPlaceType; techniques: SpotTechnique[]; description: string;
  location_visibility: SpotLocationVisibility; public_lat: number | null; public_lon: number | null;
  status: SpotStatus; rejection_reason: string | null; created_at: string; updated_at: string;
  species_ids: string[]; cover_url: string | null; photo_count: number;
}
export interface FishingSpot extends FishingSpotSummary {
  access_info: string | null; dangers: string | null; best_time: string | null;
  /** Champs de l'indice de clarté (null = inconnu). */
  depth_m?: number | null; shore_facing_deg?: number | null; near_river?: boolean | null;
  species: FishingSpotSpecies[];
  photos: Media[];
  /** Coordonnées exactes : renvoyées à l'auteur uniquement (RLS). */
  exact: { lat: number; lon: number } | null;
}
export interface FishingSpotDraft extends SpotInput {
  newPhotos: { uri: string; mime?: string }[];
  removePhotoPaths: string[];
}
/** Texte et type d'un spot, modifiables par l'équipe (admin / modérateur) sans toucher position, photos ni poissons. */
export type FishingSpotInfo = Pick<FishingSpot, 'name' | 'place_type' | 'techniques' | 'description' | 'access_info' | 'dangers' | 'best_time'>;
export interface SpotCursor { before: string; before_id: string }
export interface SpotPage { items: FishingSpotSummary[]; next: SpotCursor | null }
export interface SpotQuery extends SpotFilters { mine?: boolean; status?: SpotStatus | null }
export interface SpeciesBait {
  id: string; species_id: string; bait_fr: string; bait_ar: string; explanation_fr: string | null; explanation_ar: string | null;
  seasons: FishingSeason[]; sources: SourceRef[]; verified_at: string;
}

export interface AppNotification { id: string; kind: string; title: string; body: string; data: Record<string, unknown>; read_at: string | null; created_at: string }

export interface Conversation { id: string; other: { id: string; username: string }; last_message: string | null; last_at: string | null }
export interface Message { id: string; conversation_id: string; sender_id: string; body: string; created_at: string }

/** Ce qui a été signalé, pour que l'équipe juge sur pièce (texte, photo, auteur). null = introuvable ou supprimé. */
export interface ReportTarget {
  author_id: string | null; author: string | null; title: string | null; text: string | null;
  photo_url: string | null; created_at: string | null; removed: boolean;
  /** Page de l'app où voir l'élément en entier (null si aucune). */
  href: string | null;
}

export interface Report { id: string; target_type: string; target_id: string; reason: string; details: string | null; status: string; created_at: string; reporter_id: string }
export type ReportReason = 'spam' | 'harassment' | 'illegal_fishing' | 'protected_species' | 'dangerous' | 'fake_account' | 'private_location' | 'other';

export interface DataSource { id: string; name: string; url: string; kind: string; terms: string | null; free_tier: string | null; limitations: string | null; status: string; last_checked: string | null }

export interface FeedFilters { region_id?: string | null; technique?: Technique | null; species_id?: string | null; type?: PostType | null; group_id?: string | null; author_id?: string | null; saved?: boolean; following?: boolean }

export interface Session { userId: string; email: string | null }
export type Role = 'admin' | 'moderator' | 'editor';
export type OAuthProvider = 'google' | 'apple';
/** Sign-in methods switched on in the backend (Supabase → Authentication → Providers). */
export interface AuthMethods { google: boolean; phone: boolean; email: boolean }
/** `redirecting` = the browser left the page (web OAuth); the session arrives on return. */
export type OAuthResult = 'signed_in' | 'cancelled' | 'redirecting';

export type StoredAlertRule = AlertRule & { place_id?: string | null };

/** Single interface used by every screen — Supabase in production, in-memory in demo mode. */
export interface Backend {
  readonly mode: 'supabase' | 'demo';
  // auth
  getSession(): Promise<Session | null>;
  onAuthChange(cb: (s: Session | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string, username: string, lang: Lang): Promise<{ needsConfirmation: boolean }>;
  /** Google / Apple: signs in, or creates the account on first use. */
  signInWithProvider(provider: OAuthProvider, lang: Lang): Promise<OAuthResult>;
  /** Phone (E.164, see core `normalizePhone`): sends a 6-digit SMS code; account created on first verification. */
  sendPhoneOtp(phone: string, lang: Lang): Promise<void>;
  verifyPhoneOtp(phone: string, code: string): Promise<void>;
  /** E-mail: sends a code (no password); account created on first verification. */
  sendEmailOtp(email: string, lang: Lang): Promise<void>;
  verifyEmailOtp(email: string, code: string): Promise<void>;
  /** Which sign-in buttons to show. Never throws: if unknown, everything is shown. */
  authMethods(): Promise<AuthMethods>;
  resetPassword(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  signOut(): Promise<void>;
  myRoles(): Promise<Role[]>;
  // profiles
  getProfile(id: string): Promise<Profile | null>;
  /** Members whose username or display name contains `query` (≥ 2 characters); suspended accounts excluded. */
  searchProfiles(query: string): Promise<Profile[]>;
  updateMyProfile(p: Partial<Profile>): Promise<void>;
  getStats(id: string): Promise<ProfileStats>;
  followState(id: string): Promise<'none' | 'pending' | 'accepted'>;
  follow(id: string): Promise<void>;
  unfollow(id: string): Promise<void>;
  block(id: string): Promise<void>;
  publicCatchStats(id: string): Promise<{ total: number; species: Record<string, number> } | null>;
  exportMyData(): Promise<unknown>;
  deleteMyAccount(): Promise<void>;
  // feed
  listPosts(f: FeedFilters, before?: string | null, limit?: number): Promise<Post[]>;
  getPost(id: string): Promise<Post | null>;
  createPost(p: NewPost): Promise<string>;
  deletePost(id: string): Promise<void>;
  react(id: string, on: boolean): Promise<void>;
  /** Qui a aimé une publication (plus récent d'abord). */
  postLikers(postId: string): Promise<Liker[]>;
  save(id: string, on: boolean): Promise<void>;
  listComments(postId: string): Promise<Comment[]>;
  addComment(postId: string, body: string): Promise<void>;
  report(target_type: string, target_id: string, reason: ReportReason, details?: string): Promise<void>;
  // groups
  listGroups(): Promise<Group[]>;
  getGroup(id: string): Promise<Group | null>;
  createGroup(g: Pick<Group, 'name' | 'slug' | 'description' | 'kind' | 'region_id' | 'technique' | 'species_id' | 'is_private'>): Promise<string>;
  joinGroup(id: string): Promise<void>;
  leaveGroup(id: string): Promise<void>;
  // observations
  listObservations(region_id?: string | null): Promise<Observation[]>;
  createObservation(o: NewObservation): Promise<void>;
  // personal
  listCatches(): Promise<CatchEntry[]>;
  /** `id` facultatif : fourni par le carnet hors ligne pour que l'envoi soit idempotent. */
  createCatch(c: Omit<CatchEntry, 'id'> & { id?: string }): Promise<void>;
  deleteCatch(id: string): Promise<void>;
  listSpots(): Promise<Spot[]>;
  createSpot(s: Omit<Spot, 'id'>): Promise<void>;
  deleteSpot(id: string): Promise<void>;
  listAlertRules(): Promise<StoredAlertRule[]>;
  saveAlertRule(r: StoredAlertRule): Promise<void>;
  deleteAlertRule(id: string): Promise<void>;
  listNotifications(): Promise<AppNotification[]>;
  markNotificationRead(id: string): Promise<void>;
  addLocalNotification(n: Omit<AppNotification, 'id' | 'read_at' | 'created_at'> & { dedup_key: string }): Promise<boolean>;
  registerPushToken(token: string, platform: 'ios' | 'android' | 'web'): Promise<void>;
  // messaging
  listConversations(): Promise<Conversation[]>;
  startConversation(userId: string): Promise<string>;
  listMessages(conversationId: string): Promise<Message[]>;
  sendMessage(conversationId: string, body: string): Promise<void>;
  // Mesayed — spots de pêche
  listSpotCityCounts(): Promise<Record<string, number>>;
  /** Pagination par curseur ; `bbox` = zone visible de la carte (limite plus haute). */
  searchFishingSpots(q: SpotQuery, opts?: { bbox?: BBox | null; cursor?: SpotCursor | null; limit?: number }): Promise<SpotPage>;
  getFishingSpot(id: string): Promise<FishingSpot | null>;
  /** Création (sans id) ou modification ; renvoie l'id. Valide avec `validateSpot` avant l'envoi. */
  saveFishingSpot(d: FishingSpotDraft, id?: string): Promise<string>;
  deleteFishingSpot(id: string): Promise<void>;
  /** Équipe : corriger le texte d'un spot d'un membre (le statut ne change pas). */
  updateFishingSpotInfo(id: string, info: FishingSpotInfo): Promise<void>;
  /** `seenUpdatedAt` = version affichée au modérateur : refus ("spots.err.changed") si l'auteur a modifié le spot entre-temps. */
  reviewFishingSpot(id: string, decision: 'approve' | 'reject', reason: string | undefined, seenUpdatedAt: string): Promise<void>;
  seasonSpeciesReports(season: FishingSeason, cityId?: string | null): Promise<{ species_id: string; spot_count: number }[]>;
  /** Appâts de référence : uniquement les entrées vérifiées avec source. */
  listSpeciesBaits(): Promise<SpeciesBait[]>;
  // reference data
  listSpecies(): Promise<Species[]>;
  listRegulations(): Promise<RegulationRecord[]>;
  listCalendar(): Promise<CalendarEntry[]>;
  listSources(): Promise<DataSource[]>;
  // admin
  listReports(): Promise<Report[]>;
  /** Contenu signalé (équipe uniquement, droits du serveur). */
  getReportTarget(target_type: string, target_id: string): Promise<ReportTarget | null>;
  moderate(target_type: string, target_id: string, action: string, note?: string): Promise<void>;
  upsertRegulation(r: RegulationRecord): Promise<void>;
  upsertCalendar(e: CalendarEntry): Promise<void>;
  updateSpeciesField(id: string, field: string, value: unknown): Promise<void>;
  getSetting(key: string): Promise<unknown>;
  setSetting(key: string, value: unknown): Promise<void>;
  // server-side helpers
  assistant(question: string, lang: Lang, placeId?: string): Promise<import('@bhar/core').AssistantAnswer | null>;
  catchConditions(lat: number, lon: number, caughtAt: string): Promise<Record<string, unknown> | null>;
  marineForecastUrl(): string | null;
}
