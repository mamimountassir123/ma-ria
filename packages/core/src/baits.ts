/**
 * Appâts utilisés par les pêcheurs à la canne au Maroc (الطعوم).
 *
 * Relevé du 07/12/2026 dans des sources marocaines (blogs et guides de pêcheurs, boutiques, chaînes
 * YouTube) : chaque appât, chaque nom darija et chaque espèce liée cite sa source (BAIT_SOURCES) et un
 * extrait mot pour mot. Ce sont des usages de pêcheurs, pas des règles ni des données mesurées :
 * statut 'to_verify' (relecture par un éditeur MOUJA). Noms darija retenus : confiance moyenne ou
 * haute seulement (au moins une source clairement marocaine) ; les noms ambigus sont exclus
 * (« البيوضة » désigne selon les sources des céphalopodes ou un leurre clair ; « بوشوك » un appât ou un poisson).
 * Aucune règle juridique n'est affichée ici (le texte sur les appâts toxiques n'est pas encore vérifié au BO).
 */
export type BaitKind = 'natural' | 'live' | 'artificial';
export type BaitIconId =
  | 'sardine' | 'anchovy' | 'mackerel' | 'squid' | 'cuttlefish' | 'octopus' | 'shrimp' | 'crab' | 'hermit'
  | 'worm' | 'worm_red' | 'mussel' | 'razor' | 'limpet' | 'bread' | 'softlure' | 'minnow' | 'jig' | 'egi' | 'cockle' | 'algae' | 'paste';

export interface BaitSource { id: string; title: string; publisher: string; url: string; accessed: string }
export interface BaitName { name: string; script: 'arabic' | 'latin'; source: string; quote: string; confidence: 'medium' | 'high' }
export interface Bait {
  id: string;
  kind: BaitKind;
  icon: BaitIconId;
  name: { fr: string; ar: string | null };
  darija: BaitName[];
  desc: { fr: string; ar: string };
  /** Espèces MOUJA citées par les sources pour cet appât. */
  species: string[];
  sources: string[];
  quote: string;
  verification: 'to_verify';
}

const A = '2026-12-07';
export const BAIT_SOURCES: BaitSource[] = [
  { id: 'B1', title: 'La pêche au Maroc – Conseils et techniques de pêche', publisher: 'pecheaumaroc.ma', url: 'http://pecheaumaroc.ma/technique-de_peche.html', accessed: A },
  { id: 'B2', title: 'Techniques de pêche au Maroc côte Méditerranée et Atlantique', publisher: 'Seamar Fishing', url: 'https://seamar.ma/techniques-de-peche-au-maroc-cote-mediterranee-et-atlantique/', accessed: A },
  { id: 'B3', title: 'Pêche au Maroc : guide des meilleurs sites, techniques et espèces', publisher: 'Mes Loisirs', url: 'https://mesloisirs.ma/blog/guide-peche-maroc-meilleurs-sites-techniques', accessed: A },
  { id: 'B4', title: 'الصيد بالقصبة — الطعوم حسب المواسم', publisher: 'peche-poisson.blogspot.com', url: 'http://peche-poisson.blogspot.com/2019/12/blog-post_21.html', accessed: A },
  { id: 'B5', title: 'سمك الشرغو sar — محبي الصيد بالقصبة', publisher: 'amateurspeche.blogspot.com', url: 'https://amateurspeche.blogspot.com/2019/03/sar.html', accessed: A },
  { id: 'B6', title: 'تقنيات الصيد بالقصبة', publisher: 'pechormaroc.blogspot.com', url: 'https://pechormaroc.blogspot.com/2013/11/blog-post_30.html', accessed: A },
  { id: 'B7', title: 'صيد سمك الدرعي (القاروص) في المغرب', publisher: 'محترف الصيد البحري', url: 'https://www.mohtarifassayd.com/2026/09/barloup-de-mer.html', accessed: A },
  { id: 'B8', title: 'صيد سمك البوري في المغرب', publisher: 'محترف الصيد البحري', url: 'https://www.mohtarifassayd.com/2026/09/blog-post_03.html', accessed: A },
  { id: 'B9', title: 'استعمال مخ الاخطبوط كطعم للصيد بالقصبة', publisher: 'peche-poisson.blogspot.com', url: 'http://peche-poisson.blogspot.com/2019/02/blog-post_16.html', accessed: A },
  { id: 'B10', title: 'الصيد بالقصبة هواية السلاويين والرباطيين', publisher: 'achtari24.com', url: 'https://achtari24.com/الصيد-بالقصبة-هواية-السلاويين-والربا.html', accessed: A },
  { id: 'B11', title: 'الصيد في رصيف ميناء الدار البيضاء — القمرون الحي', publisher: 'YouTube', url: 'https://www.youtube.com/watch?v=4_FlkFc875s', accessed: A },
  { id: 'B12', title: 'تقنيات الصيد بالقصبة', publisher: 'techniquepeche.blogspot.com', url: 'http://techniquepeche.blogspot.com/', accessed: A },
  { id: 'B13', title: 'طريقة صيد سمكة الشلبة او الحلامة', publisher: 'peche-poisson.blogspot.com', url: 'http://peche-poisson.blogspot.com/2019/12/blog-post.html', accessed: A },
  { id: 'B14', title: 'كيفية صيد سمكة زريقة ؟ Pêche au dorad royal', publisher: 'Holiday Hedonism (blog)', url: 'http://holiday-hedonism.blogspot.com/2011/10/peche-au-dorad-royal.html', accessed: A },
  { id: 'B15', title: "La meilleure technique pour enfiler un crabe dans l'hameçon", publisher: 'Peche Maroc (blog)', url: 'http://peche-maroc.blogspot.com/2009/07/la-meilleure-technique-pour-enfiler-un.html?m=1', accessed: A },
  { id: 'B16', title: 'مونطاج فعال لصيد سمك الدرعي بالطعوم الاصطناعية', publisher: 'peche-poisson.blogspot.com', url: 'http://peche-poisson.blogspot.com/2019/12/blog-post_19.html', accessed: A },
  { id: 'B17', title: 'طعم اصطناعي مصنوع من السيلكون — الصيد بالقصبة', publisher: 'Anzid pêche / أزكاو (boutique marocaine)', url: 'https://azgaw.com/product/%D8%B7%D8%B9%D9%85-%D8%A7%D8%B5%D8%B7%D9%86%D8%A7%D8%B9%D9%8A-%D9%85%D8%B5%D9%86%D9%88%D8%B9-%D9%85%D9%86-%D8%A7%D9%84%D8%B3%D9%8A%D9%84%D9%83%D9%88%D9%86-%D8%A7%D9%84%D8%B5%D9%8A%D8%AF-%D8%A8%D8%A7%D9%84%D9%82%D8%B5%D8%A8%D8%A9-anzid-peche', accessed: A },
  { id: 'B18', title: 'طعم اصطناعي للصيد بالقصبة مصنوع من حديد', publisher: 'Anzid pêche / أزكاو (boutique marocaine)', url: 'https://azgaw.com/product/%D8%B7%D8%B9%D9%85-%D8%A7%D8%B5%D8%B7%D9%86%D8%A7%D8%B9%D9%8A-%D9%84%D9%84%D8%B5%D9%8A%D8%AF-%D8%A8%D8%A7%D9%84%D9%82%D8%B5%D8%A8%D8%A9-%D9%85%D8%B5%D9%86%D9%88%D8%B9-%D9%85%D9%86-%D8%AD%D8%AF%D9%8A%D8%AF', accessed: A },
  { id: 'B19', title: 'الصيد بالطعم الحي - Pêche au vif à Naila, Akhfennir', publisher: 'ملتقى الرياس Le Carrefour Des Pêcheurs (YouTube)', url: 'https://www.youtube.com/watch?v=IyqZOk0iRdk', accessed: A },
  { id: 'B20', title: 'أسهل طريقة لصيد الكلمار — calamar et seiche', publisher: 'Abdelilah fishing (YouTube)', url: 'https://www.youtube.com/watch?v=ECx_1P32GiA', accessed: A },
  { id: 'B21', title: 'الصيد بالقصبة — عجينة البيلوطة', publisher: 'peche-poisson.blogspot.com', url: 'http://peche-poisson.blogspot.com/', accessed: A },
  { id: 'B22', title: 'حصيلة اليوم — سمك ابلاغ بطعم البوخو', publisher: 'Amine Fishing (YouTube)', url: 'https://www.youtube.com/watch?v=jptfNVuvJmY', accessed: A },
];

const n = (name: string, source: string, quote: string, confidence: 'medium' | 'high' = 'high', script: 'arabic' | 'latin' = 'arabic'): BaitName => ({ name, script, source, quote, confidence });
const T = 'to_verify' as const;

export const BAITS: Bait[] = [
  { id: 'sardine', kind: 'natural', icon: 'sardine', name: { fr: 'Sardine', ar: 'السردين' },
    darija: [n('السردين', 'B4', 'مع الاعتماد على السردين كطعم اساسي صالح دائما اذا كانت حالة البحر تسمح بذلك')],
    desc: { fr: 'Appât de base, en filets ou en morceaux, frais ou salé la veille.', ar: 'طعم أساسي، شرائح أو قطع، طازج أو مملح من الليلة السابقة.' },
    species: ['sar', 'loup', 'congre', 'ombrine', 'sole'], sources: ['B1', 'B2', 'B3', 'B4'], verification: T,
    quote: 'des sardines achetées la veille et mises dans le sel ... très conseillée par mer montée pour les sars, sars tambour, oblates' },
  { id: 'pelote', kind: 'natural', icon: 'paste', name: { fr: 'Pelote (pâte de sardine)', ar: 'عجينة السردين' },
    darija: [n('بيلوطا', 'B6', 'يمكن إستعمال عجينة الصيد << بيلوطا >> كطعم للسمك , وهي تحضر من لحم سمك السردين'), n('البيلوطة', 'B21', 'بعجينة البيلوطة قد يتمكن الصياد من كل انواع الاسماك لكن اكثرها اصطيادا هو سمك الشرغو')],
    desc: { fr: 'Chair de sardine pétrie avec farine ou sable, pêchée au flotteur près des rochers.', ar: 'لحم السردين يُعجن مع الدقيق أو الرمل، ويُصطاد به بالفلينة قرب الصخور.' },
    species: ['sar', 'mulet', 'saupe', 'bogue'], sources: ['B1', 'B2', 'B6'], verification: T,
    quote: 'une pâte ou pelote à base de sardine ... notamment associée au sar, à la saupe, à la bogue et parfois au mulet' },
  { id: 'maquereau', kind: 'natural', icon: 'mackerel', name: { fr: 'Maquereau (chair)', ar: 'الإسقمري' }, darija: [],
    desc: { fr: 'Chair pour la pêche à dériver ; vivant pour la traîne au large.', ar: 'لحمه للصيد بالانجراف، وحياً للجر في عرض البحر.' },
    species: ['loup', 'sar', 'chinchard', 'bogue'], sources: ['B1', 'B3'], verification: T,
    quote: 'la crevette vivante de préférence a défaut la crevette morte, filet de sardine, chair de maquereau et tous les verres' },
  { id: 'calamar', kind: 'natural', icon: 'squid', name: { fr: 'Calamar', ar: 'الكلمار' },
    darija: [n('الكلمار', 'B7', 'في البحر الهائج ذي الرغوة الكثيفة، يعتبر الكلمار أو السيبيا هو الطعم الملكي رقم واحد', 'medium'), n('الكلامار', 'B5', 'البيوضة ( الحبار والكلامار أو الأخطبوط )', 'medium')],
    desc: { fr: "Chair blanche résistante, appât d'automne et de mer agitée.", ar: 'لحم أبيض متين، طعم الخريف والبحر الهائج.' },
    species: ['loup', 'sar'], sources: ['B1', 'B7', 'B5'], verification: T,
    quote: 'les appâts blancs spécifiques pour les mois blancs ... Septembre, Octobre, Novembre, Décembre. Ces appâts sont : le poulpe, le calamar, sépia, escargot de mer' },
  { id: 'seiche', kind: 'natural', icon: 'cuttlefish', name: { fr: 'Seiche', ar: 'الحبار' },
    darija: [n('السيبيا', 'B7', 'تحاكي أسماك الحبار (الشوكة / السيبيا) أو الكلمار', 'medium'), n('sépia', 'B1', 'Ces appâts sont : le poulpe, le calamar, sépia, escargot de mer', 'medium', 'latin')],
    desc: { fr: "Appât blanc d'automne, aussi en lanières sur fond rocheux.", ar: 'طعم أبيض للخريف، ويستعمل أيضاً شرائح في القاع الصخري.' },
    species: ['loup', 'sar', 'dorade-royale', 'congre'], sources: ['B1', 'B7'], verification: T,
    quote: 'الكلمار أو السيبيا هو الطعم الملكي رقم واحد بفضل متانة لحمه ورائحته النفاذة' },
  { id: 'poulpe', kind: 'natural', icon: 'octopus', name: { fr: 'Poulpe', ar: 'الأخطبوط' }, darija: [],
    desc: { fr: "Chair blanche d'automne ; la tête est conseillée pour le bar et les gros sars.", ar: 'لحم أبيض للخريف، ويُنصح بمخه للدرعي والشرغو الكبير.' },
    species: ['loup', 'sar'], sources: ['B9', 'B1'], verification: T,
    quote: 'بالنسبة للمخ كطعم.فهو مفضل لسمك الدرعي (بوشوك) و سمك الشرغو من الصنف الكبير خصوصا' },
  { id: 'crevette', kind: 'natural', icon: 'shrimp', name: { fr: 'Crevette (vivante ou morte)', ar: 'الروبيان' },
    darija: [n('القمرون', 'B10', 'أنواع أخرى من الطعم كـ”الدودة، و”القمرون”'), n('القمرون', 'B11', '#الصيد بالقمرون,#القمرون الحي,#الحصول على الطعم')],
    desc: { fr: 'De préférence vivante, pêchée à dériver ou au flotteur.', ar: 'يُفضَّل حياً، ويُصطاد به بالانجراف أو بالفلينة.' },
    species: ['loup', 'maquereau', 'sar', 'chinchard', 'bogue'], sources: ['B1', 'B5', 'B10', 'B11'], verification: T,
    quote: 'Bars – oblades – maquereaux – sars – orphies – chinchards – bogues – bars mouchetés, etc.' },
  { id: 'crabe', kind: 'natural', icon: 'crab', name: { fr: 'Crabe (mou ou dur)', ar: 'سرطان البحر' },
    darija: [n('الفاسخة', 'B12', 'طريقة تركيب الطعم ( سلطعون البحر) و كما تسمى في المغرب ب الفاسخة او عكريش'), n('عكريش', 'B12', 'و كما تسمى في المغرب ب الفاسخة او عكريش'), n('faskha', 'B15', 'le crabe mou (faskha)', 'medium', 'latin')],
    desc: { fr: 'Le crabe mou (en mue) est très recherché pour la dorade, le sar et le bar.', ar: 'السرطان الطري (الفاسخة) مطلوب لصيد الزريقة والشرغو والدرعي.' },
    species: ['dorade-royale', 'loup', 'sar'], sources: ['B15', 'B14', 'B1', 'B12'], verification: T,
    quote: 'le crabe mou (faskha) ... le gros loup (der3i) ... la grosse dorade (zri9a)' },
  { id: 'moule', kind: 'natural', icon: 'mussel', name: { fr: 'Moule', ar: 'بلح البحر' },
    darija: [n('بوزروك', 'B12', 'بلح البحر أو بوزروك حسب التسمية المحلية بالمغرب'), n('بوزروك', 'B13', '" الرش" وهو طحن بلح البحر "بوزرووك" الصغير مع الرمل')],
    desc: { fr: 'Appât de roche ; broyée avec du sable, elle sert aussi d’amorce (« الرش »).', ar: 'طعم للمصايد الصخرية، ويُدق مع الرمل ليُستعمل رشّاً لجلب السمك.' },
    species: ['sar', 'dorade-royale', 'congre'], sources: ['B1', 'B12', 'B13'], verification: T,
    quote: 'elle cible les gros poissons : sar, sar tambour, dorade royale, congre ... En premier vient la moule, le crabe' },
  { id: 'couteau', kind: 'natural', icon: 'razor', name: { fr: 'Couteau', ar: null }, darija: [],
    desc: { fr: 'Coquillage cité parmi les appâts de surfcasting sur les plages atlantiques.', ar: 'صدفة مذكورة ضمن طعوم الصيد من الشاطئ على الساحل الأطلسي.' },
    species: ['loup', 'sar', 'congre', 'ombrine', 'sole'], sources: ['B3', 'B1'], verification: T,
    quote: 'Ver de sable (ver de mer), couteau, crevette, moule, sardine, calamar' },
  { id: 'escargot-de-mer', kind: 'natural', icon: 'limpet', name: { fr: 'Escargot de mer', ar: 'حلزون البحر' },
    darija: [n('الجغل', 'B5', 'خاصة بلح البحر وحلزون البحر (الفشة-تالكنوزت-الجغل)', 'medium')],
    desc: { fr: "Coquillage de roche, appât « blanc » d'automne, pêché posé.", ar: 'صدفة صخرية، طعم الخريف في الصيد الثابت.' },
    species: ['sar', 'dorade-royale', 'congre'], sources: ['B1', 'B5'], verification: T,
    quote: 'un hameçon renversé 0.2 a 0.3 pour les mollusques, « moule, crabe, sèche, escargot de mer »' },
  { id: 'boukho', kind: 'live', icon: 'worm_red', name: { fr: "Boukho (ver d'El Jadida)", ar: 'دودة البوخو' },
    darija: [n('البوخو', 'B14', 'أنا أفضل صيدها بالبوخو الكتواجد عندنا بالجديدة لانها لا تقاومه'), n('بوخو', 'B5', 'يتغذى على الديدان بجميع بأنواعها (بوخو-دودة الحرشة - سباكيتي-امريانا.. )'), n('boukho', 'B1', "le ver du sable, boukho d'El Jadida, arénicole", 'high', 'latin')],
    desc: { fr: "Ver marin local d'El Jadida, utilisé toute l'année ; espèce scientifique non précisée par les sources.", ar: 'دودة بحرية محلية من الجديدة تُستعمل طوال السنة؛ نوعها العلمي غير محدد في المصادر.' },
    species: ['dorade-royale', 'loup', 'sar', 'congre', 'ombrine'], sources: ['B1', 'B14', 'B5', 'B22'], verification: T,
    quote: "les autres appâts utilisés toute l'année notamment : le ver du sable, boukho d'El Jadida, arénicole" },
  { id: 'ver-de-sable', kind: 'live', icon: 'worm', name: { fr: 'Ver de sable', ar: 'دودة الرمل' },
    darija: [n('الحنيش', 'B8', 'صديقي في الصيد يستخدم دائماً دودة الرمل (التي نسميها "الحنيش")', 'medium')],
    desc: { fr: "Ver de plage, appât de surfcasting toute l'année ; aussi pour le mulet.", ar: 'دودة الشاطئ، طعم للصيد من الشاطئ طوال السنة، وأيضاً للبوري.' },
    species: ['loup', 'sar', 'congre', 'ombrine', 'sole', 'mulet'], sources: ['B1', 'B3', 'B8'], verification: T,
    quote: "les autres appâts utilisés toute l'année notamment : le ver du sable" },
  { id: 'arenicole', kind: 'live', icon: 'worm', name: { fr: 'Arénicole', ar: null }, darija: [],
    desc: { fr: 'Ver cité à part du ver de sable parmi les appâts de surfcasting.', ar: 'دودة مذكورة منفصلة عن دودة الرمل ضمن طعوم الصيد من الشاطئ.' },
    species: ['loup', 'sar', 'congre', 'ombrine', 'sole'], sources: ['B1'], verification: T,
    quote: "le ver du sable, boukho d'El Jadida, arénicole, crabe mou et dur" },
  { id: 'nereide', kind: 'live', icon: 'worm_red', name: { fr: 'Néréide de roche', ar: null }, darija: [],
    desc: { fr: 'Ver de roche, monté sur petit hameçon (n° 11 à 12).', ar: 'دودة صخرية تُركَّب على صنارة صغيرة (رقم 11 إلى 12).' },
    species: ['sar', 'dorade-royale', 'congre'], sources: ['B1'], verification: T,
    quote: 'un hameçon numéro 11 a 12 pour « boukhou, néréide de roche, crevette»' },
  { id: 'vers', kind: 'live', icon: 'worm', name: { fr: 'Vers marins (divers)', ar: 'الديدان' },
    darija: [n('الدودة', 'B10', 'أنواع أخرى من الطعم كـ”الدودة، و”القمرون”')],
    desc: { fr: 'Plusieurs vers aux noms locaux, utilisés du bord ; espèces non identifiées.', ar: 'ديدان متعددة بأسماء محلية تُستعمل من الساحل؛ أنواعها غير محددة.' },
    species: ['sar'], sources: ['B5', 'B10'], verification: T,
    quote: 'وكذلك يتغذى على الديدان بجميع بأنواعها (بوخو-دودة الحرشة - سباكيتي-امريانا.. )' },
  { id: 'violet', kind: 'natural', icon: 'cockle', name: { fr: 'Violet (figue de mer)', ar: null }, darija: [],
    desc: { fr: 'Cité comme appât pour la pêche au flotteur.', ar: 'مذكور كطعم للصيد بالفلينة.' },
    species: ['maquereau', 'chinchard', 'mulet', 'sar', 'bogue'], sources: ['B1'], verification: T,
    quote: 'Vers, crevettes «de préférence vivantes», chairs de sardine, violets «ou figues de mer»' },
  { id: 'pain', kind: 'natural', icon: 'bread', name: { fr: 'Pain / pâte de pain', ar: 'الخبز' },
    darija: [n('الخبز', 'B10', 'فسمك البوري مثلا يتم إغراؤه بالخبز')],
    desc: { fr: 'Appât du mulet, en surface ou en pâte.', ar: 'طعم البوري، على السطح أو عجيناً.' },
    species: ['mulet'], sources: ['B1', 'B6', 'B10'], verification: T,
    quote: 'Mulets, saupes. Appâts conseillés Pains «mulets» - algues vertes «saupes»' },
  { id: 'algues', kind: 'natural', icon: 'algae', name: { fr: 'Algues vertes', ar: 'الأعشاب البحرية الخضراء' }, darija: [],
    desc: { fr: 'Appât de la saupe, cueilli sur les rochers à marée basse.', ar: 'طعم الصالمة، يُجمع من الصخور عند الجزر.' },
    species: ['saupe'], sources: ['B1', 'B13'], verification: T,
    quote: 'الطعم المفضل لها فهو الاعشاب البحرية الخضراء ، نجدها خصوصا في الصخورالتي يغمرها البحر اتناء المد' },
  { id: 'vif', kind: 'live', icon: 'anchovy', name: { fr: 'Poisson vif', ar: 'الطعم الحي' }, darija: [],
    desc: { fr: 'Petit poisson vivant pour la traîne au large ou la pêche au vif du bord.', ar: 'سمكة صغيرة حية للجر في عرض البحر أو للصيد بالطعم الحي من الساحل.' },
    species: [], sources: ['B3', 'B19'], verification: T,
    quote: 'Traine avec des leurres artificiels (rapalas, jigs) ou des appats vivants (sardine, maquereau, bonite)' },
  { id: 'leurre-souple', kind: 'artificial', icon: 'softlure', name: { fr: 'Leurres souples (shads)', ar: 'طعوم اصطناعية لينة' }, darija: [],
    desc: { fr: 'Leurres en silicone pour le bar et les prédateurs, souvent montés sans plomb.', ar: 'طعوم من السيليكون للدرعي والأسماك المفترسة، غالباً بدون ثقل.' },
    species: ['loup', 'barracuda', 'tassergal', 'bonite', 'liche'], sources: ['B16', 'B2', 'B17'], verification: T,
    quote: 'لاستهداف سمك الدّرعي بالطّعوم الإصطناعية الليّنة (كانخصّ بالذِّكر الطّعوم الليّنة من نوع "les shads")' },
  { id: 'poisson-nageur', kind: 'artificial', icon: 'minnow', name: { fr: 'Poissons nageurs, poppers, stickbaits', ar: null }, darija: [],
    desc: { fr: 'Leurres durs lancés du bord ou traînés derrière un bateau.', ar: 'طعوم صلبة تُرمى من الساحل أو تُجر خلف القارب.' },
    species: ['loup', 'barracuda', 'tassergal', 'bonite', 'liche'], sources: ['B2', 'B3'], verification: T,
    quote: 'répondre aux poissons nageurs, leurres souples, casting jigs, poppers et stickbaits ... le loup, le barracuda, le tassergal, la bonite et la liche' },
  { id: 'jig', kind: 'artificial', icon: 'jig', name: { fr: 'Jigs métalliques', ar: 'طعوم معدنية' }, darija: [],
    desc: { fr: 'Leurres en métal lancés des rochers ou animés à la verticale du bateau.', ar: 'طعوم معدنية تُرمى من الصخور أو تُحرَّك عمودياً من القارب.' },
    species: ['bonite', 'tassergal', 'barracuda', 'seriole', 'dente', 'merou', 'pagre'], sources: ['B2', 'B18'], verification: T,
    quote: 'des jigs métalliques lancés depuis les rochers ... peut cibler la bonite, le tassergal, le barracuda, la sériole' },
  { id: 'egi', kind: 'artificial', icon: 'egi', name: { fr: 'Turlutte (egi)', ar: null }, darija: [],
    desc: { fr: 'Leurre pour calamar et seiche (eging).', ar: 'طعم اصطناعي لصيد الكلمار والسيبيا.' },
    species: ['calamar', 'seiche'], sources: ['B2', 'B20'], verification: T,
    quote: 'Elle utilise une turlutte appelée egi ... consacrée aux céphalopodes' },
];

export const baitSource = (id: string) => BAIT_SOURCES.find((s) => s.id === id) ?? null;
export const baitsForSpecies = (speciesId: string) => BAITS.filter((b) => b.species.includes(speciesId));

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

/** Recherche par nom français, arabe ou darija (sans accents ni voyelles arabes). */
export function searchBaits(q: string, list: Bait[] = BAITS): Bait[] {
  const f = fold(q);
  if (!f) return list;
  return list.filter((b) => [b.name.fr, b.name.ar ?? '', ...b.darija.map((d) => d.name)].some((x) => fold(x).includes(f)));
}
