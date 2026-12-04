/**
 * Guide « Apnée & chasse sous-marine » — types.
 *
 * Chaque point est soit :
 *  - 'documented' : repris d'une source citée (id dans APNEA_SOURCES), avec l'extrait mot pour mot
 *    dans `quote` (pour la relecture) ;
 *  - 'general' : conseil pédagogique général de Lmaria, affiché comme tel (« Conseil général »),
 *    jamais présenté comme une règle ni comme une donnée mesurée.
 * Tout le contenu est en statut « à vérifier » tant qu'un éditeur Lmaria ne l'a pas relu.
 * Aucune règle juridique marocaine n'est affichée comme règle si elle n'est pas confirmée en vigueur.
 */
export interface LText { fr: string; ar: string; dar: string }
export type Basis = 'documented' | 'general';

export interface ApneaSource {
  id: string;
  title: string;
  publisher: string;
  url: string;
  published: string | null;
  accessed: string;
  kind: 'official' | 'federation' | 'medical' | 'reference_db' | 'secondary';
  /** Portée : une règle française ou américaine n'est jamais présentée comme marocaine. */
  scope: 'international' | 'morocco' | 'france' | 'usa' | 'europe';
  note?: string;
}

export interface GuidePoint {
  text: LText;
  basis: Basis;
  sources: string[];
  quote?: string;
}

/** Repère de difficulté Lmaria (pédagogique, pas une norme) : 1 = découverte … 5 = expert. */
export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface DisciplineProfile {
  id: string;
  code: string;
  icon: string;
  name: LText;
  family: 'pool' | 'depth';
  /** Statut AIDA : discipline de compétition, record uniquement, ou plus homologuée. */
  status: 'competition' | 'record_only' | 'not_sanctioned';
  difficulty: Difficulty;
  /** Pratique réservée aux athlètes encadrés : jamais présentée comme une activité de loisir. */
  expertOnly: boolean;
  what: GuidePoint[];
  how: GuidePoint[];
  equipment: GuidePoint[];
  skills: GuidePoint[];
  physical: GuidePoint[];
  environment: GuidePoint[];
  risks: GuidePoint[];
}

export interface SpearSpeciesLink {
  speciesId: string;
  /** Pourquoi cette espèce est liée à ce style (habitat documenté…). */
  why: LText;
  basis: Basis;
  sources: string[];
}

export interface SpearStyleProfile {
  id: string;
  icon: string;
  name: LText;
  difficulty: Difficulty;
  expertOnly: boolean;
  description: GuidePoint[];
  environment: GuidePoint[];
  equipment: GuidePoint[];
  experience: GuidePoint[];
  techniques: GuidePoint[];
  conditions: GuidePoint[];
  dangers: GuidePoint[];
  species: SpearSpeciesLink[];
}

/** Fiche espèce pour la chasse : complète les fiches pêche (fishing_profiles) sans les dupliquer. */
export interface SpearSpeciesNote {
  speciesId: string;
  points: GuidePoint[];
  /** Statut de protection / texte réglementaire trouvé : affiché « à vérifier », jamais comme règle. */
  protection: GuidePoint[];
}

export interface SafetyRule { id: string; icon: string; text: LText; basis: Basis; sources: string[]; quote?: string }

export interface ConditionExplainer { param: string; icon: string; text: LText; basis: Basis; sources: string[]; quote?: string }
