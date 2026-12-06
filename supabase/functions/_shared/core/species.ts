import type { Technique } from './types.ts';

/**
 * Species reference data (seed). Policy:
 *  - French & scientific names: standard nomenclature (FishBase links provided).
 *  - Darija names: ONLY names reported by a cited source, flagged `verification: 'reported'`
 *    (local usage, not yet confirmed by an official Moroccan source). Regional variants are kept.
 *  - Spawning, distribution, legal size, closures, protection: left NULL until an admin enters
 *    a value WITH its official source and verification date. Nothing is invented.
 */

export type Verification = 'verified' | 'reported' | 'to_verify';

export interface SourceRef {
  title: string;
  url: string;
  accessed: string; // ISO date when BHAR consulted it
  kind: 'official' | 'scientific' | 'reference_db' | 'local_usage' | 'secondary';
  confidence: 'high' | 'medium' | 'low';
  note?: string;
}

export interface LocalName {
  name: string; // Latin transliteration as reported
  arabic?: string | null; // Arabic script, only if reported by the source
  region?: string | null; // e.g. 'Rabat', 'Nord'
  verification: Verification;
  sources: SourceRef[];
  note?: string;
}

export interface VerifiedField<T> {
  value: T | null;
  verification: Verification;
  sources: SourceRef[];
  verifiedAt?: string | null;
  scope?: string | null;
}

export interface Species {
  id: string;
  frName: string;
  arName: string; // Modern Standard Arabic common name (display), may be generic
  scientificName: string;
  altScientificNames?: string[];
  darija: LocalName[];
  /** General, non-regional summary (unverified unless sources given). */
  description: VerifiedField<{ fr: string; ar: string }>;
  habitat: VerifiedField<{ fr: string; ar: string }>;
  feeding: VerifiedField<{ fr: string; ar: string }>;
  distribution: VerifiedField<string>;
  depthRangeM: VerifiedField<{ min: number; max: number }>;
  tempRangeC: VerifiedField<{ min: number; max: number }>;
  spawning: VerifiedField<string>;
  legalMinSize: VerifiedField<{ value: number; unit: 'cm' | 'kg' | 'g'; measure?: string }>;
  protectionStatus: VerifiedField<string>;
  closures: VerifiedField<string>;
  techniques: Technique[];
  photoUrl: string | null;
  fishbaseUrl: string;
  priority: boolean;
}

const ACCESSED = '2026-11-17';
const SRC = {
  ecologie: { title: 'Les 10 « poissons » de mer les plus connus des Marocains — ecologie.ma', url: 'https://ecologie.ma/poissons-mer-maroc/', accessed: ACCESSED, kind: 'secondary', confidence: 'medium' } as SourceRef,
  bladi: { title: 'Forum bladi.info — « Les poissons en marocain »', url: 'https://www.bladi.info/threads/les-poissons-en-marocain.224143/', accessed: ACCESSED, kind: 'local_usage', confidence: 'low', note: 'Usage déclaré par des internautes, parfois contesté dans la discussion.' } as SourceRef,
  safi: { title: 'L’origine des noms de poissons marocains (compte rendu de conférence, Safi)', url: 'https://chawkisafiote.over-blog.com/article-30488291.html', accessed: ACCESSED, kind: 'secondary', confidence: 'medium' } as SourceRef,
};

/** Reference database: FishBase for fish, SeaLifeBase for cephalopods (same summary URL scheme). */
type RefDb = 'fishbase' | 'sealifebase';
const fb = (sci: string, db: RefDb = 'fishbase') => `https://www.${db === 'fishbase' ? 'fishbase' : 'sealifebase'}.se/summary/${sci.replace(' ', '-')}.html`;
const empty = <T,>(): VerifiedField<T> => ({ value: null, verification: 'to_verify', sources: [] });
const general = (fr: string, ar: string, sci: string, db: RefDb = 'fishbase', accessed = ACCESSED): VerifiedField<{ fr: string; ar: string }> => ({
  value: { fr, ar },
  verification: 'to_verify',
  sources: [{ title: `${db === 'fishbase' ? 'FishBase' : 'SeaLifeBase'} — ${sci}`, url: fb(sci, db), accessed, kind: 'reference_db', confidence: 'medium', note: 'Résumé général à confirmer par un éditeur BHAR.' }],
});

function sp(
  id: string, frName: string, arName: string, scientificName: string, darija: LocalName[], techniques: Technique[],
  habitat: [string, string], feeding: [string, string] | null, priority = true, altScientificNames: string[] = [],
  db: RefDb = 'fishbase', accessed = ACCESSED,
): Species {
  return {
    id, frName, arName, scientificName, altScientificNames, darija,
    description: empty(),
    habitat: general(habitat[0], habitat[1], scientificName, db, accessed),
    feeding: feeding ? general(feeding[0], feeding[1], scientificName, db, accessed) : empty(),
    distribution: empty(), depthRangeM: empty(), tempRangeC: empty(), spawning: empty(),
    legalMinSize: empty(), protectionStatus: empty(), closures: empty(),
    techniques, photoUrl: null, fishbaseUrl: fb(scientificName, db), priority,
  };
}

// --- Sources des espèces ajoutées le 2026-11-23 (céphalopodes et poissons du bord) ---
const ACCESSED2 = '2026-11-23';
const ARTFIWEB = 'https://www.fao.org/fishery/docs/CDrom/ARTFIMED/ArtFiWeb/mar/metiers/';
/** Fiche « métier » FAO ArtFiMed (sites de débarquement de la Méditerranée marocaine). */
const fao = (sheet: string, site: string): SourceRef => ({
  title: `FAO ArtFiMed (ArtFiWeb) — fiche ${sheet}, ${site}`, url: `${ARTFIWEB}${sheet}.Html`, accessed: ACCESSED2,
  kind: 'scientific', confidence: 'high', note: 'Nom local relevé sur un site de débarquement de la Méditerranée marocaine ; usage atlantique non vérifié.',
});
/** Ligne « Vernacular », pays = Maroc, de la table des noms communs FishBase / SeaLifeBase. */
const comNames = (db: RefDb, id: number, lang: string): SourceRef => ({
  title: `${db === 'fishbase' ? 'FishBase' : 'SeaLifeBase'} — noms communs (Maroc, ${lang})`,
  url: db === 'fishbase' ? `https://www.fishbase.se/ComNames/${id}` : `https://www.sealifebase.se/ComNames/CommonNamesList.php?ID=${id}`,
  accessed: ACCESSED2, kind: 'reference_db', confidence: 'medium', note: 'Nom vernaculaire sans région ni graphie arabe dans la source.',
});

const n = (name: string, sources: SourceRef[], extra: Partial<LocalName> = {}): LocalName => ({ name, verification: 'reported', sources, ...extra });

export const SPECIES: Species[] = [
  sp('loup', 'Loup / Bar', 'القاروص', 'Dicentrarchus labrax',
    [n('Der3i', [SRC.bladi], { note: 'Proposé sans confirmation dans la discussion.' })],
    ['rock_fishing', 'shore', 'surfcasting', 'spearfishing', 'boat'],
    ['Côtier : zones rocheuses, plages agitées, estuaires et ports.', 'ساحلي: مناطق صخرية، شواطئ متحركة، مصبات وموانئ.'],
    ['Prédateur : petits poissons, crustacés, céphalopodes.', 'مفترس: أسماك صغيرة، قشريات، رأسيات الأرجل.']),
  sp('dorade-royale', 'Dorade royale', 'الدنيس', 'Sparus aurata',
    [
      n('Zriga', [SRC.safi, SRC.bladi], { arabic: 'زريقة', region: 'Rabat', note: 'Selon certains internautes, désigne plutôt une autre daurade (rayée) : à confirmer.' }),
      n('Dorada', [SRC.bladi]),
      n('Amoun', [SRC.safi], { arabic: 'أمون', note: 'Nom amazigh rapporté.' }),
    ],
    ['rock_fishing', 'shore', 'surfcasting', 'boat', 'spearfishing'],
    ['Fonds rocheux, sableux et herbiers côtiers, lagunes.', 'قيعان صخرية ورملية وأعشاب بحرية ساحلية، بحيرات شاطئية.'],
    ['Mollusques et crustacés (dentition broyeuse).', 'رخويات وقشريات (أسنان طاحنة).']),
  sp('pagre', 'Pagre', 'الفارس الأحمر', 'Pagrus pagrus', [], ['boat', 'rock_fishing', 'spearfishing'],
    ['Fonds rocheux et mixtes du plateau continental.', 'قيعان صخرية ومختلطة في الجرف القاري.'],
    ['Crustacés, poissons, mollusques.', 'قشريات، أسماك، رخويات.'], true, ['Sparus pagrus']),
  sp('maquereau', 'Maquereau', 'الإسقمري', 'Scomber scombrus',
    [n('Kabaila', [SRC.ecologie, SRC.bladi], { note: 'Aussi orthographié « kabayla ».' }), n('Zaroug', [SRC.ecologie])],
    ['shore', 'boat', 'rock_fishing', 'general'],
    ['Pélagique, en bancs, du large à la côte.', 'سمك سطحي يعيش في أسراب من العرض حتى الساحل.'],
    ['Plancton et petits poissons.', 'عوالق وأسماك صغيرة.'], true, ['Scomber colias']),
  sp('chinchard', 'Chinchard', 'الشرن', 'Trachurus trachurus',
    [n('Chrenne', [SRC.ecologie]), n('Chren', [SRC.bladi])],
    ['shore', 'boat', 'general'],
    ['Pélagique côtier, en bancs.', 'سمك سطحي ساحلي يعيش في أسراب.'],
    ['Petits poissons, crustacés planctoniques.', 'أسماك صغيرة وقشريات عوالقية.']),
  sp('sardine', 'Sardine', 'السردين', 'Sardina pilchardus',
    [n('Sardin', [SRC.safi], { arabic: 'سردين' })],
    ['boat', 'general'],
    ['Petit pélagique côtier, en bancs.', 'سمك سطحي صغير ساحلي يعيش في أسراب.'],
    ['Plancton.', 'عوالق.']),
  sp('merlu', 'Merlu', 'النازلي', 'Merluccius merluccius', [], ['boat'],
    ['Démersal, fonds vaseux du plateau et du talus.', 'سمك قاعي، قيعان طينية للجرف والمنحدر القاري.'],
    ['Poissons et céphalopodes.', 'أسماك ورأسيات الأرجل.'], true, ['Merluccius senegalensis']),
  sp('rouget', 'Rouget', 'السلطان إبراهيم', 'Mullus surmuletus',
    [n('Robio', [SRC.bladi]), n('Salmonette', [SRC.bladi], { region: 'Nord' })],
    ['shore', 'boat', 'surfcasting'],
    ['Fonds sableux, vaseux et rocheux côtiers.', 'قيعان رملية وطينية وصخرية ساحلية.'],
    ['Invertébrés du fond, détectés avec ses barbillons.', 'لافقاريات القاع يكتشفها بشواربه.'], true, ['Mullus barbatus']),
  sp('congre', 'Congre', 'ثعبان البحر', 'Conger conger',
    [n('Sennour', [SRC.bladi, SRC.safi], { arabic: 'سنور' }), n('Noun', [SRC.bladi])],
    ['rock_fishing', 'boat', 'shore'],
    ['Anfractuosités rocheuses, épaves, digues.', 'شقوق صخرية، حطام السفن، الحواجز.'],
    ['Prédateur nocturne : poissons, céphalopodes, crustacés.', 'مفترس ليلي: أسماك، رأسيات الأرجل، قشريات.']),
  sp('dente', 'Denté', 'الدندي', 'Dentex dentex', [], ['boat', 'spearfishing', 'rock_fishing'],
    ['Fonds rocheux, tombants.', 'قيعان صخرية ومنحدرات.'],
    ['Prédateur : poissons, céphalopodes.', 'مفترس: أسماك ورأسيات الأرجل.']),
  sp('merou', 'Mérou brun', 'الهامور', 'Epinephelus marginatus',
    [n('Qorb', [SRC.bladi], { note: 'Orthographié « 9orb » dans la source.' })],
    ['boat', 'spearfishing'],
    ['Fonds rocheux, grottes et failles.', 'قيعان صخرية، مغارات وشقوق.'],
    ['Poissons, céphalopodes, crustacés.', 'أسماك، رأسيات الأرجل، قشريات.']),
  sp('thon-rouge', 'Thon rouge', 'التونة الحمراء', 'Thunnus thynnus',
    [n('Ton', [SRC.safi], { arabic: 'طون' })],
    ['boat'],
    ['Grand pélagique migrateur.', 'سمك سطحي كبير مهاجر.'],
    ['Poissons et céphalopodes pélagiques.', 'أسماك ورأسيات أرجل سطحية.']),
  sp('seriole', 'Sériole', 'السريولة', 'Seriola dumerili', [], ['boat', 'spearfishing', 'rock_fishing'],
    ['Pélagique côtier, près des tombants et épaves.', 'سمك سطحي ساحلي قرب المنحدرات والحطام.'],
    ['Prédateur : poissons, céphalopodes.', 'مفترس: أسماك ورأسيات الأرجل.']),
  sp('sar', 'Sar', 'الشرغو', 'Diplodus sargus',
    [n('Sargho', [SRC.ecologie]), n('Boubradaa', [SRC.ecologie])],
    ['rock_fishing', 'shore', 'surfcasting', 'spearfishing'],
    ['Fonds rocheux côtiers peu profonds, zones de ressac.', 'قيعان صخرية ساحلية ضحلة ومناطق تكسر الأمواج.'],
    ['Omnivore : mollusques, crustacés, algues.', 'قارت: رخويات، قشريات، طحالب.'], false, ['Diplodus cervinus']),
  sp('pageot', 'Pageot commun', 'البرخش', 'Pagellus erythrinus',
    [n('Amzough', [SRC.ecologie, SRC.safi], { arabic: 'أمزوغ' }), n('Brecha', [SRC.ecologie]), n('Breka', [SRC.ecologie]), n('Cachoukou', [SRC.ecologie])],
    ['boat', 'shore'],
    ['Fonds rocheux, sableux et vaseux.', 'قيعان صخرية ورملية وطينية.'], null, false),
  sp('sole', 'Sole', 'سمك موسى', 'Solea solea',
    [n('Hout Moussa', [SRC.ecologie, SRC.bladi])],
    ['surfcasting', 'boat'],
    ['Fonds sableux et vaseux.', 'قيعان رملية وطينية.'], null, false, ['Solea senegalensis']),
  sp('anchois', 'Anchois', 'الأنشوفة', 'Engraulis encrasicolus',
    [n('Lanchouba', [SRC.ecologie])],
    ['boat'],
    ['Petit pélagique côtier, en bancs.', 'سمك سطحي صغير ساحلي في أسراب.'], ['Plancton.', 'عوالق.'], false),

  // --- Ajouts du 2026-11-23. Noms arabes d'affichage (arName) : noms usuels / translittérations,
  // à relire par un arabophone. Noms locaux : uniquement ceux d'une source citée (aucune graphie
  // arabe n'est donnée par ces sources, donc `arabic` reste vide).
  sp('poulpe', 'Poulpe commun', 'الأخطبوط', 'Octopus vulgaris',
    [
      n('Poulpo', [fao('MAABD07m', 'Sidi Abdessalam El Bahri')], { region: 'Méditerranée marocaine', note: 'Relevé sur de nombreux sites de débarquement méditerranéens.' }),
      n('Pulpe', [comNames('sealifebase', 58190, 'arabe')]),
      n('Charnote', [fao('MAAMS07m', 'Amsa')], { region: 'Amsa' }),
      n('Boumazrane', [fao('MAMAS04m', 'Mastassa')], { region: 'Mastassa' }),
    ],
    ['general'],
    ['Fonds rocheux, sableux et vaseux, du littoral jusqu\'au bord du plateau continental.', 'قيعان صخرية ورملية وطينية، من الساحل حتى حافة الجرف القاري.'],
    null, false, [], 'sealifebase', ACCESSED2),
  sp('calamar', 'Calmar commun (calamar)', 'الكلمار', 'Loligo vulgaris',
    [
      n('Calamar', [comNames('sealifebase', 57480, 'espagnol'), fao('MAAMS08m', 'Amsa')], { note: 'Listé en espagnol par SeaLifeBase pour le Maroc ; relevé aussi à Amsa (FAO).' }),
      n('Canamar', [fao('MADAL07m', 'Dalia')], { region: 'Méditerranée marocaine' }),
    ],
    ['general', 'boat'],
    ['Entre fond et pleine eau : proche du fond pendant la ponte, en pleine eau le reste du temps.', 'بين القاع والمياه المفتوحة: قرب القاع وقت التكاثر، وفي المياه المفتوحة باقي الوقت.'],
    ['Prédateur : les jeunes mangent du plancton, les adultes surtout des poissons, parfois céphalopodes et crustacés.', 'مفترس: الصغار تأكل العوالق، والبالغة أساسًا الأسماك وأحيانًا رأسيات الأرجل والقشريات.'],
    false, [], 'sealifebase', ACCESSED2),
  sp('seiche', 'Seiche commune', 'الحبّار (السيبيا)', 'Sepia officinalis',
    [
      n('Choupo', [fao('MAALI01m', 'lagune de Sidi Ali')], { region: 'Méditerranée marocaine', note: 'Relevé sur de nombreux sites méditerranéens.' }),
      n('Chubei', [comNames('sealifebase', 57474, 'arabe')]),
      n('Tchoupechto', [fao('MAKAL01m', 'Kallat')], { region: 'Kallat' }),
      n('Sepia', [fao('MABOU04m', 'Bouyahyaten')], { region: 'Bouyahyaten' }),
    ],
    ['general'],
    ['Près du fond, surtout sur sable et vase, de la côte jusqu\'à 200 m ; plus près de la côte au printemps et en été.', 'قرب القاع، خاصة فوق الرمل والطين، من الساحل حتى 200 م؛ تقترب من الساحل في الربيع والصيف.'],
    ['Petits mollusques, crabes, crevettes et jeunes poissons de fond ; s\'enfouit le jour et chasse à l\'affût.', 'رخويات صغيرة وسرطانات وقمرون وصغار أسماك القاع؛ تختبئ في الرمل نهارًا وتصطاد بالكمين.'],
    false, [], 'sealifebase', ACCESSED2),
  sp('courbine', 'Maigre (courbine)', 'الكوربين', 'Argyrosomus regius', [],
    ['general'],
    ['Eaux côtières et du plateau, près du fond comme en surface ; les jeunes entrent dans les estuaires et lagunes.', 'مياه ساحلية ومياه الجرف، قرب القاع وعند السطح؛ الصغار تدخل المصبات والبحيرات الساحلية.'],
    ['Poissons et crustacés nageurs.', 'أسماك وقشريات سابحة.'], false, [], 'fishbase', ACCESSED2),
  sp('ombrine', 'Ombrine côtière', 'الأومبرين', 'Umbrina cirrosa',
    [n('Meskar', [comNames('fishbase', 1306, 'arabe')])],
    ['general'],
    ['Fonds rocheux et sableux côtiers ; les jeunes entrent dans les estuaires.', 'قيعان صخرية ورملية ساحلية؛ الصغار تدخل المصبات.'],
    ['Invertébrés du fond.', 'لافقاريات القاع.'], false, [], 'fishbase', ACCESSED2),
  sp('tassergal', 'Tassergal', 'السمك الأزرق (التاسرغال)', 'Pomatomus saltatrix', [],
    ['general', 'shore', 'surfcasting', 'rock_fishing'],
    ['Eaux du large et côtières, surtout le long des plages à vagues et des pointes rocheuses, en eau claire et agitée.', 'مياه مفتوحة وساحلية، خاصة على طول الشواطئ ذات الأمواج والرؤوس الصخرية، في ماء صافٍ ومتحرك.'],
    ['Poissons, crustacés et céphalopodes ; vorace, attaque les bancs de mulets.', 'أسماك وقشريات ورأسيات الأرجل؛ شره ويهاجم أسراب البوري.'], false, [], 'fishbase', ACCESSED2),
  sp('marbre', 'Marbré', 'المرمور', 'Lithognathus mormyrus',
    [n('Rmouli', [fao('MABOK02m', 'Bokana (embouchure de la Moulouya)')], { region: 'Méditerranée marocaine' })],
    ['general'],
    ['Fonds sableux et vaseux, herbiers et estuaires ; vit en groupes.', 'قيعان رملية وطينية وأعشاب بحرية ومصبات؛ يعيش في جماعات.'],
    ['Vers, mollusques et petits crustacés.', 'ديدان ورخويات وقشريات صغيرة.'], false, [], 'fishbase', ACCESSED2),
  sp('dorade-grise', 'Griset (dorade grise)', 'الدنيس الرمادي', 'Spondyliosoma cantharus',
    [
      n('Boussenane', [fao('MALZB02m', 'Laazib (Boujidar)')], { region: 'Laazib, Sehel' }),
      n('Azeghza', [fao('MALZS02m', 'Laazib (Sidi Chaib)')], { region: 'Laazib' }),
    ],
    ['general'],
    ['Herbiers, fonds rocheux et sableux ; vit en groupes.', 'أعشاب بحرية وقيعان صخرية ورملية؛ يعيش في جماعات.'],
    ['Omnivore : algues et petits invertébrés, surtout crustacés.', 'قارت: طحالب ولافقاريات صغيرة، خاصة القشريات.'], false, [], 'fishbase', ACCESSED2),
  sp('mulet', 'Mulet cabot', 'البوري', 'Mugil cephalus',
    [n('Bouchakfa', [comNames('fishbase', 785, 'arabe')])],
    ['general'],
    ['Eaux côtières, entre dans les estuaires et lagunes ; en bancs sur sable ou vase, de 0 à 10 m.', 'مياه ساحلية، يدخل المصبات والبحيرات؛ في أسراب فوق الرمل أو الطين بين 0 و10 م.'],
    ['Actif le jour : détritus, micro-algues et petits organismes du fond.', 'نشيط نهارًا: فتات عضوي وطحالب دقيقة وكائنات قاعية صغيرة.'], false, [], 'fishbase', ACCESSED2),
  sp('saupe', 'Saupe', 'الشلبة', 'Sarpa salpa',
    [
      n('Charfa', [fao('MATAH01m', 'Tahya')], { region: 'Tahya' }),
      n('Hallamma', [fao('MAFTO02m', 'Sidi Ftouh')], { region: 'Sidi Ftouh' }),
    ],
    ['general'],
    ['Fonds rocheux et sables couverts d\'algues ; vit en groupes.', 'قيعان صخرية ورمال مغطاة بالطحالب؛ تعيش في جماعات.'],
    ['Jeunes surtout carnivores (crustacés), adultes presque uniquement herbivores (algues).', 'الصغار لاحمة غالبًا (قشريات)، والبالغة عاشبة تقريبًا بالكامل (طحالب).'], false, [], 'fishbase', ACCESSED2),
  sp('bonite', 'Bonite à dos rayé', 'البلاميطة', 'Sarda sarda',
    [
      n('Bonito', [fao('MACAL02m', 'Cala Iris')], { region: 'Méditerranée marocaine' }),
      n('Balamid', [comNames('fishbase', 115, 'arabe')]),
      n('Bounitou', [comNames('fishbase', 115, 'arabe')]),
    ],
    ['general'],
    ['Pleine eau, près des côtes, en bancs ; peut entrer dans les estuaires.', 'مياه مفتوحة قرب السواحل، في أسراب؛ قد تدخل المصبات.'],
    ['Petits poissons en bancs, calmars et crevettes.', 'أسماك صغيرة في أسراب، كلمار وقمرون.'], false, [], 'fishbase', ACCESSED2),

  // --- Ajoutées le 2026-12-03 (ordre éditorial du Guide malin V2). Habitat / alimentation : FishBase (à confirmer).
  // Nom arabe : aucun nom arabe standard trouvé dans une source fiable pour la bogue, le barracuda et la
  // liche → nom scientifique affiché (rien d'inventé). Noms locaux : voir fishing_profiles (guide FAO/INRH).
  sp('bogue', 'Bogue', 'Boops boops', 'Boops boops', [], ['shore', 'rock_fishing'],
    ['Plateau ou pélagique côtier sur fonds variés (sable, vase, roches, algues) ; grégaire, monte en surface surtout la nuit.', 'على الرصيف القاري أو قرب السطح فوق قيعان متنوعة؛ يعيش في جماعات ويصعد إلى السطح خاصة ليلا.'],
    ['Omnivore, se nourrit surtout de crustacés, aussi planctophage.', 'آكل لكل شيء، يتغذى أساسا على القشريات وأيضا على العوالق.'], true, [], 'fishbase', '2026-12-03'),
  sp('barracuda', 'Barracuda européen', 'Sphyraena sphyraena', 'Sphyraena sphyraena', [], ['shore', 'boat'],
    ['Pélagique au-dessus de fonds rocheux et sableux, de la côte jusqu\'à 100 m ; les jeunes plus près du fond.', 'سطحي فوق القيعان الصخرية والرملية، من الساحل حتى 100 متر؛ الصغار أقرب إلى القاع.'],
    ['Surtout des poissons, moins souvent céphalopodes et crustacés.', 'يتغذى أساسا على الأسماك، وبدرجة أقل على رأسيات الأرجل والقشريات.'], true, [], 'fishbase', '2026-12-03'),
  sp('liche', 'Liche', 'Lichia amia', 'Lichia amia', [], ['shore'],
    ['Adultes en eaux côtières, y compris les estuaires ; les juvéniles entrent souvent dans les estuaires.', 'البالغون في المياه الساحلية بما فيها المصبات؛ الصغار يدخلون المصبات غالبا.'],
    ['Surtout des poissons ; les juvéniles préfèrent les crustacés.', 'يتغذى أساسا على الأسماك؛ الصغار يفضلون القشريات.'], true, [], 'fishbase', '2026-12-03'),
];

export const speciesById = (id: string) => SPECIES.find((s) => s.id === id) ?? null;

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Search across French, Arabic, darija variants and scientific names. */
export function searchSpecies(q: string, list: Species[] = SPECIES): Species[] {
  const k = norm(q.trim());
  if (!k) return list;
  return list.filter((s) =>
    [s.frName, s.arName, s.scientificName, ...(s.altScientificNames ?? []), ...s.darija.flatMap((d) => [d.name, d.arabic ?? ''])]
      .some((x) => norm(x).includes(k)),
  );
}

/** Public display rule: a field is only shown as a FACT if verified. */
export const isDisplayableFact = (f: VerifiedField<unknown>) => f.value !== null && f.verification === 'verified';

/** Annual calendar entries (per region & species). Every entry requires a source that was read. */
export interface CalendarEntry {
  speciesId: string;
  region: string;
  kind: 'presence' | 'migration' | 'spawning' | 'feeding' | 'restriction';
  months: number[]; // 1..12
  verification: Verification;
  sources: SourceRef[];
  note?: string;
  /** Note shown under the line, in the app language (otherwise `note`). */
  noteI18n?: { fr: string; ar: string };
}

// Sources read on 06/12/2026 (pages opened, dates read on the page). Nothing else is shown:
// no Moroccan source found for the other species → no line.
const ACC = '2026-12-06';
const HESPRESS_POULPE_SEPT26: SourceRef = { title: 'Hespress FR — La pêche au poulpe suspendue pendant plus de trois mois (décision PLP-11/26 du 07/09/2026)', url: 'https://fr.hespress.com/487492-la-peche-au-poulpe-suspendue-pendant-plus-de-trois-mois-pour-preserver-la-ressource.html', accessed: ACC, kind: 'secondary', confidence: 'medium' };
const HESPRESS_POULPE_JAN26: SourceRef = { title: 'Hespress FR — Pêche du poulpe : démarrage de la campagne hivernale 2026 (PLP-10/25 et PLP-11/25)', url: 'https://fr.hespress.com/457031-peche-du-poulpe-un-demarrage-tres-prometteur-pour-la-campagne-hivernale-2026.html', accessed: ACC, kind: 'secondary', confidence: 'medium' };
const DRIDI_2022: SourceRef = { title: 'Dridi et al. (INRH), AACL Bioflux 15(5), 2022 — reproduction du poulpe, Atlantique sud marocain', url: 'https://bioflux.com.ro/docs/2022.2374-2387.pdf', accessed: ACC, kind: 'scientific', confidence: 'high' };
const AMENZOUI_2006: SourceRef = { title: 'Amenzoui et al., C. R. Biologies 329(11), 2006 — reproduction de la sardine, Laâyoune', url: 'https://comptes-rendus.academie-sciences.fr/biologies/articles/10.1016/j.crvi.2006.08.002/', accessed: ACC, kind: 'scientific', confidence: 'high' };
const BAIBBAT_2022: SourceRef = { title: 'Thèse (résumé), Université Ibn Tofail, 2022 — bonite (Sarda sarda), sud du Maroc', url: 'https://fs.uit.ac.ma/wp-content/uploads/2022/07/RESUME-BAIBBAT-SID-AHMED.pdf', accessed: ACC, kind: 'scientific', confidence: 'medium' };
const LAMRINI_1998: SourceRef = { title: 'Lamrini, Actes IAV Hassan II, 1998 — reproduction du pageot (Pagellus acarne), Atlantique marocain', url: 'https://agrimaroc.org/index.php/Actes_IAVH2/article/download/31/10', accessed: ACC, kind: 'scientific', confidence: 'medium' };

const cal = (speciesId: string, regions: string[], kind: CalendarEntry['kind'], months: number[], sources: SourceRef[], noteI18n: { fr: string; ar: string }): CalendarEntry[] =>
  regions.map((region) => ({ speciesId, region, kind, months, verification: 'verified' as Verification, sources, note: noteI18n.fr, noteI18n }));

export const CALENDAR_SEED: CalendarEntry[] = [
  // Octopus biological rest: decided every year by the fisheries department (2026 dates).
  ...cal('poulpe', ['sahara'], 'restriction', [1, 2, 9, 10, 11, 12], [HESPRESS_POULPE_JAN26, HESPRESS_POULPE_SEPT26], {
    fr: "Repos biologique 2026 (pêche professionnelle) : du 10/09 au 15/12/2026 de Sidi El Ghazi à Lagouira, et du 03/01 au 02/02/2026 dans la bande des 8 milles de Boujdour à Tan-Tan. Les dates changent chaque année ; la pêche de loisir n'est pas citée.",
    ar: 'الراحة البيولوجية 2026 (الصيد المهني): من 10/09 إلى 15/12/2026 من سيدي الغازي إلى لكويرة، ومن 03/01 إلى 02/02/2026 في شريط 8 أميال من بوجدور إلى طانطان. التواريخ تتغير كل سنة؛ الصيد الترفيهي غير مذكور.',
  }),
  ...cal('poulpe', ['atlantique_sud'], 'restriction', [1, 2], [HESPRESS_POULPE_JAN26], {
    fr: 'Du 03/01 au 02/02/2026 : interdiction dans la bande des 8 milles de Boujdour à Tan-Tan (protection des juvéniles). Les dates changent chaque année.',
    ar: 'من 03/01 إلى 02/02/2026: منع في شريط 8 أميال من بوجدور إلى طانطان (حماية الصغار). التواريخ تتغير كل سنة.',
  }),
  ...cal('poulpe', ['sahara'], 'spawning', [3, 4, 5, 9, 10], [DRIDI_2022], {
    fr: "Boujdour – Cintra : ponte principale mars–mai, secondaire septembre–octobre (elle a lieu toute l'année).",
    ar: 'بوجدور – سينترا: التبويض الرئيسي مارس–ماي، والثانوي شتنبر–أكتوبر (يحدث طوال السنة).',
  }),
  ...cal('sardine', ['sahara'], 'spawning', [10, 11, 12, 1, 2, 3, 4, 5, 6, 7], [AMENZOUI_2006], {
    fr: "Région de Laâyoune : ponte d'octobre à juillet, pic d'octobre à février.",
    ar: 'منطقة العيون: التبويض من أكتوبر إلى يوليوز، والذروة من أكتوبر إلى فبراير.',
  }),
  ...cal('bonite', ['atlantique_sud', 'sahara'], 'spawning', [5, 6, 7], [BAIBBAT_2022], {
    fr: 'Sud du Maroc : ponte de mai à juillet.',
    ar: 'جنوب المغرب: التبويض من ماي إلى يوليوز.',
  }),
  ...cal('pageot', ['detroit', 'atlantique_nord', 'atlantique_sud'], 'spawning', [5, 6, 7, 8, 9, 10, 11], [LAMRINI_1998], {
    fr: 'Tanger, Larache, Casablanca, Agadir : ponte de mai à novembre, plus longue au sud.',
    ar: 'طنجة، العرائش، الدار البيضاء، أكادير: التبويض من ماي إلى نونبر، وأطول في الجنوب.',
  }),
];

/** Regulation records. Values are only displayed when verified (official source + date). */
export interface RegulationRecord {
  id: string;
  title: string;
  kind: 'min_size' | 'protected_species' | 'closure' | 'zone' | 'technique' | 'license' | 'reference';
  speciesId?: string | null;
  scope: string;
  value?: string | null;
  verification: Verification | 'outdated';
  officialSource: SourceRef | null;
  verifiedAt: string | null;
}

export const REGULATION_SEED: RegulationRecord[] = [
  {
    id: 'ma-arrete-1154-88',
    title: 'Arrêté n° 1154-88 du 3 octobre 1988 fixant la taille marchande minimale des espèces pêchées dans les eaux maritimes marocaines (modifié notamment par les arrêtés n° 352-89 et n° 652-92)',
    kind: 'reference',
    scope: 'Eaux maritimes marocaines — tailles marchandes minimales',
    value: null,
    verification: 'to_verify',
    officialSource: {
      title: 'Copie secondaire (FH2MRE) du tableau annexe — à confronter au Bulletin officiel et aux textes en vigueur',
      url: 'https://www.fh2mre.ma/fh2mre_wp/wp-content/uploads/2011/07/dimension_poissons.pdf',
      accessed: ACCESSED,
      kind: 'secondary',
      confidence: 'low',
      note: 'Document numérisé dont le tableau est difficile à lire ; texte possiblement modifié depuis. Aucune valeur n\'est affichée tant qu\'un éditeur ne l\'a pas vérifiée au BO / auprès du Département de la Pêche Maritime.',
    },
    verifiedAt: null,
  },
];
