import type { ApneaSource, DisciplineProfile, GuidePoint, LText, SafetyRule } from './apnea_guide_types.ts';

/**
 * Sources lues le 04/12/2026. AIDA : le site officiel refuse la lecture automatique (403) ; le
 * règlement a été lu dans le PDF v17.4 (janvier 2023) hébergé par un tiers → à revérifier sur
 * aidainternational.org (des changements de règles sont signalés en 2025).
 */
export const APNEA_SOURCES: ApneaSource[] = [
  { id: 'AIDA', title: 'AIDA — Competition Rules and Regulations, version 17.4', publisher: 'AIDA International', url: 'https://cdn.shopify.com/s/files/1/0079/0157/7306/files/AIDA_Comp_Rules_2023_V17_4.pdf', published: '2023-01', accessed: '2026-12-04', kind: 'federation', scope: 'international', note: 'PDF hébergé par un tiers ; version possiblement remplacée (2025) — à revérifier sur aidainternational.org.' },
  { id: 'DAN1', title: 'Freediving Safety Awareness', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/freediving-safety-awareness/', published: '2023-03-29', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN2', title: 'Hypoxia in Breath-Hold Diving', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/hypoxia-in-breath-hold-diving/', published: '2016-05-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN3', title: 'Freediving Safety', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/freediving-safety/', published: '2019-05-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN4', title: 'Freediving Risk Assessments', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/freediving-risk-assessments/', published: '2023-11-20', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN5', title: 'Shallow-Water Blackout', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/shallow-water-blackout/', published: '2023-08-28', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN6', title: 'A Rude Awakening', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/a-rude-awakening/', published: '2017-02-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN7', title: 'The New Pointy End of Diving', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/the-new-pointy-end-of-diving/', published: '2017-11-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN8', title: 'Facial Baroparesis', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/facial-baroparesis/', published: '2016-08-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN9', title: 'Ears & Diving — Key Information', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/health-medicine/health-resource/dive-medical-reference-books/ears-diving/ears-equalization/', published: null, accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN10', title: 'Understanding "Squeeze": New Study Surveys Breath-Hold Divers', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/safety-prevention/diver-safety/divers-blog/understanding-squeeze-new-study-surveys-breath-hold-divers/', published: '2025-07-15', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN11', title: 'Freediving', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/freediving/', published: '2012-05-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN12', title: 'Public Safety Announcement: Spearfishing Safety', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/public-safety-announcement-spearfishing-safety/', published: '2019-02-01', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN13', title: 'Spearfishing Safety', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/spearfishing-safety/', published: '2024-06-03', accessed: '2026-12-04', kind: 'medical', scope: 'international' },
  { id: 'DAN14', title: 'The World of Competitive Freediving', publisher: 'Divers Alert Network (DAN)', url: 'https://dan.org/alert-diver/article/the-world-of-competitive-freediving/', published: null, accessed: '2026-12-04', kind: 'medical', scope: 'international' },
];

const doc = (fr: string, ar: string, dar: string, sources: string[], quote?: string): GuidePoint => ({ text: { fr, ar, dar }, basis: 'documented', sources, quote });
const gen = (fr: string, ar: string, dar: string): GuidePoint => ({ text: { fr, ar, dar }, basis: 'general', sources: [] });
const L = (fr: string, ar: string, dar: string): LText => ({ fr, ar, dar });

// Points communs, réutilisés par plusieurs disciplines
const LANYARD = doc(
  'Longe de sécurité (lanyard) reliée au câble : obligatoire en compétition pour toutes les disciplines de profondeur, à l\'échauffement comme pendant la plongée.',
  'حبل أمان (لانيارد) مربوط بالحبل العمودي: إلزامي في المنافسات لكل تخصصات العمق، أثناء الإحماء والغطس.',
  'حبل الأمان (لانيارد) مربوط مع الحبل: واجب فالمسابقات فكاع أنواع العمق، فالتسخين وفالغطسة.',
  ['AIDA'], 'For all depth disciplines each athlete is required to wear a safety lanyard during both warm-up and performance');
const WEIGHT_RELEASE = doc(
  'Lest seulement avec un système de largage rapide ; en profondeur, porté par-dessus la combinaison.',
  'الأثقال فقط مع نظام تحرير سريع؛ وفي العمق تُلبس فوق البدلة.',
  'الرصاص غير بسيستيم كيتحيد بالزربة؛ وفالعمق كيتلبس فوق الكومبيناسيون.',
  ['AIDA'], 'only if it has a quick opening-release safety system. For depth disciplines, all weights have to be worn outside of the wetsuit.');
const NEUTRAL_10 = doc(
  'Lestage conseillé par DAN : être neutre vers 10 m, pour remonter vers la surface en cas de syncope.',
  'توصية DAN: أن تكون متعادل الطفو قرب 10 م لتطفو نحو السطح عند فقدان الوعي.',
  'DAN كتنصح: تكون متوازن تقريباً ف 10 متر باش تطلع للفوق إلا طحتي (سينكوب).',
  ['DAN7'], 'divers weight themselves to be neutral at 10 meters (33 feet) so they will float to the surface should a blackout occur.');
export const SURFACE_PROTOCOL = doc(
  'Protocole de surface (compétition) : retirer masque ou pince-nez, faire le signe OK et dire « I\'m OK » en moins de 15 s ; il sert à tester l\'hypoxie.',
  'بروتوكول السطح (في المنافسة): نزع القناع أو ملقط الأنف، إشارة OK وقول « I\'m OK » في أقل من 15 ثانية؛ هدفه اختبار نقص الأكسجين.',
  'بروتوكول السطح (فالمسابقة): تحيد الماسك ولا البانس، دير إشارة OK وقول « I\'m OK » فأقل من 15 ثانية؛ باش يتشاف واش كاين نقص الأوكسجين.',
  ['AIDA'], 'The purpose of the Surface Protocol (SP) is to provide an objective test of the athlete\'s level of hypoxia.');
const BLACKOUT_ASCENT = doc(
  'La syncope survient surtout en fin de remontée ou juste après l\'arrivée en surface : la surveillance doit continuer au moins 30 secondes après la sortie.',
  'فقدان الوعي يحدث غالباً في آخر الصعود أو مباشرة بعد الوصول للسطح: يجب أن تستمر المراقبة 30 ثانية على الأقل.',
  'السينكوب كتوقع غالباً فآخر الطلوع ولا غير توصل للفوق: خاص المراقبة تبقى على الأقل 30 ثانية من بعد.',
  ['DAN2'], 'loss of consciousness is most likely to occur during the final stage of ascent … This attention should continue for no less than 30 seconds.');
const EARS = doc(
  'Oreilles : la douleur n\'est pas acceptable ; si l\'équilibrage ne passe pas, on arrête la plongée.',
  'الأذنان: الألم غير مقبول؛ إذا لم تنجح الموازنة، أوقف الغطسة.',
  'الودنين: الوجع ماشي مقبول؛ إلا ما قدرتيش تعادل الضغط، حبس الغطسة.',
  ['DAN9'], 'Pain is not acceptable. … If you are unable to equalize, abort the dive.');
const SQUEEZE = doc(
  'Barotraumatisme pulmonaire (« squeeze ») : toux, parfois avec du sang, oppression dans la poitrine, essoufflement. C\'est, avec la syncope, la conséquence la plus redoutée de l\'apnée.',
  'رضح الرئة الضغطي (« squeeze »): سعال (قد يكون بالدم)، ضيق في الصدر، ضيق تنفس. هو مع فقدان الوعي أخطر عواقب الغطس الحر.',
  'السكويز (ضرر فالرية بالضغط): كحة (ممكن بالدم)، تزيار فالصدر، ضيق النفس. هو والسينكوب أخطر حاجة فالأپنيا.',
  ['DAN10', 'DAN4'], 'coughing (with or without blood), chest tightness, shortness of breath … Shallow-water blackout and respiratory barotrauma are the most feared consequences of freediving.');
const COLD = doc(
  'Le froid fait monter la consommation d\'oxygène et peut rendre l\'équilibrage plus difficile.',
  'البرد يرفع استهلاك الأكسجين وقد يصعّب موازنة الضغط.',
  'البرد كيزيد فاستهلاك الأوكسجين وممكن يصعّب تعادل الضغط.',
  ['DAN11'], 'Even the slightest chill when freediving can cause your oxygen consumption to skyrocket. … Being cold may make your muscles tighten up and precipitate shivering, which can make equalizing harder.');
const BUDDY_POOL = doc(
  'Même en piscine : un binôme compétent qui ne fait que vous surveiller de près.',
  'حتى في المسبح: رفيق كفء مهمته الوحيدة مراقبتك عن قرب.',
  'حتى فالپيسين: صاحب كيعرف، خدمتو غير يراقبك من قريب.',
  ['DAN1'], 'always have a capable dive buddy dedicated to closely watching you');
const TRAINING = doc(
  'Formation par un moniteur d\'apnée certifié : c\'est la base de la sécurité.',
  'التكوين لدى مدرب غطس حر معتمد هو أساس السلامة.',
  'التكوين عند مدرب أپنيا معتمد هو الأساس ديال السلامة.',
  ['DAN1', 'DAN3'], 'Formal training from a certified freediving instructor');
const GEN_PHYS = gen(
  'Bonne santé, avis médical conseillé avant de commencer ; progression lente, sans chercher à battre ses limites.',
  'صحة جيدة، ويُنصح باستشارة طبية قبل البدء؛ تقدّم بطيء دون محاولة تجاوز حدودك.',
  'صحة مزيانة، ومزيان تشاور الطبيب قبل ما تبدا؛ زيد بشوية بلا ما تقلب تفوت الحدود ديالك.');
const GEN_RELAX = gen(
  'Relâchement, respiration calme avant l\'apnée (sans hyperventiler), technique de nage économe.',
  'الاسترخاء، تنفس هادئ قبل حبس النفس (دون فرط تهوية)، وسباحة اقتصادية في الجهد.',
  'الراحة، تنفس هادئ قبل ما تحبس النفس (بلا ما تكثر التنفس)، وعوم اللي ما كيعيّيش.');

const depthCommonRisks = [BLACKOUT_ASCENT, EARS, SQUEEZE, COLD];

export const DISCIPLINES: DisciplineProfile[] = [
  {
    id: 'sta', code: 'STA', icon: '⏱️', name: L('Apnée statique', 'انقطاع النفس الساكن', 'الأپنيا الثابتة'),
    family: 'pool', status: 'competition', difficulty: 1, expertOnly: false,
    what: [doc('Retenir sa respiration le plus longtemps possible, voies aériennes sous l\'eau.', 'حبس النفس أطول مدة ممكنة والمجاري التنفسية تحت الماء.', 'تحبس النفس أطول وقت ممكن ووجهك تحت الما.', ['AIDA'], 'the freediver holds their breath for as long as possible with their airway submerged in water.')],
    how: [doc('La tentative se fait à la surface, voies aériennes sous l\'eau.', 'تتم المحاولة في السطح والمجاري التنفسية تحت الماء.', 'المحاولة كتكون فوق الما، والنيف والفم تحت الما.', ['AIDA'], 'The attempt takes place at the surface. … with their airway submerged in water.')],
    equipment: [gen('Masque ou pince-nez, combinaison selon la température de l\'eau.', 'قناع أو ملقط أنف، وبدلة حسب حرارة الماء.', 'ماسك ولا بانس ديال النيف، وكومبيناسيون على حساب سخانة الما.')],
    skills: [GEN_RELAX],
    physical: [GEN_PHYS],
    environment: [doc('Piscine ou milieu naturel confiné et sûr.', 'مسبح أو وسط طبيعي محصور وآمن.', 'پيسين ولا بلاصة طبيعية مسدودة وآمنة.', ['AIDA'], 'The event takes place in a pool or in a confined safe natural environment')],
    risks: [doc('La syncope peut arriver partout, même en eau peu profonde, si l\'on pousse ses limites.', 'فقدان الوعي قد يحدث في أي ماء، حتى قليل العمق، عند تجاوز الحدود.', 'السينكوب تقدر توقع فأي ما، حتى اللي ماشي غارق، إلا زيدتي على راسك.', ['DAN5'], 'blackouts can occur anytime and in any body of water if a diver pushes their limits.'), BUDDY_POOL],
  },
  {
    id: 'dyn', code: 'DYN', icon: '🏊', name: L('Apnée dynamique avec palmes', 'انقطاع النفس الديناميكي بالزعانف', 'الأپنيا الدينامية بالپالم'),
    family: 'pool', status: 'competition', difficulty: 2, expertOnly: false,
    what: [doc('Nager sous l\'eau avec palmes ou monopalme pour parcourir la plus grande distance.', 'السباحة تحت الماء بالزعانف أو الزعنفة الأحادية لقطع أطول مسافة.', 'تعوم تحت الما بالپالم ولا المونوپالم باش تقطع أكبر مسافة.', ['AIDA'], 'the freediver swims with fins / monofin with their airway submerged attempting to cover the greatest possible distance')],
    how: [doc('Aucune autre aide à la propulsion que les palmes. La variante DYNB se nage en bi-palmes, sans ondulation (coup de pied « dauphin » interdit).', 'لا وسيلة دفع غير الزعانف. في نسخة DYNB تُستعمل زعنفتان دون حركة الدلفين.', 'ما كاين حتى وسيلة غير الپالم. فـ DYNB كتعوم بجوج پالمات بلا حركة الدلفين.', ['AIDA'], 'In the DYNB the athlete is prohibited to use a dolphin kick')],
    equipment: [doc('Palmes (bi-palmes) ou monopalme ; lest à largage rapide.', 'زعانف أو زعنفة أحادية؛ أثقال بتحرير سريع.', 'پالم ولا مونوپالم؛ رصاص كيتحيد بالزربة.', ['AIDA'], 'the athletes are allowed to wear fins or monofin.'), WEIGHT_RELEASE],
    skills: [GEN_RELAX, gen('Technique de palmage régulière et glisse.', 'تقنية ضرب زعانف منتظمة وانزلاق.', 'تخبيط پالم منظم وتزلاق مزيان.')],
    physical: [GEN_PHYS],
    environment: [doc('Piscine.', 'مسبح.', 'پيسين.', ['AIDA'], 'The event takes place in a pool')],
    risks: [doc('La syncope peut arriver dans n\'importe quelle eau si l\'on pousse ses limites.', 'فقدان الوعي قد يحدث في أي ماء عند تجاوز الحدود.', 'السينكوب تقدر توقع فأي ما إلا زيدتي على راسك.', ['DAN5'], 'blackouts can occur anytime and in any body of water if a diver pushes their limits.'), BUDDY_POOL],
  },
  {
    id: 'dnf', code: 'DNF', icon: '🐸', name: L('Apnée dynamique sans palmes', 'انقطاع النفس الديناميكي دون زعانف', 'الأپنيا الدينامية بلا پالم'),
    family: 'pool', status: 'competition', difficulty: 2, expertOnly: false,
    what: [doc('Nager sous l\'eau sans palmes pour parcourir la plus grande distance.', 'السباحة تحت الماء دون زعانف لقطع أطول مسافة.', 'تعوم تحت الما بلا پالم باش تقطع أكبر مسافة.', ['AIDA'], 'DYNAMIC WITHOUT FINS (DNF): the freediver swims with their airway submerged attempting to cover the greatest possible distance.')],
    how: [doc('Aucune aide à la propulsion (pas de palmes) : bras et jambes seulement.', 'دون أي وسيلة دفع (لا زعانف): الذراعان والرجلان فقط.', 'بلا حتى وسيلة (بلا پالم): غير اليدين والرجلين.', ['AIDA'], 'Propulsion aids (e.g. fins) are prohibited.')],
    equipment: [WEIGHT_RELEASE, gen('Masque ou lunettes, pince-nez, combinaison fine.', 'قناع أو نظارات، ملقط أنف، بدلة رقيقة.', 'ماسك ولا لونيط، بانس، كومبيناسيون رقيقة.')],
    skills: [GEN_RELAX, gen('Brasse sous-marine efficace et longue glisse.', 'سباحة صدر تحت مائية فعّالة وانزلاق طويل.', 'عومة الصدر تحت الما مزيانة وتزلاق طويل.')],
    physical: [GEN_PHYS],
    environment: [doc('Piscine.', 'مسبح.', 'پيسين.', ['AIDA'], 'The event takes place in a pool')],
    risks: [doc('La syncope peut arriver dans n\'importe quelle eau si l\'on pousse ses limites.', 'فقدان الوعي قد يحدث في أي ماء عند تجاوز الحدود.', 'السينكوب تقدر توقع فأي ما إلا زيدتي على راسك.', ['DAN5'], 'blackouts can occur anytime and in any body of water if a diver pushes their limits.'), BUDDY_POOL],
  },
  {
    id: 'fim', code: 'FIM', icon: '🧗', name: L('Immersion libre', 'الغطس الحر بالحبل', 'الغطس بالحبل (FIM)'),
    family: 'depth', status: 'competition', difficulty: 3, expertOnly: false,
    what: [doc('Descendre et remonter vers une profondeur choisie en se tirant le long du câble.', 'النزول والصعود إلى عمق محدد بسحب الحبل.', 'تهبط وتطلع لواحد العمق محدد وانت كتجبد فالحبل.', ['AIDA'], 'the freediver descends and ascends attempting to reach a targeted depth by pulling on the rope.')],
    how: [doc('Sans palmes : l\'apnéiste se tire sur le câble ou nage.', 'دون زعانف: يسحب الحبل أو يسبح.', 'بلا پالم: كتجبد فالحبل ولا كتعوم.', ['AIDA'], 'For the discipline FIM, the athlete must descend and ascend by pulling or swimming')],
    equipment: [LANYARD, WEIGHT_RELEASE, gen('Câble vertical lesté, bouée en surface, combinaison adaptée à l\'eau.', 'حبل عمودي مثقل، عوامة في السطح، بدلة مناسبة للماء.', 'حبل عمودي بالرصاص، بويّة فوق الما، كومبيناسيون مناسبة.')],
    skills: [gen('Équilibrage des oreilles régulier pendant la descente, relâchement.', 'موازنة ضغط الأذن بانتظام أثناء النزول، والاسترخاء.', 'تعادل الضغط فالودنين بلا ما توقف فالهبوط، والراحة.')],
    physical: [GEN_PHYS],
    environment: [gen('Mer ou lac, sur un câble, avec un binôme qui surveille depuis la surface.', 'بحر أو بحيرة، على حبل، مع رفيق يراقب من السطح.', 'البحر ولا ضاية، على حبل، مع صاحبك كيراقب من الفوق.')],
    risks: [...depthCommonRisks, NEUTRAL_10],
  },
  {
    id: 'cwt', code: 'CWT', icon: '🧜', name: L('Poids constant avec palmes', 'الوزن الثابت بالزعانف', 'الوزن الثابت بالپالم'),
    family: 'depth', status: 'competition', difficulty: 3, expertOnly: false,
    what: [doc('Descendre et remonter à la nage avec palmes ou monopalme (et/ou les bras).', 'النزول والصعود سباحةً بالزعانف أو الزعنفة الأحادية (و/أو الذراعين).', 'تهبط وتطلع بالعوم بالپالم ولا المونوپالم (ولا باليدين).', ['AIDA'], 'by swimming with fins / monofin and / or their arms.')],
    how: [doc('Interdit de tirer sur le câble ou de s\'y agripper (sauf exceptions du règlement) ; le lest ne change pas pendant la plongée.', 'يُمنع سحب الحبل أو التمسك به (إلا استثناءات القانون)؛ الأثقال لا تتغير أثناء الغطسة.', 'ممنوع تجبد ولا تشد فالحبل (من غير الاستثناءات)؛ الرصاص ما كيتبدلش.', ['AIDA', 'DAN14'], 'the athlete must descend and ascend by swimming and they are not permitted to pull and / or grab the line … using a fin to kick down and back up without dropping weight or using a line')],
    equipment: [LANYARD, WEIGHT_RELEASE, doc('Palmes ou monopalme.', 'زعانف أو زعنفة أحادية.', 'پالم ولا مونوپالم.', ['AIDA'], 'the athletes are allowed to wear fins or monofin.')],
    skills: [gen('Équilibrage en profondeur, palmage économe, gestion de la flottabilité.', 'الموازنة في العمق، ضرب زعانف اقتصادي، التحكم في الطفو.', 'تعادل الضغط فالعمق، تخبيط ما كيعيّيش، التحكم فالطفو.')],
    physical: [GEN_PHYS],
    environment: [gen('Mer ou lac, sur un câble, avec un binôme qui surveille depuis la surface.', 'بحر أو بحيرة، على حبل، مع رفيق يراقب من السطح.', 'البحر ولا ضاية، على حبل، مع صاحبك كيراقب من الفوق.')],
    risks: [...depthCommonRisks, NEUTRAL_10],
  },
  {
    id: 'cwtb', code: 'CWTB', icon: '🦵', name: L('Poids constant en bi-palmes', 'الوزن الثابت بزعنفتين', 'الوزن الثابت بجوج پالمات'),
    family: 'depth', status: 'competition', difficulty: 3, expertOnly: false,
    what: [doc('Comme le poids constant, mais seulement avec des bi-palmes (et/ou les bras).', 'مثل الوزن الثابت لكن بزعنفتين فقط (و/أو الذراعين).', 'بحال الوزن الثابت ولكن غير بجوج پالمات (ولا باليدين).', ['AIDA'], 'by swimming with bifins and / or their arms. Propulsion aids other than bifins are prohibited.')],
    how: [doc('Pas de traction sur le câble ; nage uniquement.', 'دون سحب الحبل؛ سباحة فقط.', 'بلا جبيد فالحبل؛ غير العوم.', ['AIDA'], 'not permitted to pull and / or grab the line')],
    equipment: [LANYARD, WEIGHT_RELEASE, doc('Bi-palmes.', 'زعنفتان.', 'جوج پالمات.', ['AIDA'], 'Propulsion aids other than bifins are prohibited.')],
    skills: [gen('Palmage alterné efficace, équilibrage, relâchement.', 'ضرب زعانف متناوب فعّال، موازنة، استرخاء.', 'تخبيط بالتناوب مزيان، تعادل الضغط، الراحة.')],
    physical: [GEN_PHYS],
    environment: [gen('Mer ou lac, sur un câble, avec binôme.', 'بحر أو بحيرة، على حبل، مع رفيق.', 'البحر ولا ضاية، على حبل، مع صاحبك.')],
    risks: [...depthCommonRisks, NEUTRAL_10],
  },
  {
    id: 'cnf', code: 'CNF', icon: '🤲', name: L('Poids constant sans palmes', 'الوزن الثابت دون زعانف', 'الوزن الثابت بلا پالم'),
    family: 'depth', status: 'competition', difficulty: 4, expertOnly: false,
    what: [doc('Descendre et remonter avec les seuls bras et jambes, sans palmes.', 'النزول والصعود بالذراعين والرجلين فقط، دون زعانف.', 'تهبط وتطلع غير باليدين والرجلين، بلا پالم.', ['AIDA'], 'using only their arms and legs. Propulsion aids and / or pulling on the rope are prohibited.')],
    how: [doc('Aucune traction sur le câble, aucune aide à la propulsion.', 'دون سحب الحبل ودون أي وسيلة دفع.', 'بلا جبيد فالحبل وبلا حتى وسيلة.', ['AIDA'], 'Propulsion aids and / or pulling on the rope are prohibited.')],
    equipment: [LANYARD, WEIGHT_RELEASE],
    skills: [gen('Brasse sous-marine très maîtrisée ; c\'est souvent vue comme la discipline de profondeur la plus exigeante techniquement.', 'سباحة صدر تحت مائية متقنة جداً؛ تُعتبر غالباً أصعب تخصصات العمق تقنياً.', 'عومة الصدر تحت الما متقونة بزاف؛ غالباً كتعتبر أصعب نوع ديال العمق.')],
    physical: [GEN_PHYS],
    environment: [gen('Mer ou lac, sur un câble, avec binôme.', 'بحر أو بحيرة، على حبل، مع رفيق.', 'البحر ولا ضاية، على حبل، مع صاحبك.')],
    risks: [...depthCommonRisks, NEUTRAL_10],
  },
  {
    id: 'vwt', code: 'VWT', icon: '⚓', name: L('Poids variable', 'الوزن المتغير', 'الوزن المتبدل'),
    family: 'depth', status: 'record_only', difficulty: 5, expertOnly: true,
    what: [doc('Descente avec une gueuse lestée (sled), remontée à la force des muscles.', 'النزول بمزلجة مثقلة (sled) والصعود بقوة العضلات.', 'كتهبط مع واحد الثقل كيجرّك (sled) وكتطلع بجهدك.', ['AIDA'], 'the freediver descends with the help of a ballast-weighted sled … ascends using only their own muscle strength')],
    how: [doc('Discipline de record uniquement : l\'AIDA ne l\'organise pas en compétition. Être attaché à la gueuse est interdit ; la longe est obligatoire.', 'تخصص للأرقام القياسية فقط: AIDA لا تنظمه في المنافسات. يُمنع الارتباط بالمزلجة والحبل الآمن إلزامي.', 'غير للريكوردات: AIDA ما كتنظموش فالمسابقات. ممنوع تكون مربوط مع الثقل، والحبل ديال الأمان واجب.', ['AIDA'], 'considered to be a record attempt discipline only … it is prohibited to use any system that fastens the freediver to the sled … the use of a safety lanyard is mandatory.')],
    equipment: [LANYARD, gen('Gueuse sur câble, équipe de sécurité dédiée.', 'مزلجة على حبل، وفريق سلامة مخصص.', 'الثقل على الحبل، وفرقة ديال السلامة.')],
    skills: [gen('Réservé aux apnéistes de très haut niveau, encadrés par une équipe de sécurité.', 'خاص بغطاسين من مستوى عالٍ جداً مع فريق سلامة.', 'غير للناس اللي عندهم مستوى عالي بزاف ومعاهم فرقة سلامة.')],
    physical: [GEN_PHYS],
    environment: [gen('Mer profonde, organisation de record avec équipe de sécurité.', 'بحر عميق، تنظيم رقم قياسي بفريق سلامة.', 'بحر غارق، تنظيم ريكورد مع فرقة سلامة.')],
    risks: [...depthCommonRisks, gen('Ce n\'est pas une pratique de loisir : ne pas essayer sans structure de sécurité professionnelle.', 'ليست ممارسة ترفيهية: لا تجرّبها دون تنظيم سلامة احترافي.', 'ماشي ديال اللعب: ما تجربهاش بلا تنظيم سلامة احترافي.')],
  },
  {
    id: 'nlt', code: 'NLT', icon: '🎈', name: L('No Limits (sans limites)', 'بلا حدود (No Limits)', 'بلا حدود (No Limits)'),
    family: 'depth', status: 'not_sanctioned', difficulty: 5, expertOnly: true,
    what: [doc('Descente avec une gueuse lestée ; remontée par un moyen au choix (ballon, contrepoids…).', 'النزول بمزلجة مثقلة والصعود بوسيلة يختارها الغطاس (بالون، ثقل موازن…).', 'كتهبط مع ثقل (sled) وكتطلع بوسيلة تختارها (بالون، ثقل مقابل…).', ['AIDA', 'DAN14'], 'Ascent may be made by a method of athlete\'s choice (e.g. balloon, counter balance system, ballast).')],
    how: [doc('L\'AIDA ne l\'homologue plus ; seul l\'historique des records est conservé.', 'لم تعد AIDA تعتمده؛ يُحتفظ فقط بتاريخ الأرقام القياسية.', 'AIDA ما بقاتش كتعترف بيه؛ غير تاريخ الريكوردات اللي باقي.', ['AIDA'], 'The sled freedive discipline NLT (No-Limits) is no longer sanctioned by AIDA.')],
    equipment: [gen('Gueuse, système de remontée, équipe de sécurité professionnelle.', 'مزلجة، نظام صعود، فريق سلامة احترافي.', 'الثقل، سيستيم ديال الطلوع، فرقة سلامة احترافية.')],
    skills: [gen('Réservé aux tentatives de record encadrées ; présenté ici seulement pour information.', 'خاص بمحاولات أرقام قياسية مؤطرة؛ مذكور هنا للمعلومة فقط.', 'غير لمحاولات الريكورد المؤطرة؛ هنا غير للمعلومة.')],
    physical: [GEN_PHYS],
    environment: [gen('Mer très profonde, organisation de record.', 'بحر عميق جداً، تنظيم رقم قياسي.', 'بحر غارق بزاف، تنظيم ريكورد.')],
    risks: [...depthCommonRisks, gen('Ce n\'est pas une pratique de loisir : ne jamais essayer.', 'ليست ممارسة ترفيهية: لا تجرّبها أبداً.', 'ماشي ديال اللعب: عمرك تجربها.')],
  },
];

/** Section sécurité : ce qui est documenté (DAN) et ce qui relève du conseil général. */
export const SAFETY_RULES: SafetyRule[] = [
  { id: 'never_alone', icon: '👥', basis: 'documented', sources: ['DAN1', 'DAN4', 'DAN12'], quote: 'One of the most important tenets of breath-hold diving is to never do it alone.',
    text: L('Ne jamais faire d\'apnée ni de chasse seul. Un binôme vigilant, formé, qui vous regarde pendant toute la plongée.', 'لا تمارس الغطس الحر ولا الصيد تحت الماء وحدك أبداً. رفيق يقظ ومكوَّن يراقبك طوال الغطسة.', 'عمرك تغطس ولا تصيد تحت الما بوحدك. خاص صاحب فايق ومكوّن كيشوف فيك طول الغطسة.') },
  { id: 'one_up_one_down', icon: '↕️', basis: 'documented', sources: ['DAN2', 'DAN3'], quote: 'The buddy system, typically using a one-up-one-down protocol, can offer some protection. … never dive deeper than any of your buddies can',
    text: L('« Un en haut, un en bas » : quand l\'un plonge, l\'autre reste en surface et le surveille. Ne jamais plonger plus profond que ce que votre binôme peut atteindre.', '« واحد فوق وواحد تحت »: حين يغطس أحدكما يبقى الآخر في السطح يراقبه. لا تغطس أعمق مما يستطيع رفيقك بلوغه.', '« واحد الفوق وواحد التحت »: ملي واحد كيغطس، الآخر كيبقى الفوق كيراقبو. ما تغطسش أغرق من اللي يقدر يوصل ليه صاحبك.') },
  { id: 'no_hyperventilation', icon: '🚫', basis: 'documented', sources: ['DAN2', 'DAN4'], quote: 'Hyperventilating before breath-holding increases the risk of loss of consciousness by delaying the urge to breathe.',
    text: L('Ne jamais hyperventiler avant de plonger : cela retarde l\'envie de respirer et augmente le risque de perte de connaissance.', 'لا تقم أبداً بفرط التهوية قبل الغطس: ذلك يؤخر الرغبة في التنفس ويرفع خطر فقدان الوعي.', 'عمرك تكثر التنفس بزربة قبل الغطسة: كيأخر الحاجة للتنفس وكيزيد خطر السينكوب.') },
  { id: 'blackout', icon: '😵', basis: 'documented', sources: ['DAN3', 'DAN5'], quote: '99 percent of blackouts happen either at the surface or within 16 feet of it. … It can have tragic consequences if it happens in open water while alone.',
    text: L('Syncope hypoxique (« blackout ») : presque toujours en surface ou dans les 5 derniers mètres. Seul, en mer, elle peut avoir des conséquences tragiques.', 'فقدان الوعي بسبب نقص الأكسجين: تقريباً دائماً في السطح أو في آخر 5 أمتار. وحدك في البحر قد تكون عواقبه مأساوية.', 'السينكوب (blackout): تقريباً ديما فوق الما ولا فآخر 5 متر. إلا كنتي بوحدك فالبحر العواقب تقدر تكون خايبة بزاف.') },
  { id: 'samba', icon: '⛔', basis: 'documented', sources: ['DAN5', 'DAN6'], quote: 'If you lose motor control or have a blackout, you\'re done for the day and out of the water for at least 24 hours … Bubbles, specifically in a large release from the mouth, are the universal sign of a blackout.',
    text: L('Après une perte de contrôle moteur (« samba ») ou une syncope : fin de journée, et au moins 24 h hors de l\'eau. Un grand lâcher de bulles par la bouche est le signe d\'une syncope.', 'بعد فقدان التحكم الحركي (« سامبا ») أو فقدان الوعي: انتهى اليوم، و24 ساعة على الأقل خارج الماء. خروج فقاعات كثيرة من الفم علامة فقدان الوعي.', 'من بعد « السامبا » ولا السينكوب: سالا النهار، وعلى الأقل 24 ساعة برا الما. بزاف ديال البُلّات خارجين من الفم = علامة السينكوب.') },
  { id: 'watch_30s', icon: '👀', basis: 'documented', sources: ['DAN2'], quote: 'This attention should continue for no less than 30 seconds.',
    text: L('Surveiller son binôme au moins 30 secondes après son retour en surface.', 'راقب رفيقك 30 ثانية على الأقل بعد عودته إلى السطح.', 'راقب صاحبك على الأقل 30 ثانية من بعد ما يطلع للفوق.') },
  { id: 'weighting', icon: '⚖️', basis: 'documented', sources: ['DAN7', 'DAN12'], quote: 'Weight yourself to be neutrally buoyant at 30 feet (9 meters).',
    text: L('Lestage léger : être neutre vers 9–10 m, pour flotter vers la surface en cas de syncope. Lest à largage rapide.', 'أثقال خفيفة: كن متعادل الطفو قرب 9–10 م لتطفو للسطح عند فقدان الوعي. أثقال بتحرير سريع.', 'رصاص خفيف: كون متوازن تقريباً ف 9–10 متر باش تطلع للفوق إلا طحتي. رصاص كيتحيد بالزربة.') },
  { id: 'training', icon: '🎓', basis: 'documented', sources: ['DAN1', 'DAN3'], quote: 'Never freedive alone, and always get training from a recognized agency',
    text: L('Se former auprès d\'un organisme reconnu et d\'un moniteur certifié ; briefing avant chaque plongée.', 'تكوّن لدى هيئة معترف بها ومدرب معتمد؛ وإحاطة قبل كل غطسة.', 'تكوّن عند جهة معترف بيها ومدرب معتمد؛ وتفاهمو قبل كل غطسة.') },
  { id: 'no_caves', icon: '🕳️', basis: 'documented', sources: ['DAN12', 'DAN13'], quote: 'Never enter spaces with overhead environments.',
    text: L('Ne jamais entrer dans une grotte, un trou ou sous un surplomb sans formation spécifique : on peut y rester coincé ou y être entraîné.', 'لا تدخل أبداً مغارة أو حفرة أو تحت صخرة بارزة دون تكوين خاص: قد تعلق أو تنجر داخلها.', 'عمرك تدخل لغار ولا حفرة ولا تحت شي صخرة بلا تكوين خاص: تقدر تبقى محبوس ولا يجرّك الما.') },
  { id: 'flag_boats', icon: '🚩', basis: 'documented', sources: ['DAN2'], quote: 'the use of dive flags and floats and selection of a dive site away from boat traffic can increase safety.',
    text: L('Bouée et pavillon de plongée, et un site loin du passage des bateaux.', 'عوامة وعلم غطس، وموقع بعيد عن مرور القوارب.', 'بويّة وعلم ديال الغطس، وبلاصة بعيدة على فين كيدوزو الفلايك.') },
  { id: 'speargun', icon: '🎯', basis: 'documented', sources: ['DAN13'], quote: 'Always enter the water with your speargun unloaded.',
    text: L('Chasse : entrer et sortir de l\'eau avec le fusil désarmé ; attention à ne pas s\'emmêler dans le fil entre la flèche et le fusil.', 'الصيد: ادخل واخرج من الماء والبندقية غير معمّرة؛ احذر التشابك في الخيط بين السهم والبندقية.', 'الصيد: دخل وخرج من الما والفيزي ماشي معمّر؛ رد البال لا تتشبك فالخيط اللي بين الفليشة والفيزي.') },
  { id: 'after_scuba', icon: '🫧', basis: 'documented', sources: ['DAN8'], quote: 'not mix meaningful freediving and compressed-gas diving on the same day.',
    text: L('Ne pas enchaîner plongée bouteille et apnée sérieuse le même jour.', 'لا تجمع بين الغطس بالقارورة والغطس الحر الجدي في نفس اليوم.', 'ما تخلطش الغطس بالبوطة والأپنيا الجدية فنفس النهار.') },
  { id: 'limits', icon: '🧭', basis: 'general', sources: [],
    text: L('Ne cherchez jamais à dépasser votre profondeur, votre temps d\'apnée ou votre expérience. Lmaria ne donne aucun objectif de profondeur ni de durée.', 'لا تحاول أبداً تجاوز عمقك أو مدة حبس نفسك أو خبرتك. لماريا لا تعطي أي هدف للعمق أو المدة.', 'عمرك تحاول تفوت العمق ولا الوقت ولا التجربة ديالك. لماريا ما كتعطي حتى هدف ديال العمق ولا الوقت.') },
  { id: 'rules', icon: '📜', basis: 'general', sources: [],
    text: L('Respectez les règles de pêche et les zones protégées. Lmaria n\'affiche une règle marocaine que lorsqu\'elle est vérifiée avec sa source officielle ; renseignez-vous auprès du Département de la Pêche Maritime.', 'احترم قواعد الصيد والمناطق المحمية. لا تعرض لماريا قاعدة مغربية إلا بعد التحقق منها بمصدرها الرسمي؛ استعلم لدى قطاع الصيد البحري.', 'احترم القوانين ديال الصيد والبلايص المحمية. لماريا ما كتبين حتى قانون مغربي حتى يتأكد من المصدر الرسمي ديالو؛ سول قطاع الصيد البحري.') },
];
