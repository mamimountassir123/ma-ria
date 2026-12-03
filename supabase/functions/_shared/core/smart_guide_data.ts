import type { GuideRig, GuideText, RigDiagramId } from './guides.ts';
import type { Activity } from './types.ts';

/**
 * GUIDE MALIN V2 — données (séparées du moteur `smart_guide.ts`).
 *
 * Règles du projet :
 *  - Chaque règle « condition → montage / conseil » cite au moins une source lue (ids `S*` de
 *    `GUIDE_SOURCES` dans guides.ts, ids `G*` de `RIG_SOURCES` ci-dessous). Aucune règle sans source.
 *  - Les classes de conditions (calme / modérée / forte) ne sont PAS des seuils universels : ce sont
 *    les seuils de sécurité déjà validés pour l'activité (safety.ts), affichés « repère Lmaria ».
 *    Ce fichier ne contient aucun seuil chiffré de vagues, de vent ou de courant.
 *  - Les repères de matériel (poids, diamètres, tailles) viennent des sources et restent « à valider »
 *    pour les côtes marocaines tant qu'un pêcheur de terrain ne les a pas confirmés.
 */

/** Les 13 techniques proposées par le guide. */
export type GuideTechnique =
  | 'surfcasting' | 'spinning' | 'shore_jigging' | 'lrf' | 'eging' | 'float' | 'pelote'
  | 'bottom_rocks' | 'boat_bottom' | 'boat_jigging' | 'slow_jigging' | 'trolling' | 'popping';

export const GUIDE_TECHNIQUES: GuideTechnique[] = [
  'surfcasting', 'spinning', 'shore_jigging', 'lrf', 'eging', 'float', 'pelote',
  'bottom_rocks', 'boat_bottom', 'boat_jigging', 'slow_jigging', 'trolling', 'popping',
];

export type FishingLocation = 'sandy_beach' | 'rocky_shore' | 'exposed_rocks' | 'breakwater' | 'harbor' | 'estuary' | 'boat';
export const FISHING_LOCATIONS: FishingLocation[] = ['sandy_beach', 'rocky_shore', 'exposed_rocks', 'breakwater', 'harbor', 'estuary', 'boat'];

/** Nature du fond (renseignée par le spot ou déduite du lieu quand elle est évidente : plage = sable). */
export type Seabed = 'sand' | 'rock' | 'mixed' | 'mud' | 'seagrass';

const SHORE: FishingLocation[] = ['sandy_beach', 'rocky_shore', 'exposed_rocks', 'breakwater', 'harbor', 'estuary'];
const ROCKY: FishingLocation[] = ['rocky_shore', 'exposed_rocks', 'breakwater', 'harbor'];

/**
 * Lieux où la technique se pratique. C'est une définition (le surfcasting se pratique depuis une plage,
 * le jigging vertical depuis un bateau), pas une donnée biologique.
 */
export const TECHNIQUE_LOCATIONS: Record<GuideTechnique, FishingLocation[]> = {
  surfcasting: ['sandy_beach', 'estuary'],
  spinning: [...SHORE, 'boat'],
  shore_jigging: ['rocky_shore', 'exposed_rocks', 'breakwater', 'sandy_beach'],
  lrf: [...ROCKY, 'estuary'],
  eging: [...SHORE, 'boat'],
  float: SHORE,
  pelote: SHORE,
  bottom_rocks: ROCKY,
  boat_bottom: ['boat'],
  boat_jigging: ['boat'],
  slow_jigging: ['boat'],
  trolling: ['boat'],
  popping: [...SHORE, 'boat'],
};

/** Fond évident d'après le lieu (sinon inconnu). */
export const LOCATION_SEABED: Partial<Record<FishingLocation, Seabed>> = { sandy_beach: 'sand', rocky_shore: 'rock', exposed_rocks: 'rock' };

/**
 * Activité du moteur de sécurité utilisée pour un lieu + une technique. Les seuils de safety.ts ne sont
 * pas modifiés : le guide choisit seulement la grille déjà validée la plus proche de la situation.
 */
export function safetyActivityFor(technique: GuideTechnique, location: FishingLocation): Activity {
  if (location === 'boat') return 'boat';
  if (location === 'rocky_shore' || location === 'exposed_rocks' || location === 'breakwater') return 'rock_fishing';
  if (location === 'sandy_beach' && technique === 'surfcasting') return 'surfcasting';
  return 'shore';
}

/** Techniques qui ont besoin de la profondeur pour choisir un poids (jig, egi, plomb en bateau). */
export const DEPTH_SENSITIVE: GuideTechnique[] = ['shore_jigging', 'eging', 'boat_bottom', 'boat_jigging', 'slow_jigging'];

// ---------------------------------------------------------------------------------------------
// Montages
// ---------------------------------------------------------------------------------------------

/** Un montage = un schéma dessiné par l'app. */
export type RigId = RigDiagramId;

/** Sources supplémentaires propres au guide malin (en plus de GUIDE_SOURCES S1–S19). */
export interface RigSource { id: string; title: string; url: string; accessed: string; geography: string; publisher?: string | null; published?: string | null }
/** Sources lues le 03/12/2026 pour le Guide malin V2 (géographie indiquée : un repère français n'est pas une règle marocaine). */
export const RIG_SOURCES: RigSource[] = [
  { id: "G2", title: "NZ fishing rigs and knots: diagrams and when to use each", url: "https://www.fishspecies.nz/articles/fishing-rigs/", accessed: '2026-12-03', geography: "Nouvelle-Zélande", publisher: "Fish Species of New Zealand", published: "2026" },
  { id: "G30", title: "Shore Jigging in the UK: Metal Jigs, Gear and Technique", url: "https://britannictrade.co.uk/blogs/fishing-guides/shore-jigging-in-the-uk-metal-jigs-gear-and-technique", accessed: '2026-12-03', geography: "Royaume-Uni", publisher: "Britannic Trade (revendeur)", published: "2026" },
  { id: "G1", title: "Techniques de pêche au Maroc côte Méditerranée et Atlantique", url: "https://seamar.ma/techniques-de-peche-au-maroc-cote-mediterranee-et-atlantique/", accessed: '2026-12-03', geography: "Maroc", publisher: "Seamar.ma (Seamar Fishing)", published: null },
  { id: "G3", title: "Le Surf-casting au Maroc", url: "https://pecheurmaroc.ma/blogs/notre-blog/le-surf-casting-au-maroc", accessed: '2026-12-03', geography: "Maroc", publisher: "Pêcheur Maroc", published: "2021" },
  { id: "G4", title: "NOJO Surfcasting magazine, numéro 1 (janvier/juin 2025)", url: "https://cdnc.heyzine.com/files/uploaded/v2/f3d563997c533c004eae6faaed03d12fba813507.pdf", accessed: '2026-12-03', geography: "France", publisher: "Team NOJO (club de surfcasting, Arcachon / Bretagne sud)", published: "2025" },
  { id: "G5", title: "Pêche en surfcasting avec une mer agitée, une opportunité à saisir (Olivier Lalouf)", url: "https://www.peche.com/article/39181/savoir-dompter-une-mer-agitee-en-surfcasting", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2025" },
  { id: "G6", title: "Comment choisir son lest ou plomb de pêche en surfcasting ?", url: "https://www.decathlon.fr/c/htc/comment-choisir-son-lest-et-plomb-de-peche-en-surfcasting_c4331fb9-af7b-43ae-b6bd-39f1fe20b2e1", accessed: '2026-12-03', geography: "France", publisher: "Decathlon", published: null },
  { id: "G7", title: "Comment choisir son matériel pour débuter en surfcasting ?", url: "https://www.decathlon.fr/c/htc/comment-choisir-son-materiel-mer-pour-debuter-en-surfcasting_da288908-dba7-4d1f-9229-c5391f14f450", accessed: '2026-12-03', geography: "France", publisher: "Decathlon", published: null },
  { id: "G8", title: "Choisir la taille de sa turlutte pour pêcher les céphalopodes du bord (Antonin Perrotte-Duclos)", url: "https://www.peche.com/article/44638/choisir-la-taille-de-sa-turlutte-pour-pecher-les-cephalopodes-du-bord", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2025" },
  { id: "G9", title: "Pêche du sar au bouchon : montage, appâts et bons postes (Laurent Duclos)", url: "https://www.peche.com/article/52947/peche-du-sar-au-bouchon-montage-appats-et-bons-postes", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2026" },
  { id: "G10", title: "La pêche au casting jig (de 7gr à 30gr)", url: "https://conseilsport.decathlon.fr/la-peche-au-casting-jig-de-7gr-a-30gr", accessed: '2026-12-03', geography: "France", publisher: "Decathlon Conseil Sport", published: null },
  { id: "G11", title: "Tout ce qu'il faut savoir sur la pêche en slow jigging, une technique efficace (Antonin Perrotte-Duclos)", url: "https://www.peche.com/article/38866/tout-ce-qu-il-faut-savoir-sur-la-peche-en-slow-jigging-une-technique-moderne-et-efficace", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2026" },
  { id: "G12", title: "Le slow jigging exo, un matériel adapté à la profondeur pêchée (Maxime Bury)", url: "https://www.peche.com/article/41482/le-slow-jigging-exo-un-materiel-adapte-a-la-profondeur-pechee", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2026" },
  { id: "G13", title: "Pêche aux leurres en mer : les conseils essentiels pour bien débuter (Laurent Duclos)", url: "https://www.peche.com/article/52087/peche-aux-leurres-en-mer-les-conseils-essentiels-pour-bien-debuter", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2026" },
  { id: "G15", title: "Pulley Rig", url: "https://britishseafishing.co.uk/pulley-rig/", accessed: '2026-12-03', geography: "Royaume-Uni", publisher: "British Sea Fishing", published: null },
  { id: "G17", title: "Comment bien pratiquer la pêche à la traîne côtière en Méditerranée ? (Antonin Perrotte-Duclos)", url: "https://www.peche.com/article/43867/comment-bien-pratiquer-la-peche-a-la-traine-cotiere-en-mediterranee", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2025" },
  { id: "G19", title: "Débuter la pêche de la seiche : nos conseils", url: "https://www.leurredelapeche.fr/articles/146-debuter-la-peche-de-la-seiche-nos-conseils.html", accessed: '2026-12-03', geography: "France", publisher: "Leurre de la Pêche", published: null },
  { id: "G20", title: "La seiche en eging, lancer-ramener sa turlutte en zone portuaire (Guillaume Fourrier)", url: "https://www.peche.com/article/38088/la-seiche-en-eging-lancer-ramener-en-zone-portuaire", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2025" },
  { id: "G21", title: "Rockfishing rig accessories", url: "https://www.leurredelapeche.fr/gb/186-montage-rockfishing", accessed: '2026-12-03', geography: "France", publisher: "Leurre de la Pêche", published: null },
  { id: "G22", title: "Les différentes techniques à utiliser pour la pêche des sars (Laurent Duclos)", url: "https://www.peche.com/article/50859/les-differentes-techniques-a-utiliser-pour-la-peche-des-sars", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2026" },
  { id: "G23", title: "Pêcher le sar du bord en Méditerranée, techniques et conseils (Laurent Duclos)", url: "https://www.peche.com/article/49847/pecher-le-sar-du-bord-en-mediterranee-techniques-et-conseils", accessed: '2026-12-03', geography: "France", publisher: "Peche.com", published: "2026" },
  { id: "G24", title: "Guide des loisirs nautiques en mer (DICOM-DGITM/DAM/CRE/13058-2)", url: "https://www.cross-grisnez.mer.gouv.fr/IMG/pdf/13058-2_GUIDE_Loisirs-nautiques-mer.pdf", accessed: '2026-12-03', geography: "France", publisher: "Ministère de l'Écologie, du Développement durable et de l'Énergie (France)", published: "2014" },
  { id: "G25", title: "Loisirs nautiques en mer (dépliant 6 pages)", url: "https://www.dm.martinique.developpement-durable.gouv.fr/IMG/pdf/loisirs_nautiques_en_mer_6p_2024.pdf", accessed: '2026-12-03', geography: "France", publisher: "Direction de la mer Martinique (État français)", published: "2024" },
];

export type ConditionClass = 'low' | 'moderate' | 'strong' | 'unknown';
export type WindRelation = 'onshore' | 'offshore' | 'cross' | 'parallel' | 'unknown';
export type ClarityClass = 'good' | 'moderate' | 'turbid' | 'unavailable';

/** Conditions requises pour qu'une règle s'applique. Champ absent = indifférent. Valeur inconnue = la règle ne s'applique pas. */
export interface RuleWhen {
  location?: FishingLocation[];
  sea?: ConditionClass[];
  wind?: ConditionClass[];
  current?: ConditionClass[];
  windRelation?: WindRelation[];
  clarity?: ClarityClass[];
  seabed?: Seabed[];
}

/** Règle « conditions → montage ». La plus spécifique (plus de conditions remplies) l'emporte, puis `rank`. */
export interface RigRule {
  id: string;
  technique: GuideTechnique;
  rig: RigId;
  /** Guide d'origine du montage (nom, composants, schéma). Absent = montage du catalogue EXTRA_RIGS. */
  guide?: 'spinning' | 'surfcasting' | 'boat';
  when: RuleWhen;
  why: GuideText;
  sources: string[];
  rank: number;
}

export type AdviceKind = 'sinker' | 'hook' | 'main_line' | 'leader' | 'rod_reel' | 'lure' | 'bait' | 'presentation' | 'avoid' | 'tip';

/** Conseil complémentaire déclenché par les conditions (poids, couleur, bas de ligne…). */
export interface AdviceRule {
  id: string;
  techniques: GuideTechnique[];
  kind: AdviceKind;
  when: RuleWhen;
  text: GuideText;
  sources: string[];
}

const T = (fr: string, ar: string): GuideText => ({ fr, ar });

export const RIG_RULES: RigRule[] = [
  // --- Surfcasting (S2, S3) ---
  { id: 'sc_sliding_calm', technique: 'surfcasting', rig: 'sliding', guide: 'surfcasting', when: { sea: ['low'] }, rank: 3, sources: ['S2', 'S3'],
    why: T('Mer calme : le montage coulissant à long bas de ligne présente l\'appât en douceur aux poissons méfiants (dorade, bar).', 'بحر هادئ: التركيب المنزلق بطرف خيط طويل يقدّم الطُّعم بهدوء للأسماك الحذرة (الدنيس، القاروص).') },
  { id: 'sc_paternoster_moderate', technique: 'surfcasting', rig: 'paternoster', guide: 'surfcasting', when: { sea: ['moderate'] }, rank: 3, sources: ['S2', 'S3'],
    why: T('Mer un peu agitée : le paternoster, avec ses empiles courtes au-dessus du plomb, reste plus simple à tenir.', 'بحر متحرك قليلًا: تركيب باترنوستر، بفروعه القصيرة فوق الرصاص، أسهل في التحكم.') },
  { id: 'sc_clipots_sand', technique: 'surfcasting', rig: 'clipots', guide: 'surfcasting', when: { seabed: ['sand'] }, rank: 2, sources: ['S3'],
    why: T('Fond très sableux : les clipots tiennent les hameçons pendant le lancer, donc moins d\'emmêlements.', 'قاع رملي جدًا: المشابك تُمسك الصنانير أثناء الرمي، فيقل التشابك.') },
  { id: 'sc_paternoster_default', technique: 'surfcasting', rig: 'paternoster', guide: 'surfcasting', when: {}, rank: 1, sources: ['S2', 'S3'],
    why: T('Montage simple pour débuter ou prospecter un nouveau poste, quand les conditions ne sont pas connues.', 'تركيب بسيط للمبتدئين أو لاستكشاف مكان جديد، عندما تكون الظروف غير معروفة.') },

  // --- Spinning du bord (S1, S5, S6, S7) ---
  { id: 'sp_metal_rough', technique: 'spinning', rig: 'metal_jig', guide: 'spinning', when: { sea: ['moderate'] }, rank: 3, sources: ['S1', 'S7'],
    why: T('Mer formée : un leurre métallique compact se lance bien et descend vite.', 'بحر متحرك: الطُّعم المعدني المضغوط يُرمى جيدًا وينزل بسرعة.') },
  { id: 'sp_metal_current', technique: 'spinning', rig: 'metal_jig', guide: 'spinning', when: { current: ['moderate', 'strong'] }, rank: 3, sources: ['S1', 'S7'],
    why: T('Courant marqué : le leurre métallique garde le contact là où un leurre léger serait emporté.', 'تيار ملحوظ: الطُّعم المعدني يبقى في مكانه حيث يُجرف الطُّعم الخفيف.') },
  { id: 'sp_surface_calm', technique: 'spinning', rig: 'hardbait', guide: 'spinning', when: { sea: ['low'] }, rank: 2, sources: ['S1'],
    why: T('Mer calme : les leurres de surface et les poissons nageurs sont adaptés, surtout à l\'aube ou au crépuscule.', 'بحر هادئ: الطُّعم السطحي والسمكة السابحة مناسبان، خاصة عند الفجر أو الغروب.') },
  { id: 'sp_texas_snag', technique: 'spinning', rig: 'texas', guide: 'spinning', when: { seabed: ['rock', 'seagrass', 'mixed'] }, rank: 3, sources: ['S6'],
    why: T('Fond encombré (roches, herbiers) : l\'hameçon caché du montage texan limite les accrochages.', 'قاع مليء بالعوائق (صخور، أعشاب): الصنارة المخفية في تركيب تكساس تقلل العلوق.') },
  { id: 'sp_jighead_default', technique: 'spinning', rig: 'jighead', guide: 'spinning', when: {}, rank: 1, sources: ['S1', 'S5', 'S6'],
    why: T('Montage le plus simple : tête plombée et leurre souple, près du fond, en zone peu encombrée.', 'أبسط تركيب: رأس رصاصي وطُعم لين، قرب القاع، في مكان قليل العوائق.') },

  // --- Rockfishing / LRF (S5, S6) ---
  { id: 'lrf_texas_rock', technique: 'lrf', rig: 'texas', guide: 'spinning', when: { seabed: ['rock', 'seagrass', 'mixed'] }, rank: 2, sources: ['S6'],
    why: T('Entre les roches, le montage texan passe mieux sans s\'accrocher.', 'بين الصخور، تركيب تكساس يمر دون أن يعلق.') },
  { id: 'lrf_jighead_default', technique: 'lrf', rig: 'jighead', guide: 'spinning', when: {}, rank: 1, sources: ['S5', 'S6'],
    why: T('Rockfishing : petits leurres souples sur tête plombée légère.', 'الصيد بين الصخور: طُعم لين صغير على رأس رصاصي خفيف.') },

  // --- Shore jigging (S7) ---
  { id: 'sj_metal_default', technique: 'shore_jigging', rig: 'metal_jig', guide: 'spinning', when: {}, rank: 1, sources: ['S1', 'S7'],
    why: T('Jig métallique compact : il se lance loin, on le laisse couler puis on le ramène vite.', 'جيغ معدني مضغوط: يُرمى بعيدًا، يُترك لينزل ثم يُسحب بسرعة.') },

  // --- Popping / stickbait (S1) ---
  { id: 'pop_surface_calm', technique: 'popping', rig: 'hardbait', guide: 'spinning', when: { sea: ['low'] }, rank: 2, sources: ['S1'],
    why: T('Mer calme : popper et stickbait s\'animent bien en surface.', 'بحر هادئ: البوبر والستيك بيت يتحركان جيدًا على السطح.') },

  // --- Bateau (S14–S18) ---
  { id: 'bj_vertical', technique: 'boat_jigging', rig: 'vertical_jig', guide: 'boat', when: {}, rank: 1, sources: ['S14', 'S17', 'S18'],
    why: T('Jig vertical avec assist hook : il descend vite, et les hameçons en tête accrochent moins le fond.', 'جيغ عمودي بصنارة مساعدة: ينزل بسرعة، والصنانير في الرأس تعلق أقل في القاع.') },
  { id: 'slow_jig', technique: 'slow_jigging', rig: 'slow_jig', guide: 'boat', when: {}, rank: 1, sources: ['S17'],
    why: T('Slow jig : descente lente et papillonnante pour les poissons de fond.', 'السلو جيغ: نزول بطيء ومرفرف لأسماك القاع.') },
  { id: 'boat_spin_cast', technique: 'spinning', rig: 'boat_cast', guide: 'boat', when: { location: ['boat'] }, rank: 4, sources: ['S16', 'S17', 'S18'],
    why: T('Depuis le bateau : casting jig lancé, descendu à la bonne profondeur puis ramené avec des coups de scion.', 'من القارب: جيغ يُرمى، يُترك لينزل إلى العمق المناسب ثم يُسحب مع نترات من طرف القصبة.') },
  // --- Surfcasting : règles G* (03/12/2026) ---
  { id: 'sc_high_snood_rough', technique: 'surfcasting', rig: 'high_snood', when: { sea: ['moderate'] }, rank: 4, sources: ['G4'],
    why: T('Mer agitée : le montage à empile haute garde l\'appât au-dessus du plomb, ce qui limite les emmêlements.', 'بحر مضطرب: تركيب الفرع العلوي يُبقي الطُّعم فوق الرصاص، فيقل التشابك.') },
  { id: 'sc_high_snood_current', technique: 'surfcasting', rig: 'high_snood', when: { current: ['moderate', 'strong'] }, rank: 4, sources: ['G4'],
    why: T('Courant marqué : le montage à empile haute tient mieux que les longues empiles.', 'تيار ملحوظ: تركيب الفرع العلوي يثبت أفضل من الفروع الطويلة.') },
  { id: 'sc_pulley_rock', technique: 'surfcasting', rig: 'pulley', when: { seabed: ['rock', 'mixed'] }, rank: 5, sources: ['G4', 'G15'],
    why: T('Fond rocheux ou encombré : le montage poulie (pulley) est conseillé pour ce type de fond.', 'قاع صخري أو مليء بالعوائق: يُنصح بتركيب البكرة (بولي) لهذا النوع من القاع.') },

  // --- Rockfishing / pêche au fond depuis les roches ---
  { id: 'br_rotten_bottom', technique: 'bottom_rocks', rig: 'rotten_bottom', when: {}, rank: 1, sources: ['G1'],
    why: T('Fond rocheux : un lien cassant au niveau du plomb évite de perdre tout le montage quand le plomb se coince.', 'قاع صخري: رابط ضعيف عند الرصاص يجنّبك فقدان التركيب كله إذا علق الرصاص.') },

  // --- Flotteur et pelote ---
  { id: 'float_default', technique: 'float', rig: 'float', when: {}, rank: 1, sources: ['G9', 'G23', 'G1'],
    why: T('Pêche au flotteur : l\'appât est présenté à une profondeur réglée ; le flotteur se choisit selon la vague, le courant et la profondeur.', 'الصيد بالعوامة: يُقدَّم الطُّعم على عمق مضبوط؛ وتُختار العوامة حسب الموج والتيار والعمق.') },
  { id: 'pelote_float', technique: 'pelote', rig: 'float', when: {}, rank: 1, sources: ['G1', 'G22'],
    why: T('Pelote (Nord du Maroc) : longue canne, flotteur et pâte de sardine, avec un amorçage progressif.', 'الكرة (شمال المغرب): قصبة طويلة وعوامة وعجينة السردين، مع طُعم تمهيدي تدريجي.') },

  // --- Eging ---
  { id: 'eging_default', technique: 'eging', rig: 'egi', when: {}, rank: 1, sources: ['G1', 'G20', 'G19'],
    why: T('Turlutte (egi) lancée, laissée descendre puis animée : les touches arrivent surtout à la descente.', 'طُعم الإيغي يُرمى ويُترك لينزل ثم يُحرَّك: أغلب اللمسات تأتي أثناء النزول.') },

  // --- Traîne ---
  { id: 'trolling_default', technique: 'trolling', rig: 'trolling', when: {}, rank: 1, sources: ['G17', 'G1'],
    why: T('Traîne côtière : on tire lentement un leurre derrière le bateau, à la bonne distance du fond.', 'الصيد بالجر الساحلي: يُجر طُعم ببطء خلف القارب، على مسافة مناسبة من القاع.') },
];

export const ADVICE_RULES: AdviceRule[] = [
  { id: 'sc_snood_calm', techniques: ['surfcasting'], kind: 'leader', when: { sea: ['low'] }, sources: ['S2', 'S3'],
    text: T('Bas de ligne long (1 à 1,5 m) ; hameçon taille 2 à 2/0 selon l\'appât.', 'طرف خيط طويل (1 إلى 1.5 م)؛ صنارة مقاس 2 إلى 2/0 حسب الطُّعم.') },
  { id: 'sc_shock_leader', techniques: ['surfcasting'], kind: 'main_line', when: {}, sources: ['S4'],
    text: T('Corps de ligne 25/100 conseillé pour débuter, avec un arraché (tête de ligne) pour encaisser le lancer d\'un plomb lourd. Pas sous 20/100 s\'il y a des roches ou des algues.', 'خيط أساسي 0.25 مم للبداية، مع خيط صدمة يتحمل رمي رصاص ثقيل. لا تنزل تحت 0.20 مم إذا كانت هناك صخور أو طحالب.') },
  { id: 'sc_clipots_line', techniques: ['surfcasting'], kind: 'leader', when: { seabed: ['sand'] }, sources: ['S3'],
    text: T('Montage à clipots : brins de fluoro 30–35/100 et plomb débrayable ; tresse déconseillée.', 'تركيب المشابك: أفرع فلورو 0.30–0.35 مم ورصاص بمخالب قابلة للتحرر؛ لا يُنصح بالمضفور.') },
  { id: 'sp_head_weight', techniques: ['spinning', 'lrf'], kind: 'sinker', when: { current: ['moderate', 'strong'] }, sources: ['S1', 'S5', 'S6'],
    text: T('Courant marqué : augmenter le poids de la tête plombée pour garder le contact avec le fond.', 'تيار ملحوظ: زِد وزن الرأس الرصاصي لتبقى على اتصال بالقاع.') },
  { id: 'sp_head_weight_sea', techniques: ['spinning', 'lrf'], kind: 'sinker', when: { sea: ['moderate'] }, sources: ['S1', 'S5', 'S6'],
    text: T('Vagues : adapter le poids de la tête au ressac pour que le leurre reste dans la zone de pêche.', 'الأمواج: اختر وزن الرأس حسب حركة الماء ليبقى الطُّعم في منطقة الصيد.') },
  { id: 'lrf_sizes', techniques: ['lrf'], kind: 'lure', when: {}, sources: ['S5'],
    text: T('Leurres de 2 à 5 cm (jusqu\'à 7 cm), têtes jusqu\'à 5 g, voire 7 g sur les digues selon le courant.', 'طُعم من 2 إلى 5 سم (حتى 7 سم)، ورؤوس حتى 5 غ، أو 7 غ فوق الحواجز حسب التيار.') },
  { id: 'sp_braid_fluoro', techniques: ['spinning', 'lrf', 'shore_jigging', 'popping'], kind: 'leader', when: {}, sources: ['S1', 'S5', 'S8'],
    text: T('Corps de ligne en tresse et bas de ligne en fluorocarbone ; choisir le diamètre du fluoro selon la clarté de l\'eau et l\'espèce.', 'خيط مضفور وطرف خيط من الفلوروكربون؛ يُختار قطر الفلورو حسب صفاء الماء والنوع المستهدف.') },
  { id: 'sp_rod', techniques: ['spinning', 'popping'], kind: 'rod_reel', when: {}, sources: ['S1'],
    text: T('Canne de 2,20–2,40 m (2,40–3 m pour lancer plus loin), puissance 10–40 g ou 20–80 g, action rapide ; moulinet 2500–4000, frein d\'au moins 5 kg.', 'قصبة 2.20–2.40 م (2.40–3 م للرمي أبعد)، قوة 10–40 غ أو 20–80 غ، حركة سريعة؛ بكرة 2500–4000 بفرامل لا تقل عن 5 كغ.') },
  { id: 'sp_jig_weights', techniques: ['spinning', 'shore_jigging'], kind: 'lure', when: {}, sources: ['S7'],
    text: T('Jigs de 7 à 30 g pour le bord ; agrafe simple pour garder le jig équilibré.', 'جيغ من 7 إلى 30 غ للصيد من الشاطئ؛ مشبك بسيط ليبقى الجيغ متوازنًا.') },
  { id: 'boat_color_clear', techniques: ['spinning', 'boat_jigging'], kind: 'lure', when: { location: ['boat'], clarity: ['good'] }, sources: ['S16', 'S17', 'S18'],
    text: T('Eau plutôt claire (estimation) : couleur naturelle.', 'ماء صافٍ نسبيًا (تقدير): لون طبيعي.') },
  { id: 'boat_color_turbid', techniques: ['spinning', 'boat_jigging'], kind: 'lure', when: { location: ['boat'], clarity: ['turbid'] }, sources: ['S16', 'S17', 'S18'],
    text: T('Eau trouble (estimation) : couleur fluo.', 'ماء عكر (تقدير): لون فاقع (فلوري).') },
  { id: 'boat_jig_rough', techniques: ['spinning', 'boat_jigging'], kind: 'lure', when: { location: ['boat'], sea: ['moderate'] }, sources: ['S16', 'S17', 'S18'],
    text: T('Mer agitée ou eau profonde : jig de 60 g ou plus. 20 à 40 g reste polyvalent.', 'بحر مضطرب أو ماء عميق: جيغ 60 غ فأكثر. من 20 إلى 40 غ يبقى متعدد الاستعمال.') },
  { id: 'boat_jig_calm', techniques: ['spinning', 'boat_jigging'], kind: 'lure', when: { location: ['boat'], sea: ['low'] }, sources: ['S16', 'S17', 'S18'],
    text: T('Eau calme : jig de 20 à 40 g (polyvalent), 10 g ou moins pour une pêche fine sous la surface.', 'ماء هادئ: جيغ من 20 إلى 40 غ (متعدد الاستعمال)، و10 غ أو أقل للصيد الخفيف تحت السطح.') },
  { id: 'boat_rod', techniques: ['spinning'], kind: 'rod_reel', when: { location: ['boat'] }, sources: ['S16'],
    text: T('Canne 2,40–2,60 m, puissance 10–30 g ; moulinet 3000–4000 ; tresse 12–16/100.', 'قصبة 2.40–2.60 م بقوة 10–30 غ؛ بكرة 3000–4000؛ خيط مضفور 0.12–0.16 مم.') },
  { id: 'surface_dawn', techniques: ['spinning', 'popping'], kind: 'presentation', when: { sea: ['low'] }, sources: ['S1'],
    text: T('Leurre de surface animé en zigzag (« walking the dog »), de préférence à l\'aube ou au crépuscule.', 'طُعم سطحي يُحرّك بشكل متعرج، ويُفضّل عند الفجر أو الغروب.') },
  { id: 'jighead_anim', techniques: ['spinning', 'lrf'], kind: 'presentation', when: {}, sources: ['S1', 'S5', 'S6'],
    text: T('Près du fond, en animation « dents de scie » : petites tirées puis descente.', 'قرب القاع، بحركة متقطعة: نترات صغيرة ثم نزول.') },
  { id: 'metal_anim', techniques: ['spinning', 'shore_jigging'], kind: 'presentation', when: {}, sources: ['S1', 'S7'],
    text: T('Lancer, laisser couler jusqu\'à la profondeur voulue, puis ramener vite.', 'ارمِ، اترك الجيغ ينزل إلى العمق المطلوب، ثم اسحبه بسرعة.') },
  { id: 'vjig_anim', techniques: ['boat_jigging'], kind: 'presentation', when: {}, sources: ['S14', 'S17'],
    text: T('À la verticale, « technique de l\'ascenseur » ou petites dandines très près du fond.', 'عموديًا، بتقنية «المصعد» أو بهزّات خفيفة قرب القاع.') },
  { id: 'sjig_anim', techniques: ['slow_jigging'], kind: 'presentation', when: {}, sources: ['S17'],
    text: T('Faire remonter le jig dans la couche d\'eau puis toujours contrôler sa descente.', 'ارفع الجيغ داخل طبقة الماء، ثم راقب نزوله دائمًا.') },
  // --- Surfcasting (G*) ---
  { id: 'sc_grapnel', techniques: ['surfcasting'], kind: 'sinker', when: { sea: ['moderate', 'strong'] }, sources: ['G7', 'G5'],
    text: T('Plomb à grappin : indispensable par mer agitée sur les plages. Repère d\'une source française : 150 g minimum par mer agitée.', 'رصاص بمخالب: ضروري في البحر المضطرب على الشواطئ. مرجع من مصدر فرنسي: 150 غ على الأقل في البحر المضطرب.') },
  { id: 'sc_grapnel_current', techniques: ['surfcasting'], kind: 'sinker', when: { current: ['moderate', 'strong'] }, sources: ['G7'],
    text: T('Courant : plomb à grappin pour que le montage reste en place. Repère français (Atlantique, Manche) : 150 à 200 g.', 'تيار: رصاص بمخالب ليبقى التركيب في مكانه. مرجع فرنسي (الأطلسي، المانش): من 150 إلى 200 غ.') },
  { id: 'sc_light_calm', techniques: ['surfcasting'], kind: 'sinker', when: { sea: ['low'] }, sources: ['G7', 'G6'],
    text: T('Mer calme : plomb plus léger, de forme « distance » (non accrocheur). Repère français (Méditerranée) : 60 à 100 g.', 'بحر هادئ: رصاص أخف، من نوع «المسافة» (لا يعلق). مرجع فرنسي (البحر المتوسط): من 60 إلى 100 غ.') },
  { id: 'sc_tube_snag', techniques: ['surfcasting'], kind: 'sinker', when: { seabed: ['rock', 'mixed', 'seagrass'] }, sources: ['G6'],
    text: T('Zone encombrée : plomb tube anti-accroche.', 'منطقة فيها عوائق: رصاص أنبوبي مضاد للعلوق.') },
  { id: 'sc_sinker_general', techniques: ['surfcasting'], kind: 'sinker', when: {}, sources: ['G7', 'G1'],
    text: T('Repère général : 100 à 175 g, sans dépasser le poids maximal de la canne. Au Maroc, le même matériel ne convient pas partout : adapter le plomb au courant et à la tenue du fond.', 'مرجع عام: من 100 إلى 175 غ، دون تجاوز الوزن الأقصى للقصبة. في المغرب، لا تصلح نفس المعدات في كل مكان: اختر الرصاص حسب التيار وثبات القاع.') },
  { id: 'sc_snood_rough', techniques: ['surfcasting'], kind: 'leader', when: { sea: ['moderate', 'strong'] }, sources: ['G4', 'G5'],
    text: T('Mer agitée ou courant : raccourcir les empiles, ou les garder et grossir le fil ; pas sous 30/100.', 'بحر مضطرب أو تيار: قصّر الفروع، أو احتفظ بطولها مع خيط أغلظ؛ لا تنزل تحت 0.30 مم.') },
  { id: 'sc_snood_current', techniques: ['surfcasting'], kind: 'leader', when: { current: ['moderate', 'strong'] }, sources: ['G4'],
    text: T('Courant : raccourcir les empiles ou grossir le fil à longueur égale.', 'التيار: قصّر الفروع أو استعمل خيطًا أغلظ بنفس الطول.') },
  { id: 'sc_trainard_calm', techniques: ['surfcasting'], kind: 'leader', when: { sea: ['low'], clarity: ['good'] }, sources: ['G4'],
    text: T('Eau claire et calme : empile longue et discrète, 1,20 à 2,50 m.', 'ماء صافٍ وهادئ: فرع طويل وخفي، من 1.20 إلى 2.50 م.') },
  { id: 'sc_line_zone', techniques: ['surfcasting'], kind: 'main_line', when: {}, sources: ['G7'],
    text: T('Repère d\'une source française : nylon 25/100 en Méditerranée, 30/100 en Atlantique.', 'مرجع من مصدر فرنسي: نايلون 0.25 مم في البحر المتوسط، و0.30 مم في الأطلسي.') },
  { id: 'sc_three_calm_only', techniques: ['surfcasting'], kind: 'avoid', when: { sea: ['moderate', 'strong'] }, sources: ['G4'],
    text: T('Éviter le montage à 3 empiles : il est réservé aux jours calmes (emmêlements).', 'تجنّب تركيب الفروع الثلاثة: هو لأيام الهدوء فقط (التشابك).') },
  { id: 'sc_too_light', techniques: ['surfcasting'], kind: 'avoid', when: { sea: ['moderate', 'strong'] }, sources: ['G2'],
    text: T('Plomb trop léger : le montage roule vers le bord.', 'رصاص خفيف جدًا: يتدحرج التركيب نحو الشاطئ.') },
  { id: 'sc_glow_turbid', techniques: ['surfcasting'], kind: 'tip', when: { clarity: ['turbid'] }, sources: ['G4'],
    text: T('Eau trouble (estimation) : ajouter peu à peu des éléments phosphorescents (plomb, puis perles).', 'ماء عكر (تقدير): أضف تدريجيًا عناصر مضيئة (الرصاص ثم الخرزات).') },
  { id: 'sc_headwind_clip', techniques: ['surfcasting'], kind: 'tip', when: { windRelation: ['onshore'], wind: ['moderate', 'strong'] }, sources: ['G4'],
    text: T('Vent fort de face : un accroche-appât (clip) aide à atteindre une zone éloignée.', 'ريح قوية من الأمام: مشبك الطُّعم يساعد على الوصول إلى منطقة بعيدة.') },
  { id: 'sc_lowtide_read', techniques: ['surfcasting'], kind: 'tip', when: {}, sources: ['G5'],
    text: T('À marée basse, repérer les trous d\'eau et les bancs de sable : on lit plus facilement la plage.', 'عند الجزر، حدّد حفر الماء والكثبان الرملية: تُقرأ الشاطئ بسهولة أكبر.') },

  // --- Leurres (G*) ---
  { id: 'sp_clear_discreet', techniques: ['spinning', 'lrf', 'shore_jigging'], kind: 'lure', when: { clarity: ['good'] }, sources: ['G13', 'G1'],
    text: T('Eau plutôt claire (estimation) : présentation discrète, éviter les leurres trop gros ou trop voyants.', 'ماء صافٍ نسبيًا (تقدير): تقديم خفي، وتجنّب الطُّعم الكبير جدًا أو اللامع جدًا.') },
  { id: 'sp_leader_clarity', techniques: ['spinning', 'shore_jigging', 'popping'], kind: 'leader', when: {}, sources: ['G13'],
    text: T('Bas de ligne fluorocarbone de 25 à 50/100 selon la clarté de l\'eau et le poisson visé.', 'طرف خيط من الفلوروكربون بين 0.25 و0.50 مم حسب صفاء الماء والسمكة المستهدفة.') },
  { id: 'sp_jig_current', techniques: ['spinning', 'shore_jigging'], kind: 'lure', when: { current: ['moderate', 'strong'] }, sources: ['G10', 'G1'],
    text: T('Plus le courant est fort, plus le jig doit être lourd ; au détroit de Gibraltar, choisir le poids en tenant compte du courant.', 'كلما قوي التيار وجب أن يكون الجيغ أثقل؛ وفي مضيق جبل طارق اختر الوزن مع مراعاة التيار.') },
  { id: 'sp_wind_back', techniques: ['spinning', 'shore_jigging', 'popping'], kind: 'tip', when: { windRelation: ['offshore'] }, sources: ['G13'],
    text: T('Vent dans le dos : on gagne en distance et en présentation (ce n\'est pas une indication de sécurité).', 'الريح من الخلف: تكسب مسافة وتقديمًا أفضل (وهذا ليس مؤشرًا على السلامة).') },
  { id: 'sj_touch_bottom', techniques: ['shore_jigging'], kind: 'sinker', when: {}, sources: ['G1', 'G30'],
    text: T('Choisir le jig selon le courant et la profondeur ; s\'il ne touche pas le fond, passer plus lourd.', 'اختر الجيغ حسب التيار والعمق؛ وإذا لم يلمس القاع فاستعمل أثقل.') },

  // --- Rockfishing / roches (G*) ---
  { id: 'lrf_abrasion', techniques: ['lrf', 'bottom_rocks', 'spinning'], kind: 'leader', when: { seabed: ['rock', 'mixed'] }, sources: ['G21'],
    text: T('Fond rocheux : bas de ligne fluorocarbone résistant à l\'abrasion.', 'قاع صخري: طرف خيط من الفلوروكربون مقاوم للاحتكاك.') },
  { id: 'br_sinker', techniques: ['bottom_rocks'], kind: 'sinker', when: {}, sources: ['G1'],
    text: T('Plomb adapté au courant et à la tenue du fond, relié par un lien cassant.', 'رصاص مناسب للتيار ولثبات القاع، موصول برابط ضعيف.') },

  // --- Flotteur (G*) ---
  { id: 'float_light', techniques: ['float'], kind: 'sinker', when: { sea: ['low'] }, sources: ['G9'],
    text: T('Mer calme à peu agitée : flotteur de 2 à 5 g pour démarrer ; plus porteur si le mouvement de l\'eau gêne.', 'بحر هادئ إلى قليل الاضطراب: عوامة من 2 إلى 5 غ للبداية؛ وأكثر حملًا إذا أزعجت حركة الماء.') },
  { id: 'float_rough', techniques: ['float', 'pelote'], kind: 'sinker', when: { sea: ['moderate', 'strong'] }, sources: ['G23'],
    text: T('Mer plus agitée : flotteur bien équilibré de 8 à 25 g selon l\'agitation.', 'بحر أكثر اضطرابًا: عوامة متوازنة من 8 إلى 25 غ حسب الاضطراب.') },
  { id: 'float_rod', techniques: ['float', 'pelote'], kind: 'rod_reel', when: {}, sources: ['G23', 'G1'],
    text: T('Canne longue (4 à 7 m selon une source française).', 'قصبة طويلة (من 4 إلى 7 م حسب مصدر فرنسي).') },
  { id: 'float_depth', techniques: ['float', 'pelote'], kind: 'presentation', when: {}, sources: ['G9', 'G1'],
    text: T('Commencer avec l\'appât à environ 20 cm au-dessus des roches ; sans touche, changer d\'abord la profondeur. Contrôler la dérive.', 'ابدأ والطُّعم على بعد 20 سم تقريبًا فوق الصخور؛ وإذا لم تكن لمسات فغيّر العمق أولًا. راقب الانجراف.') },
  { id: 'pelote_foam', techniques: ['pelote'], kind: 'presentation', when: {}, sources: ['G22', 'G1'],
    text: T('Amorcer peu à peu ; chercher l\'écume près des roches et poser l\'appât délicatement.', 'ارمِ الطُّعم التمهيدي تدريجيًا؛ ابحث عن الرغوة قرب الصخور وضع الطُّعم بلطف.') },
  { id: 'pelote_bait', techniques: ['pelote'], kind: 'bait', when: {}, sources: ['G1'],
    text: T('Pâte (pelote) de sardine.', 'عجينة (كرة) السردين.') },

  // --- Eging (G*) ---
  { id: 'eg_size', techniques: ['eging'], kind: 'lure', when: {}, sources: ['G1', 'G8'],
    text: T('Turluttes de taille 2.5 à 3.5 en général (seiche près du fond : 2.5 à 3.5 ; calmar : 1.8 à 2.5). Varier souvent la taille.', 'طُعم الإيغي بمقاس 2.5 إلى 3.5 عمومًا (السيبيا قرب القاع: 2.5 إلى 3.5؛ الكالامار: 1.8 إلى 2.5). غيّر المقاس كثيرًا.') },
  { id: 'eg_depth', techniques: ['eging'], kind: 'sinker', when: {}, sources: ['G19'],
    text: T('Choisir le poids de la turlutte selon la profondeur du poste.', 'اختر وزن الإيغي حسب عمق المكان.') },
  { id: 'eg_clear', techniques: ['eging'], kind: 'lure', when: { clarity: ['good'] }, sources: ['G19'],
    text: T('Eau plutôt claire (estimation) : coloris naturels.', 'ماء صافٍ نسبيًا (تقدير): ألوان طبيعية.') },
  { id: 'eg_turbid', techniques: ['eging'], kind: 'lure', when: { clarity: ['turbid'] }, sources: ['G19'],
    text: T('Eau trouble (estimation) : coloris sombres.', 'ماء عكر (تقدير): ألوان داكنة.') },
  { id: 'eg_port', techniques: ['eging'], kind: 'leader', when: { location: ['harbor', 'breakwater'] }, sources: ['G20'],
    text: T('Port (0 à 10 m) : turlutte 2.0 à 4.0 ; tresse 0,12–0,14 mm et fluoro 0,24–0,35 mm.', 'الميناء (0 إلى 10 م): إيغي 2.0 إلى 4.0؛ خيط مضفور 0.12–0.14 مم وفلورو 0.24–0.35 مم.') },
  { id: 'eg_anim', techniques: ['eging'], kind: 'presentation', when: {}, sources: ['G20', 'G1'],
    text: T('Une tirée, puis une longue pause : la plupart des touches arrivent pendant la descente.', 'نترة ثم توقف طويل: أغلب اللمسات تأتي أثناء النزول.') },

  // --- Jigging en bateau (G*) ---
  { id: 'sjig_weight', techniques: ['slow_jigging', 'boat_jigging'], kind: 'lure', when: {}, sources: ['G11'],
    text: T('Repère d\'une source française : plus de 100 g pour 30 m de fond n\'est pas exagéré.', 'مرجع من مصدر فرنسي: أكثر من 100 غ لعمق 30 م ليس مبالغًا فيه.') },
  { id: 'sjig_bottom_current', techniques: ['slow_jigging', 'boat_jigging', 'boat_bottom'], kind: 'tip', when: {}, sources: ['G12'],
    text: T('Le courant peut être nul en surface et fort au fond : adapter le poids à la profondeur.', 'قد يكون التيار منعدمًا على السطح وقويًا في القاع: اختر الوزن حسب العمق.') },
  { id: 'sjig_anim2', techniques: ['slow_jigging'], kind: 'presentation', when: {}, sources: ['G11'],
    text: T('Grande tirée vers le haut ; les touches arrivent à la redescente.', 'نترة كبيرة إلى الأعلى؛ واللمسات تأتي أثناء النزول.') },

  // --- Traîne, popping (G*) ---
  { id: 'troll_speed', techniques: ['trolling'], kind: 'presentation', when: {}, sources: ['G17'],
    text: T('Méditerranée : 1 à 3 nœuds, leurre 2 à 5 m au-dessus du fond au maximum ; ne pas traîner trop vite.', 'البحر المتوسط: من 1 إلى 3 عقد، والطُّعم على 2 إلى 5 م فوق القاع كحد أقصى؛ لا تجرّ بسرعة كبيرة.') },
  { id: 'pop_hunt', techniques: ['popping'], kind: 'presentation', when: {}, sources: ['G1'],
    text: T('Lancer poppers et stickbaits vers les chasses en surface.', 'ارمِ البوبر والستيك بيت نحو الأسماك التي تطارد على السطح.') },

  // --- Vent de terre en bateau (sources officielles) ---
  { id: 'boat_offshore', techniques: ['boat_bottom', 'boat_jigging', 'slow_jigging', 'trolling', 'spinning', 'eging', 'popping'], kind: 'avoid', when: { location: ['boat'], windRelation: ['offshore'] }, sources: ['G24', 'G25'],
    text: T('Vent de terre : il porte au large et rend le retour difficile. En difficulté, ne jamais quitter l\'embarcation.', 'ريح برية: تدفع نحو عرض البحر وتصعّب العودة. عند الصعوبة، لا تغادر القارب أبدًا.') },
  { id: 'boat_offshore_any', techniques: ['boat_bottom', 'boat_jigging', 'slow_jigging', 'trolling', 'spinning', 'eging', 'popping'], kind: 'avoid', when: { location: ['boat'] }, sources: ['G25'],
    text: T('Se méfier du vent de terre et des courants de marée qui éloignent de la côte.', 'احذر الريح البرية وتيارات المد والجزر التي تبعدك عن الساحل.') },
];

/**
 * Montages du Guide malin V2 qui n'ont pas de fiche dans guides.ts. Mêmes champs que GuideRig ;
 * composants limités à ce que disent les sources.
 */
export const EXTRA_RIGS: Partial<Record<RigId, GuideRig>> = {
  pulley: { diagram: 'pulley', sources: ['G4', 'G15'],
    name: T('Montage poulie (pulley rig)', 'تركيب البكرة (بولي)'),
    what: T('L\'empile passe par un émerillon qui coulisse sur le bas de ligne du plomb.', 'يمر الفرع عبر دوّارة تنزلق على خيط الرصاص.'),
    when: T('Fond rocheux ou encombré ; gros poissons.', 'قاع صخري أو مليء بالعوائق؛ أسماك كبيرة.'), parts: null },
  high_snood: { diagram: 'high_snood', sources: ['G4'],
    name: T('Montage à empile haute', 'تركيب الفرع العلوي'),
    what: T('L\'appât est monté au-dessus du plomb.', 'يُركَّب الطُّعم فوق الرصاص.'),
    when: T('Conditions difficiles : mer agitée ou fort courant.', 'ظروف صعبة: بحر مضطرب أو تيار قوي.'), parts: null },
  float: { diagram: 'float', sources: ['G9', 'G23', 'G1'],
    name: T('Montage au flotteur', 'تركيب العوامة'),
    what: T('Un flotteur tient l\'appât à une profondeur réglée par un stop-float.', 'عوامة تُبقي الطُّعم على عمق يُضبط بموقِف.'),
    when: T('Flotteur choisi selon la profondeur, la vague et le courant.', 'تُختار العوامة حسب العمق والموج والتيار.'),
    parts: T('Stop-float, flotteur, plombs de lestage, émerillon, bas de ligne, hameçon.', 'موقِف، عوامة، رصاصات توازن، دوّارة، طرف خيط، صنارة.') },
  egi: { diagram: 'egi', sources: ['G1', 'G20', 'G19'],
    name: T('Turlutte (egi)', 'طُعم الإيغي'),
    what: T('Leurre en forme de crevette avec une couronne de pointes, pour calmars et seiches.', 'طُعم على شكل قريدس بإكليل من الأشواك، للكالامار والسيبيا.'),
    when: T('Digues, zones rocheuses, ports autorisés ; seiche près du fond.', 'الحواجز، المناطق الصخرية، الموانئ المسموح بها؛ السيبيا قرب القاع.'),
    parts: T('Tresse fine, bas de ligne fluorocarbone, agrafe, turlutte.', 'خيط مضفور رفيع، طرف خيط فلوروكربون، مشبك، إيغي.') },
  rotten_bottom: { diagram: 'rotten_bottom', sources: ['G1'],
    name: T('Montage à plomb cassant', 'تركيب الرصاص القابل للكسر'),
    what: T('Le plomb est relié par un lien plus faible : s\'il se coince, seul le plomb est perdu.', 'يُربط الرصاص برابط أضعف: إذا علق، يضيع الرصاص وحده.'),
    when: T('Fonds rocheux, risque de coincement.', 'قيعان صخرية وخطر العلوق.'), parts: null },
  trolling: { diagram: 'trolling', sources: ['G17', 'G1'],
    name: T('Traîne côtière', 'الصيد بالجر الساحلي'),
    what: T('Un leurre tiré lentement derrière le bateau.', 'طُعم يُجرّ ببطء خلف القارب.'),
    when: T('Méditerranée : 1 à 3 nœuds, leurre 2 à 5 m au-dessus du fond.', 'البحر المتوسط: من 1 إلى 3 عقد، والطُّعم على 2 إلى 5 م فوق القاع.'), parts: null },
};
