import type { GuideText } from './guides.ts';
import type { GuideTechnique, RigId } from './smart_guide_data.ts';

/**
 * Fiches « pêche à la canne » des espèces (Guide malin V2 et nouvelle fiche espèce).
 *
 * Règle absolue : aucune information sans source. Chaque élément garde sa source, sa zone
 * géographique, sa date de vérification et sa confiance. Ce qui n'a pas de source n'est pas saisi :
 * l'écran affiche alors « Données non vérifiées pour cette région ».
 *
 * Les noms (français, arabe, darija, scientifique) restent dans species.ts. La réglementation reste
 * dans les champs `VerifiedField` de species.ts (affichée seulement si vérifiée).
 */

/** Zone géographique à laquelle s'applique une information. */
export type Geography = 'ma_atlantic' | 'ma_mediterranean' | 'morocco' | 'mediterranean' | 'ne_atlantic' | 'europe' | 'global' | 'other';
export type Confidence = 'high' | 'medium' | 'low';
export type Coast = 'atlantic' | 'mediterranean';

export interface ProfileSource {
  id: string;
  title: string;
  url: string;
  publisher: string | null;
  /** Date de publication (AAAA ou AAAA-MM-JJ) si la source l'indique. */
  published: string | null;
  /** Date à laquelle MOUJA a lu la source. */
  accessed: string;
  kind: 'official' | 'scientific' | 'reference_db' | 'local_usage' | 'secondary';
  geography: Geography;
}

/** Une information sourcée. `verification` : 'verified' seulement après relecture par un éditeur MOUJA. */
export interface Sourced<T> {
  value: T;
  sources: string[];
  geography: Geography;
  confidence: Confidence;
  verifiedAt: string;
  verification: 'verified' | 'to_verify';
  /** Extrait mot pour mot de la source (pour la relecture, pas affiché en entier). */
  quote?: string;
}
export type SourcedText = Sourced<GuideText>;

/** Les 4 notions du calendrier, à ne jamais confondre. */
export type CalendarRow = 'presence' | 'feeding' | 'spawning' | 'rod_season';
/**
 * Marque d'un mois :
 *  - 'favorable' (vert) : période documentée favorable ;
 *  - 'possible' (bleu) : période possible / présence documentée ;
 *  - 'biological' (orange) : reproduction ou transition biologique importante ;
 *  - null (gris) : pas d'information sourcée pour ce mois.
 */
export type MonthMark = 'favorable' | 'possible' | 'biological' | null;

export interface CalendarLine {
  row: CalendarRow;
  /** true si la source ne précise pas la région (donnée générale) : affiché « indicatif ». */
  indicative: boolean;
  geography: Geography;
  /** 12 valeurs, janvier → décembre. */
  months: MonthMark[];
  sources: string[];
  confidence: Confidence;
  verifiedAt: string;
  note?: GuideText;
}

export interface CoastCalendar {
  coast: Coast;
  lines: CalendarLine[];
  /** true si les mois viennent d'une source qui ne couvre pas précisément cette côte (indicatif). */
  indicative: boolean;
}

export type ConditionParam = 'wave_height' | 'wave_period' | 'wave_direction' | 'wind_speed' | 'wind_direction' | 'current' | 'clarity' | 'water_temp' | 'tide' | 'location';
export type ConditionRating = 'favorable' | 'less_favorable' | 'unsuitable';

/** Condition décrite PAR UNE SOURCE pour cette espèce (jamais un seuil universel inventé). */
export interface SpeciesCondition extends SourcedText {
  param: ConditionParam;
  technique: GuideTechnique | null;
  rating: ConditionRating;
}

export interface SpeciesTechnique {
  technique: GuideTechnique;
  sources: string[];
  geography: Geography;
  confidence: Confidence;
  verifiedAt: string;
}

export interface SpeciesRig {
  technique: GuideTechnique;
  rig: RigId;
  sources: string[];
  geography: Geography;
  confidence: Confidence;
  verifiedAt: string;
}

/** Matériel documenté pour l'espèce (par technique si la source le précise). */
export interface SpeciesGear extends SourcedText {
  kind: 'hook' | 'main_line' | 'leader' | 'sinker' | 'rod' | 'reel';
  technique: GuideTechnique | null;
}

export interface FishingProfile {
  speciesId: string;
  group: 'fish' | 'cephalopod';
  /** Ordre éditorial (pas un classement de popularité mesuré). null = « autres espèces ». */
  editorialRank: number | null;
  tier: 1 | 2 | 3 | null;
  // A. Noms locaux relevés (transcriptions des sources, non vérifiés)
  localNames: SourcedText[];

  // B. Habitat et comportement
  habitat: SourcedText[];
  seabed: SourcedText[];
  depth: SourcedText[];
  behavior: SourcedText[];
  /** Saisons décrites sans mois précis (« en été »…) : affichées en texte, jamais converties en mois. */
  seasonNotes: SourcedText[];

  // D. Alimentation (régime naturel ≠ appâts des pêcheurs)
  diet: SourcedText[];
  baits: SourcedText[];
  lures: SourcedText[];
  presentation: SourcedText[];

  // E. Techniques, montages, matériel
  techniques: SpeciesTechnique[];
  /** Ce que les sources disent des techniques et montages, mot pour mot résumé. */
  techniqueNotes: SourcedText[];
  rigNotes: SourcedText[];
  rigs: SpeciesRig[];
  gear: SpeciesGear[];

  // C. Conditions décrites par les sources
  conditions: SpeciesCondition[];

  // F. Calendriers
  calendars: CoastCalendar[];

  /**
   * Textes réglementaires trouvés mais NON vérifiés (en vigueur ? applicables à la pêche de loisir ?).
   * Jamais affichés comme règle : la réglementation affichée vient des champs vérifiés de species.ts.
   */
  regulationNotes: SourcedText[];
}

export { PROFILE_SOURCES, FISHING_PROFILES } from './fishing_profiles_data.ts';
import { PROFILE_SOURCES, FISHING_PROFILES } from './fishing_profiles_data.ts';

export const profileFor = (speciesId: string): FishingProfile | null => FISHING_PROFILES.find((p) => p.speciesId === speciesId) ?? null;
export const profileSource = (id: string): ProfileSource | null => PROFILE_SOURCES.find((s) => s.id === id) ?? null;

/** Profil vide : tout est « non vérifié ». Sert aux espèces sans fiche et aux tests. */
export function emptyProfile(speciesId: string, group: FishingProfile['group'] = 'fish'): FishingProfile {
  return {
    speciesId, group, editorialRank: null, tier: null, localNames: [],
    habitat: [], seabed: [], depth: [], behavior: [], seasonNotes: [],
    diet: [], baits: [], lures: [], presentation: [], techniques: [], techniqueNotes: [], rigNotes: [], rigs: [], gear: [], conditions: [], calendars: [],
    regulationNotes: [],
  };
}

/** Calendrier vide (12 mois gris). */
export const greyMonths = (): MonthMark[] => Array.from({ length: 12 }, () => null);

/**
 * Ordre éditorial de la liste des espèces (fourni par le propriétaire le 03/12/2026).
 * C'est un ordre éditorial initial, PAS un classement de popularité mesuré.
 * Les céphalopodes forment un groupe à part. Les ids absents de species.ts sont ignorés.
 */
export const EDITORIAL_ORDER: { speciesId: string; tier: 1 | 2 | 3; group: 'fish' | 'cephalopod' }[] = [
  // Sar (chergho) et loup (der3i) en tête : choix de la propriétaire (07/12/2026), les plus pêchés à la canne selon elle.
  ...['sar', 'loup', 'dorade-royale', 'marbre', 'bogue', 'mulet', 'pageot', 'rouget'].map((speciesId) => ({ speciesId, tier: 1 as const, group: 'fish' as const })),
  ...['tassergal', 'bonite', 'barracuda', 'seriole', 'liche', 'dente'].map((speciesId) => ({ speciesId, tier: 2 as const, group: 'fish' as const })),
  ...['congre', 'courbine', 'ombrine', 'pagre', 'merou', 'chinchard'].map((speciesId) => ({ speciesId, tier: 3 as const, group: 'fish' as const })),
  ...['calamar', 'seiche'].map((speciesId) => ({ speciesId, tier: 1 as const, group: 'cephalopod' as const })),
];
export const CEPHALOPOD_IDS = new Set(['calamar', 'seiche', 'poulpe']);

/** Trie des espèces : ordre éditorial d'abord (P1, P2, P3), puis les autres par nom ; céphalopodes à part. */
export function sortByEditorialOrder<T extends { id: string; frName: string }>(list: T[]): { fish: T[]; cephalopods: T[] } {
  const rank = (id: string) => { const i = EDITORIAL_ORDER.findIndex((x) => x.speciesId === id); return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
  const sorted = [...list].sort((a, b) => rank(a.id) - rank(b.id) || a.frName.localeCompare(b.frName, 'fr'));
  return { fish: sorted.filter((s) => !CEPHALOPOD_IDS.has(s.id)), cephalopods: sorted.filter((s) => CEPHALOPOD_IDS.has(s.id)) };
}
export const editorialTier = (id: string): 1 | 2 | 3 | null => EDITORIAL_ORDER.find((x) => x.speciesId === id && x.group === 'fish')?.tier ?? null;

/** Côtes marocaines pour lesquelles la fiche a au moins une information sourcée (filtre de la liste). */
export function profileCoasts(p: FishingProfile | null): Coast[] {
  if (!p) return [];
  const items = [...p.localNames, ...p.habitat, ...p.seabed, ...p.depth, ...p.behavior, ...p.seasonNotes, ...p.diet, ...p.baits, ...p.lures, ...p.techniqueNotes, ...p.rigNotes];
  const out = new Set<Coast>();
  for (const x of items) {
    if (x.geography === 'ma_atlantic') out.add('atlantic');
    if (x.geography === 'ma_mediterranean') out.add('mediterranean');
  }
  for (const c of p.calendars) if (c.lines.some((l) => !l.indicative)) out.add(c.coast);
  return [...out];
}
