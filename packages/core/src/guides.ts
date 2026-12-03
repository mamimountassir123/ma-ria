/**
 * Guides de technique (spinning, surfcasting) : montages, conseils et sécurité.
 * Règle : chaque élément cite au moins une source lue (consultée le 2026-11-23). Ces sources sont
 * françaises : les repères (diamètres, poids, tailles de canne) sont des généralités à confirmer pour
 * les côtes marocaines par un pêcheur de terrain → `verification: 'to_verify'` (affiché « à valider »).
 * Aucune règle juridique ici (tailles, périodes, zones interdites) : voir la réglementation vérifiée.
 */

export type GuideId = 'spinning' | 'surfcasting' | 'boat';

export interface GuideText { fr: string; ar: string }
export interface GuideSource { id: string; title: string; url: string; accessed: string }
export interface GuideItem { text: GuideText; sources: string[] }
export type RigDiagramId = 'pulley' | 'high_snood' | 'float' | 'egi' | 'rotten_bottom' | 'trolling' | 'vertical_jig' | 'slow_jig' | 'boat_cast' | 'braid_leader' | 'jighead' | 'texas' | 'hardbait' | 'metal_jig' | 'sliding' | 'paternoster' | 'clipots' | 'self_hooking' | 'shock_leader';

export interface GuideRig {
  name: GuideText;
  /** Schematic drawing drawn by the app (labels = this rig's parts only, no added measurements). */
  diagram: RigDiagramId;
  what: GuideText;
  when: GuideText | null;
  parts: GuideText | null;
  sources: string[];
}
export interface TechniqueGuide {
  id: GuideId;
  title: GuideText;
  intro: GuideItem;
  rigs: GuideRig[];
  tips: GuideItem[];
  safety: GuideItem[];
  verification: 'to_verify' | 'verified';
}

const ACCESSED = '2026-11-23';
const src = (id: string, title: string, url: string): GuideSource => ({ id, title, url, accessed: ACCESSED });

export const GUIDE_SOURCES: GuideSource[] = [
  src('S1', 'Pêche aux leurres en mer : les conseils essentiels pour bien débuter — peche.com', 'https://www.peche.com/article/52087/peche-aux-leurres-en-mer-les-conseils-essentiels-pour-bien-debuter'),
  src('S2', 'Comment choisir son matériel mer pour débuter en surfcasting — Decathlon', 'https://www.decathlon.fr/c/htc/comment-choisir-son-materiel-mer-pour-debuter-en-surfcasting_da288908-dba7-4d1f-9229-c5391f14f450'),
  src('S3', 'Quel montage pour le surfcasting ? — Leurre de la pêche', 'https://www.leurredelapeche.fr/articles/128-quel-montage-pour-le-surfcasting.html'),
  src('S4', 'Surfcasting : choisir le nylon et les nœuds de raccord — peche.com', 'https://www.peche.com/article/35533/surfcasting-comment-choisir-le-nylon-pour-son-moulinet-et-les-noeuds-de-raccord'),
  src('S5', 'Rockfishing, une technique de pêche en mer facile et rapide — Decathlon Conseil Sport', 'https://conseilsport.decathlon.fr/rockfishing-une-technique-de-peche-en-mer-facile-et-rapide'),
  src('S6', 'Leurres souples : tous les montages — Decathlon Conseil Sport', 'https://conseilsport.decathlon.fr/leurres-souples-tous-les-montages'),
  src('S7', 'Quel montage réaliser pour pêcher au casting jig ? — Decathlon Conseil Sport', 'https://conseilsport.decathlon.fr/quel-montage-realiser-pour-pecher-au-casting-jig'),
  src('S8', 'Nœud tresse fluoro — Rodmaps', 'https://rodmaps.com/en/noeud-tresse-fluoro'),
  src('S9', 'Pêche en bord de mer : les consignes de sécurité — Decathlon Conseil Sport', 'https://conseilsport.decathlon.fr/peche-en-bord-de-mer-les-consignes-de-securite'),
  src('S10', 'Quelles sont les techniques pour le surfcasting ? — Leurre de la pêche', 'https://www.leurredelapeche.fr/articles/123-quelles-sont-les-techniques-pour-le-surfcasting.html'),
  src('S11', 'Quelle marée pour le surfcasting ? — Leurre de la pêche', 'https://www.leurredelapeche.fr/articles/125-quelle-maree-pour-le-surfcasting.html'),
  src('S12', 'Comment choisir son lest et plomb de pêche en surfcasting — Decathlon', 'https://www.decathlon.fr/c/htc/comment-choisir-son-lest-et-plomb-de-peche-en-surfcasting_c4331fb9-af7b-43ae-b6bd-39f1fe20b2e1'),
  { id: 'S14', title: 'Assist hook : un montage souple des hameçons pour les jigs — peche.com', url: 'https://www.peche.com/article/32330/assist-hook-un-montage-souple-des-hamecons-pour-les-jigs', accessed: '2026-11-26' },
  { id: 'S15', title: 'Pêche en spinning : techniques et conseils — Garmin', url: 'https://www.garmin.com/fr-FR/blog/peche-en-spinning/', accessed: '2026-11-26' },
  { id: 'S16', title: 'Comment choisir son matériel de pêche au casting jig en bateau ? — Decathlon', url: 'https://www.decathlon.fr/c/htc/comment-choisir-son-materiel-de-peche-au-casting-jig-en-bateau_9ef8ff43-18da-4bc5-bd48-6c02c4289c2d', accessed: '2026-11-26' },
  { id: 'S17', title: 'Tout savoir sur les différentes formes de jigs pour la pêche en mer — peche.com', url: 'https://www.peche.com/article/48061/tout-comprendre-sur-les-differentes-formes-de-jigs-pour-la-peche-en-mer', accessed: '2026-11-26' },
  { id: 'S18', title: 'Quel armement pour équiper ses castings jigs pour pêcher en mer ? — peche.com', url: 'https://www.peche.com/article/43884/quel-armement-pour-equiper-ses-castings-jigs-pour-pecher-en-mer', accessed: '2026-11-26' },
  { id: 'S19', title: 'Comment naviguer en toute sécurité ? — Decathlon Conseil Sport', url: 'https://conseilsport.decathlon.fr/comment-naviguer-cet-ete-en-toute-securite', accessed: '2026-11-26' },
  src('S13', 'Comment choisir son hameçon surfcasting en fonction de son appât — Decathlon', 'https://www.decathlon.fr/c/htc/comment-choisir-son-hamecon-surfcasting-en-fonction-de-son-appat_7e706605-f71f-4ce7-a96d-d1d413d5cd6f'),
];

const T = (fr: string, ar: string): GuideText => ({ fr, ar });
const I = (fr: string, ar: string, sources: string[]): GuideItem => ({ text: T(fr, ar), sources });

/** Consignes communes aux deux techniques (S9). */
const COMMON_SAFETY: GuideItem[] = [
  I('Ne jamais pêcher pieds nus : roches et coquillages coupent.', 'لا تصطد أبدًا حافي القدمين: الصخور والأصداف تجرح.', ['S9']),
  I('Pêcher à deux, surtout de nuit, et prévenir un proche de son programme et de son heure de retour.', 'اصطد مع مرافق، خصوصًا في الليل، وأخبر أحد أقاربك ببرنامجك وموعد عودتك.', ['S9']),
  I('En cas d\'orage, s\'éloigner de la canne et de tout objet métallique.', 'عند العاصفة الرعدية، ابتعد عن القصبة وعن كل شيء معدني.', ['S9']),
  I('Waders : bien les serrer à la poitrine, car ils peuvent se remplir d\'eau en cas de chute.', 'أحذية الخوض الطويلة (الويدرز): شدّها جيدًا عند الصدر، لأنها قد تمتلئ بالماء إذا سقطت.', ['S9']),
];

export const GUIDES: TechniqueGuide[] = [
  {
    id: 'spinning',
    title: T('Spinning (pêche aux leurres)', 'السبينينغ (الصيد بالطُّعم الاصطناعي)'),
    intro: I(
      'Pêche du bord (digues, roches, plages, estuaires) : on lance un leurre (souple, poisson nageur, jig, cuiller, leurre de surface) et on le ramène pour déclencher l\'attaque des carnassiers.',
      'صيد من الشاطئ (الحواجز، الصخور، الشواطئ، المصبات): ترمي طُعمًا اصطناعيًا (لين، سمكة سابحة، جيغ، ملعقة، طُعم سطحي) ثم تسحبه لتُغري الأسماك المفترسة بالهجوم.',
      ['S1', 'S5'],
    ),
    rigs: [
      {
        name: T('Tresse + bas de ligne fluorocarbone', 'خيط مضفور + طرف خيط من الفلوروكربون'),
        diagram: 'braid_leader',
        what: T('Le corps de ligne en tresse donne du ressenti. On le termine par un bas de ligne en fluorocarbone.', 'الخيط المضفور يعطي إحساسًا أفضل بما يحدث، وينتهي بطرف خيط من الفلوروكربون.'),
        when: T('C\'est la base de toute pêche aux leurres en mer. Choisir le diamètre du fluoro selon la clarté de l\'eau et l\'espèce visée.', 'هو الأساس في كل صيد بالطُّعم الاصطناعي في البحر؛ يُختار قطر الفلورو حسب صفاء الماء والنوع المستهدف.'),
        parts: T(
          'Tresse 12–20/100, fluoro 25–50/100 (S1). En rockfishing léger : tresse 8–14/100 ou nylon anti-abrasion 18–25/100 (S5). Nœud de raccord : le FG, très solide, à travailler d\'abord à la maison ; le Peixeit est plus simple mais passe moins bien dans les anneaux (S8).',
          'مضفور 0.12–0.20 مم، فلورو 0.25–0.50 مم (S1). في الصيد الخفيف من الصخور: مضفور 0.08–0.14 مم أو نايلون مقاوم للاحتكاك 0.18–0.25 مم (S5). عقدة الوصل: عقدة FG متينة جدًا، تُتدرّب عليها في البيت أولًا؛ وعقدة Peixeit أسهل لكنها تمر أقل في الحلقات (S8).',
        ),
        sources: ['S1', 'S5', 'S8'],
      },
      {
        name: T('Tête plombée + leurre souple', 'رأس رصاصي + طُعم لين'),
        diagram: 'jighead',
        what: T('Une tête plombée enfilée dans la tête du leurre (shad, grub, finesse). C\'est le montage le plus simple.', 'رأس رصاصي يُدخل في رأس الطُّعم اللين (شاد، غراب، فينيس). هو أبسط تركيب.'),
        when: T('En zone peu encombrée, près du fond, en animation « dents de scie ». Efficace en eau froide. Adapter le poids de la tête au courant et aux vagues.', 'في الأماكن غير المليئة بالعوائق، قرب القاع، بحركة متقطعة صعودًا ونزولًا. فعّال في الماء البارد. غيّر وزن الرأس حسب التيار والأمواج.'),
        parts: T('Rockfishing : leurres de 2–5 cm (jusqu\'à 7 cm), têtes jusqu\'à 5 g, voire 7 g sur les digues selon le courant.', 'في الصيد من الصخور: طُعم من 2 إلى 5 سم (حتى 7 سم)، ورؤوس حتى 5 غ، أو 7 غ فوق الحواجز حسب التيار.'),
        sources: ['S1', 'S5', 'S6'],
      },
      {
        name: T('Montage texan (et variante Carolina)', 'تركيب تكساس (وصيغة كارولينا)'),
        diagram: 'texas',
        what: T('La pointe de l\'hameçon est cachée dans le leurre. Le plomb balle est facultatif, libre ou bloqué par un stop-float. En Carolina, le plomb est placé devant un émerillon.', 'رأس الصنارة مخفي داخل الطُّعم؛ الرصاصة الرصاصية اختيارية، حرة أو مثبتة بموقِف. في كارولينا توضع الرصاصة قبل دوّارة.'),
        when: T('Dans les zones encombrées (roches, herbiers), pour limiter les accrochages. La Carolina donne une nage plus libre pour les poissons méfiants.', 'في الأماكن المليئة بالعوائق (صخور، أعشاب) لتقليل العلوق. كارولينا تعطي سباحة أحرّ للأسماك الحذرة.'),
        parts: T('Hameçon texan d\'environ 1/3 de la longueur du leurre. Carolina : plomb balle + perle ou stop-float + émerillon, plomb à 40–70 cm devant le leurre.', 'صنارة تكساس بطول ثلث الطُّعم تقريبًا. كارولينا: رصاصة + خرزة أو موقِف + دوّارة، والرصاصة على بعد 40–70 سم أمام الطُّعم.'),
        sources: ['S6'],
      },
      {
        name: T('Poisson nageur, jerkbait et leurres de surface', 'السمكة السابحة، الجيركبيت والطُّعم السطحي'),
        diagram: 'hardbait',
        what: T('Leurres durs animés par des coups de scion (jerk), ou leurres de surface (popper, stickbait) animés en zigzag (« walking the dog »).', 'طُعم صلب يُحرّك بنترات من طرف القصبة، أو طُعم سطحي (بوبر، ستيك بيت) يُحرّك بشكل متعرج.'),
        when: T('Jerkbait : roches, ports et estuaires. Surface : mer calme, à l\'aube ou au crépuscule.', 'الجيركبيت: الصخور والموانئ والمصبات. السطحي: بحر هادئ، عند الفجر أو الغروب.'),
        parts: T('Canne de 2,20–2,40 m (2,40–3 m pour lancer plus loin), puissance 10–40 g ou 20–80 g, action rapide. Moulinet 2500–4000 avec un frein d\'au moins 5 kg.', 'قصبة من 2.20 إلى 2.40 م (2.40–3 م للرمي أبعد)، قوة 10–40 غ أو 20–80 غ، حركة سريعة؛ بكرة 2500–4000 بفرامل لا تقل عن 5 كغ.'),
        sources: ['S1'],
      },
      {
        name: T('Casting jig / cuiller', 'الجيغ المعدني / الملعقة'),
        diagram: 'metal_jig',
        what: T('Leurre métallique : on le lance, on le laisse couler, puis on le ramène vite.', 'طُعم معدني: يُرمى، يُترك لينزل، ثم يُسحب بسرعة.'),
        when: T('Mer formée, fort courant ou chasses en surface.', 'بحر متحرك، تيار قوي، أو أسماك تطارد عند السطح.'),
        parts: T('Jigs de 7 à 30 g. Agrafe simple (légère, garde le jig équilibré) ou émerillon-agrafe (anti-vrillage, mais plus lourd).', 'جيغ من 7 إلى 30 غ. مشبك بسيط (خفيف ويحافظ على توازن الجيغ) أو دوّارة بمشبك (تمنع التفاف الخيط لكنها أثقل).'),
        sources: ['S1', 'S7'],
      },
    ],
    tips: [
      I('Meilleurs moments : l\'aube et le coucher du soleil, la marée montante et le début du descendant (plus de courant), avant et après un coup de vent.', 'أفضل الأوقات: الفجر والغروب، المد الصاعد وبداية الجزر (تيار أقوى)، وقبل الريح القوية وبعدها.', ['S1']),
      I('Une eau légèrement teintée et un petit clapot mettent le poisson en chasse. Des oiseaux qui plongent signalent du poisson actif.', 'ماء معكّر قليلًا وموج خفيف يحفّزان السمك على الصيد. والطيور التي تغطس تدل على سمك نشيط.', ['S1']),
      I('Pêcher vent dans le dos : on gagne en distance de lancer.', 'اصطد والريح من خلفك لترمي أبعد.', ['S1']),
      I('Connaître la profondeur du poste pour choisir le leurre. Bons postes : digues, plages et baïnes à la montée, embouchures, pointes rocheuses.', 'اعرف عمق المكان لتختار الطُّعم. أماكن جيدة: الحواجز، الشواطئ والحفر عند المد، المصبات، الرؤوس الصخرية.', ['S1']),
      I('En eau claire, éviter les leurres trop gros ou trop flashy. Pour débuter : 2 couleurs naturelles + 1 fluo, avec des têtes de plusieurs poids. Varier la vitesse et l\'animation.', 'في الماء الصافي، تجنب الطُّعم الكبير أو اللامع جدًا. للبداية: لونان طبيعيان + لون فاقع، ورؤوس بأوزان مختلفة. غيّر السرعة والحركة.', ['S1']),
      I('Sur les enrochements, inutile de lancer loin : visez les trous, avec un fil résistant à l\'abrasion. Sur les digues, longez la bordure de roches avec de courtes pauses.', 'فوق الصخور، لا داعي للرمي بعيدًا: استهدف الفجوات بخيط مقاوم للاحتكاك. وفوق الحواجز، امشِ على طول الصخور مع توقفات قصيرة.', ['S5']),
      I('Dans les ports où la pêche est autorisée, la nuit est souvent productive grâce à l\'éclairage.', 'في الموانئ التي يُسمح فيها بالصيد، يكون الليل غالبًا مثمرًا بفضل الإضاءة.', ['S5']),
    ],
    safety: [
      I('Ne pas pêcher sur des roches ou des digues où les vagues frappent violemment le bord : par forte houle, elles peuvent passer par-dessus. Restez vigilant face aux vagues, même par beau temps.', 'لا تصطد فوق صخور أو حواجز تضربها الأمواج بقوة: مع الهول القوي قد تعلوها الأمواج. ابقَ منتبهًا للموج حتى في الجو الجميل.', ['S9']),
      I('Vérifier la météo (vent, houle, orages) avant de partir : dans BHAR, regardez le feu de sécurité.', 'تحقق من الطقس (الريح، الهول، العواصف) قبل الخروج: في بحر، انظر إلى ضوء السلامة.', ['S1']),
      ...COMMON_SAFETY,
    ],
    verification: 'to_verify',
  },
  {
    id: 'surfcasting',
    title: T('Surfcasting (lancer lourd depuis la plage)', 'السيرفكاستينغ (الرمي البعيد من الشاطئ)'),
    intro: I(
      'Pêche au lancer lourd depuis la plage (ou une digue) : l\'appât est posé sur le fond, au-delà des vagues, avec une longue canne et un plomb.',
      'صيد بالرمي الثقيل من الشاطئ (أو من حاجز): يوضع الطُّعم على القاع خلف الأمواج، بقصبة طويلة ورصاص.',
      ['S2', 'S10'],
    ),
    rigs: [
      {
        name: T('Montage coulissant (1 hameçon)', 'التركيب المنزلق (صنارة واحدة)'),
        diagram: 'sliding',
        what: T('Un hameçon au bout d\'un long bas de ligne qui traîne sur le fond. Le plomb est sur une agrafe qui coulisse sur le corps de ligne.', 'صنارة في آخر طرف خيط طويل يمتد على القاع؛ والرصاص على مشبك ينزلق على الخيط.'),
        when: T('Mer calme et poissons méfiants (dorade royale, bar).', 'بحر هادئ وأسماك حذرة (الدنيس، القاروص).'),
        parts: T('Bas de ligne de 1 à 1,5 m, hameçon taille 2 à 2/0 selon l\'appât.', 'طرف خيط من 1 إلى 1.5 م، وصنارة مقاس 2 إلى 2/0 حسب الطُّعم.'),
        sources: ['S2', 'S3'],
      },
      {
        name: T('Paternoster (1 à 3 hameçons)', 'تركيب باترنوستر (من 1 إلى 3 صنانير)'),
        diagram: 'paternoster',
        what: T('Ligne avec 2 ou 3 hameçons au-dessus du plomb. Plus il y a d\'hameçons, plus le risque d\'emmêlement augmente.', 'خيط فيه صنارتان أو ثلاث فوق الرصاص. كلما زاد عدد الصنانير زاد خطر التشابك.'),
        when: T('Pour débuter, par mer un peu agitée, ou pour prospecter un nouveau poste. Permet de varier les appâts. L\'empile du haut est plus courte, celle du bas plus longue.', 'للمبتدئين، أو في بحر متحرك قليلًا، أو لاستكشاف مكان جديد؛ يسمح بتنويع الطُّعم. الفرع العلوي أقصر والسفلي أطول.'),
        parts: T('Émerillons de qualité et perles ; fluorocarbone ou nylon.', 'دوّارات جيدة وخرزات؛ فلوروكربون أو نايلون.'),
        sources: ['S2', 'S3'],
      },
      {
        name: T('Montage à clipots', 'تركيب بالمشابك (كليبو)'),
        diagram: 'clipots',
        what: T('Les hameçons sont tenus par des clips pendant le lancer : moins d\'emmêlements et une ligne plus courte à lancer.', 'الصنانير تُمسك بمشابك أثناء الرمي لتقليل التشابك وتقصير الخيط عند الرمي.'),
        when: T('Fonds très sableux ; bar et dorade.', 'قيعان رملية جدًا؛ القاروص والدنيس.'),
        parts: T('2 ou 3 clipots, brins de fluoro 30–35/100, plomb débrayable conseillé. Tresse déconseillée.', 'مشبكان أو ثلاثة، أفرع فلورو 0.30–0.35 مم، يُنصح برصاص بمخالب قابلة للتحرر؛ لا يُنصح بالمضفور.'),
        sources: ['S3'],
      },
      {
        name: T('Montage autoferrant', 'التركيب الذاتي الشبك'),
        diagram: 'self_hooking',
        what: T('Le poisson se ferre seul en prenant l\'appât. Les longueurs se règlent selon les conditions.', 'السمكة تعلق وحدها عندما تأخذ الطُّعم؛ وتُضبط الأطوال حسب الظروف.'),
        when: null,
        parts: T('Coulisseau avec une bille de chaque côté, plomb + émerillon, bas de ligne fluoro 30–35/100.', 'منزلق بخرزة من كل جهة، رصاص + دوّارة، طرف خيط فلورو 0.30–0.35 مم.'),
        sources: ['S3'],
      },
      {
        name: T('Arraché (tête de ligne)', 'خيط الصدمة (رأس الخيط)'),
        diagram: 'shock_leader',
        what: T('Un gros nylon noué au corps de ligne : il encaisse le choc du lancer d\'un plomb lourd. L\'arraché conique (15 m maximum) passe d\'un fin diamètre à 57/100, pour un nœud fin qui passe mieux dans les anneaux.', 'نايلون غليظ يُربط بالخيط الأساسي ليتحمل صدمة رمي رصاص ثقيل. النوع المخروطي (15 م كحد أقصى) يتدرّج من قطر رفيع إلى 0.57 مم لعقدة أنحف تمر بسهولة في الحلقات.'),
        when: T('Dès que l\'on pêche avec un corps de ligne fin.', 'كلما كان الخيط الأساسي رفيعًا.'),
        parts: T('Corps de ligne : 25/100 conseillé pour débuter ; descendre sous 20/100 seulement s\'il n\'y a ni roches ni algues.', 'الخيط الأساسي: يُنصح بـ 0.25 مم للبداية؛ لا تنزل تحت 0.20 مم إلا إذا لم تكن هناك صخور ولا طحالب.'),
        sources: ['S4'],
      },
    ],
    tips: [
      I('La marée montante est souvent la meilleure, surtout ses 2–3 dernières heures. Le descendant est moins bon et l\'étale peu favorable. Consultez l\'heure des marées dans BHAR.', 'المد الصاعد غالبًا هو الأفضل، خصوصًا ساعاته 2–3 الأخيرة. الجزر أقل جودة، ووقت الركود قليل الفائدة. راجع أوقات المد في بحر.', ['S11']),
      I('Les poissons se tiennent souvent juste derrière les vagues qui cassent au bord. Les baïnes et les passages où le courant se concentre peuvent tenir du poisson.', 'الأسماك غالبًا تكون خلف الأمواج التي تنكسر قرب الشاطئ مباشرة؛ والحفر والممرات التي يتركز فيها التيار قد تجمع الأسماك.', ['S10', 'S11']),
      I('Matériel selon la mer : canne de 4,20–5 m (4,20 m en Méditerranée, 4,50 m ou plus en Atlantique). Moulinet taille 5000 en mer calme, 7000–8000 en Atlantique. Nylon de 25/100 (mer calme) à 30–35/100 (vagues, courant).', 'المعدات حسب البحر: قصبة 4.20–5 م (4.20 م في المتوسط، 4.50 م أو أكثر في الأطلسي)؛ بكرة 5000 في البحر الهادئ، 7000–8000 في الأطلسي؛ نايلون 0.25 مم (هادئ) إلى 0.30–0.35 مم (أمواج وتيار).', ['S2']),
      I('Plomb : 100–175 g en général (60–100 g par mer calme, 150–200 g par mer forte), sans dépasser le maximum de la canne. À grappins pour tenir dans les vagues et le courant ; pyramide ou bombé pour la distance par mer calme ; plomb tube en zone accrocheuse.', 'الرصاص: 100–175 غ عمومًا (60–100 غ في البحر الهادئ، 150–200 غ في البحر القوي) دون تجاوز الحد الأقصى للقصبة. رصاص بمخالب ليثبت في الأمواج والتيار؛ هرمي أو مقبّب للمسافة في البحر الهادئ؛ أنبوبي في الأماكن التي يعلق فيها الخيط.', ['S2', 'S12']),
      I('Appâts : l\'arénicole est universelle ; les vers durs tiennent mieux au lancer ; le couteau pour la dorade royale ; la crevette pour les poissons plats sur le sable. Utilisez une aiguille à appâts.', 'الطُّعم: دودة الرمل تصلح لكل شيء؛ الديدان الصلبة تثبت أكثر عند الرمي؛ صدفة السكين (الموس) للدنيس؛ القمرون للأسماك المسطحة فوق الرمل. استعمل إبرة الطُّعم.', ['S2', 'S10']),
      I('Hameçon adapté à l\'appât : à longue hampe pour les vers ; rond, à hampe courte et fer fort pour le crabe ; « octopus » pour le calmar ; « circle » en zone encombrée.', 'صنارة تناسب الطُّعم: ساق طويلة للديدان؛ مستديرة بساق قصيرة وحديد قوي للسلطعون؛ نوع «أوكتوبوس» للكلمار؛ ونوع «سيركل» في الأماكن المليئة بالعوائق.', ['S13']),
      I('Par mer calme, notamment en Méditerranée, le surf léger (canne de 3,60–4,20 m) couvre les 50–60 premiers mètres du bord.', 'في البحر الهادئ، خصوصًا في المتوسط، السيرف الخفيف (قصبة 3.60–4.20 م) يغطي أول 50–60 مترًا من الشاطئ.', ['S10']),
    ],
    safety: [
      I('Doigtier de lancer quasi indispensable, surtout avec la tresse : la force du lancer peut blesser le doigt.', 'واقي الإصبع ضروري تقريبًا، خصوصًا مع المضفور: قوة الرمي قد تجرح الإصبع.', ['S10']),
      I('Utilisez un arraché pour que la ligne supporte le choc d\'un plomb lourd au lancer.', 'استعمل خيط الصدمة حتى يتحمل الخيط صدمة رمي الرصاص الثقيل.', ['S4']),
      I('La houle peut monter très haut et inonder une plage en quelques secondes. Les fosses font passer la profondeur d\'1 à 2 m d\'un coup. Une baïne (tache sombre sur l\'eau) peut vous entraîner à des centaines de mètres : ne vous y engagez pas.', 'الهول قد يرتفع كثيرًا ويغمر الشاطئ في ثوانٍ؛ والحفر تجعل العمق يتغير من 1 إلى 2 م فجأة؛ والتيار الساحب (بقعة داكنة فوق الماء) قد يجرّك مئات الأمتار: لا تدخله.', ['S9']),
      I('De nuit, un plomb phosphorescent aide à voir sa ligne.', 'في الليل، الرصاص الفوسفوري يساعد على رؤية الخيط.', ['S12']),
      ...COMMON_SAFETY,
    ],
    verification: 'to_verify',
  },
  {
    id: 'boat',
    title: T('Pêche en bateau : spinning et jigging', 'الصيد بالقارب: السبينينغ والجيغينغ'),
    intro: I(
      'Depuis un bateau, on pêche aux leurres de deux façons : en spinning, on lance le leurre et on le ramène dans la zone de chasse des carnassiers ; en jigging, on fait travailler un leurre métallique (jig) à la verticale, sous le bateau, souvent près du fond.',
      'من القارب يُصطاد بالطُّعم الاصطناعي بطريقتين: في السبينينغ يُرمى الطُّعم ويُسحب في منطقة صيد الأسماك المفترسة؛ وفي الجيغينغ يُحرَّك طُعم معدني (جيغ) عموديًا تحت القارب، غالبًا قرب القاع.',
      ['S15', 'S17'],
    ),
    rigs: [
      {
        name: T('Jig vertical + assist hook', 'جيغ عمودي + صنارة مساعدة (أسيست هوك)'),
        diagram: 'vertical_jig',
        what: T('Jig de forme effilée pour descendre vite, animé à la verticale par la « technique de l\'ascenseur » ou en dandine très près du fond. L\'hameçon (assist hook) est relié au jig par une liaison souple fixée sur un anneau brisé.', 'جيغ رفيع الشكل لينزل بسرعة، يُحرَّك عموديًا بـ«تقنية المصعد» أو بهزّ خفيف قرب القاع جدًا. الصنارة المساعدة مربوطة بالجيغ بوصلة لينة مثبتة في حلقة مفتوحة.'),
        when: T('Poissons de fond et pélagiques. Les assist hooks placés en tête réduisent beaucoup les accrochages au fond : adapté aux épaves et plateaux rocheux.', 'أسماك القاع والأسماك السطحية. الصنانير المساعدة في رأس الجيغ تقلل كثيرًا العلوق في القاع: مناسبة للحطام والهضاب الصخرية.'),
        parts: T('Assist hook simple ou double selon la taille du leurre, fixé à l\'anneau brisé par un nœud « boucle dans boucle ». Liaison en tresse ou garcette (environ 20 cm dans l\'exemple de la source) : sa souplesse limite les décrochés.', 'صنارة مساعدة مفردة أو مزدوجة حسب حجم الطُّعم، تُثبت في الحلقة المفتوحة بعقدة «حلقة في حلقة». وصلة من الخيط المضفور أو الحبل الرفيع (حوالي 20 سم في مثال المصدر): ليونتها تقلل إفلات السمك.'),
        sources: ['S14', 'S17', 'S18'],
      },
      {
        name: T('Slow jig', 'السلو جيغ (الجيغ البطيء)'),
        diagram: 'slow_jig',
        what: T('Jig asymétrique, souvent plus large en bas : il plane et « papillonne » en descendant lentement. On le fait remonter dans la couche d\'eau, puis on contrôle toujours sa descente.', 'جيغ غير متماثل، غالبًا أعرض من الأسفل: ينزل ببطء وهو ينساب ويرفرف. يُرفع داخل طبقة الماء، ثم يُراقب نزوله دائمًا.'),
        when: T('Poissons de fond, quand une animation lente et souple est nécessaire.', 'أسماك القاع، عندما يلزم تحريك بطيء ولين.'),
        parts: null,
        sources: ['S17'],
      },
      {
        name: T('Casting jig depuis le bateau', 'الجيغ المعدني للرمي من القارب'),
        diagram: 'boat_cast',
        what: T('Jig profilé qu\'on lance, laisse descendre jusqu\'à la profondeur voulue, puis ramène plus ou moins lentement avec des coups de scion.', 'جيغ انسيابي يُرمى، يُترك ينزل إلى العمق المطلوب، ثم يُسحب ببطء أو بسرعة مع نترات من طرف القصبة.'),
        when: T('Jig de 60 g ou plus : eaux profondes, mer agitée ou lancer loin. 20 à 40 g : polyvalent. 10 g ou moins : pêche fine sous la surface ou eau calme. Couleur naturelle en eau claire, fluo en eau trouble, phosphorescente quand il fait sombre.', 'جيغ 60 غ فأكثر: مياه عميقة، بحر مضطرب أو رمي بعيد. من 20 إلى 40 غ: متعدد الاستعمال. 10 غ فأقل: صيد خفيف تحت السطح أو ماء هادئ. لون طبيعي في الماء الصافي، فاقع في الماء العكر، فوسفوري عند الظلام.'),
        parts: T('Canne 2,40–2,60 m, puissance 10–30 g ; moulinet taille 3000–4000 ; tresse 12–16/100. Armement : un hameçon triple en queue (le plus courant), un simple, ou un assist hook simple ou double en tête ou en queue selon les conditions.', 'قصبة 2.40–2.60 م بقوة 10–30 غ؛ بكرة مقاس 3000–4000؛ خيط مضفور 0.12–0.16 مم. التسليح: صنارة ثلاثية في الذيل (الأكثر شيوعًا)، أو صنارة مفردة، أو صنارة مساعدة مفردة أو مزدوجة في الرأس أو الذيل حسب الظروف.'),
        sources: ['S16', 'S17', 'S18'],
      },
      {
        name: T('Spinning depuis le bateau', 'السبينينغ من القارب'),
        diagram: 'hardbait',
        what: T('Lancer et ramener le leurre dans la zone de chasse. Le bateau permet de couvrir de grandes zones et de viser de plus gros carnassiers.', 'رمي الطُّعم وسحبه في منطقة الصيد. القارب يسمح بتغطية مساحات واسعة واستهداف أسماك مفترسة أكبر.'),
        when: T('Les oiseaux qui plongent et les chasses en surface signalent souvent du poisson actif ; un sondeur aide à repérer les bancs.', 'الطيور التي تغطس والأسماك التي تطارد عند السطح تدل غالبًا على سمك نشيط؛ وجهاز السونار يساعد على رصد الأسراب.'),
        parts: T('Canne de 2,00 à 2,70 m, choisie selon le poids du leurre : Light 3–5 g, Medium Light 5–15 g, Medium 15–30 g (bar, tassergal), Medium Heavy 30–50 g, Heavy 50–100 g (gros carnassiers).', 'قصبة من 2.00 إلى 2.70 م تُختار حسب وزن الطُّعم: خفيفة 3–5 غ، متوسطة خفيفة 5–15 غ، متوسطة 15–30 غ (القاروص، الكحلة)، متوسطة ثقيلة 30–50 غ، ثقيلة 50–100 غ (المفترسات الكبيرة).'),
        sources: ['S15'],
      },
    ],
    tips: [
      I('En jigging, contrôlez toujours la descente du jig : c\'est là que beaucoup de touches se produisent.', 'في الجيغينغ، راقب دائمًا نزول الجيغ: كثير من الإمساكات تحدث خلاله.', ['S17']),
      I('Les assist hooks abîment moins le poisson que les triples : plus facile à relâcher.', 'الصنانير المساعدة تؤذي السمك أقل من الصنانير الثلاثية: إطلاقه أسهل.', ['S14', 'S17']),
      I('La liaison en tresse d\'un assist hook peut être coupée par un poisson à dents (pélamide, tassergal) : vérifiez-la souvent.', 'وصلة الخيط المضفور في الصنارة المساعدة قد يقطعها سمك بأسنان (البونيت، الكحلة): افحصها كثيرًا.', ['S18']),
    ],
    safety: [
      I('Portez un gilet de sauvetage pendant toute la sortie : un gilet de 100 N ou plus vous maintient dans l\'eau, que vous sachiez nager ou non.', 'ارتدِ سترة النجاة طوال الخرجة: سترة 100 نيوتن فأكثر تبقيك على سطح الماء سواء كنت تعرف السباحة أم لا.', ['S19']),
      I('Avant de partir, regardez les prévisions marines, les marées, les courants et l\'évolution du vent : dans l\'application, le feu de sécurité « Pêche en bateau ».', 'قبل الخروج، اطّلع على التوقعات البحرية والمد والجزر والتيارات وتطور الريح: في التطبيق، ضوء السلامة «الصيد بالقارب».', ['S19']),
      I('Prévenez un proche de votre sortie, de votre zone de pêche et de votre heure de retour.', 'أخبر أحد أقاربك بخرجتك ومكان صيدك وموعد عودتك.', ['S19']),
      I('Emportez un téléphone dans une pochette étanche ou une VHF portable étanche, et de l\'eau douce.', 'خذ معك هاتفًا في كيس مقاوم للماء أو جهاز VHF محمولًا مقاومًا للماء، وماءً للشرب.', ['S19']),
      I('Tout l\'équipage doit savoir où est le matériel de sécurité et comment il fonctionne. Une chute prolongée dans une eau à 19 °C peut déjà entraîner une hypothermie.', 'يجب أن يعرف كل الطاقم مكان معدات السلامة وطريقة عملها. السقوط الطويل في ماء حرارته 19 درجة قد يسبب انخفاض حرارة الجسم.', ['S19']),
    ],
    verification: 'to_verify',
  },
];

export const guideById = (id: string) => GUIDES.find((g) => g.id === id) ?? null;
export const guideSource = (id: string) => GUIDE_SOURCES.find((s) => s.id === id) ?? null;

/**
 * Which rig guides to show for a fish or a Mesayed spot. Only DIRECT technique matches:
 * - fish (species.techniques): 'surfcasting' → surfcasting guide; 'rock_fishing' / 'shore' →
 *   spinning guide (lure fishing from the shore, as its intro says: digues, roches, plages) —
 *   shown as "rigs for this technique", never as a claim that this fish takes a given lure.
 * - spot (declared techniques): 'surfcasting' → surfcasting, 'spinning' → spinning.
 */
export function guidesForSpeciesTechniques(techniques: readonly string[]): TechniqueGuide[] {
  const ids = new Set<GuideId>();
  if (techniques.includes('surfcasting')) ids.add('surfcasting');
  if (techniques.includes('rock_fishing') || techniques.includes('shore')) ids.add('spinning');
  if (techniques.includes('boat')) ids.add('boat');
  return GUIDES.filter((g) => ids.has(g.id));
}

export function guidesForSpotTechniques(techniques: readonly string[]): TechniqueGuide[] {
  return GUIDES.filter((g) => techniques.includes(g.id));
}
