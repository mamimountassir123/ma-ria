import type { ApneaSource, ConditionExplainer, GuidePoint, LText, SpearSpeciesNote, SpearStyleProfile } from './apnea_guide_types.ts';

/** Sources chasse (lues le 04/12/2026). FFESSM = formation FRANÇAISE : techniques, jamais règles marocaines. */
export const SPEAR_SOURCES: ApneaSource[] = [
  { id: 'FF2', title: 'Manuel de formation pêche sous-marine — Niveau 2 (M. Aubin, d\'après le référentiel FFESSM 2013)', publisher: 'FFESSM — Commission pêche sous-marine', url: 'https://peche.ffessm.fr/uploads/media/default/0001/10/538beaf1cdf870778c4380c92671aad583d7e9af.pdf', published: '2016-01', accessed: '2026-12-04', kind: 'federation', scope: 'france' },
  { id: 'FF3', title: 'Manuel de formation pêche sous-marine — Niveau 3 (M. Aubin, d\'après le référentiel FFESSM 2013)', publisher: 'FFESSM — Commission pêche sous-marine', url: 'https://peche.ffessm.fr/uploads/media/default/0001/10/583fedf314cf1dedc741b898fa0e807459cba979.pdf', published: '2016-01', accessed: '2026-12-04', kind: 'federation', scope: 'france' },
  { id: 'FB_DSAR', title: 'FishBase — Diplodus sargus', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Diplodus-sargus.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
  { id: 'FB_DLAB', title: 'FishBase — Dicentrarchus labrax', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Dicentrarchus-labrax.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
  { id: 'FB_EMAR', title: 'FishBase — Epinephelus marginatus', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Epinephelus-marginatus.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
  { id: 'FB_SDUM', title: 'FishBase — Seriola dumerili', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Seriola-dumerili.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
  { id: 'FB_LAMI', title: 'FishBase — Lichia amia', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Lichia-amia.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
  { id: 'FB_PPAG', title: 'FishBase — Pagrus pagrus', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Pagrus-pagrus.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
  { id: 'FB_MCEP', title: 'FishBase — Mugil cephalus', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/Mugil-cephalus.html', published: null, accessed: '2026-12-04', kind: 'reference_db', scope: 'international' },
];

/**
 * Textes marocains TROUVÉS mais NON confirmés en vigueur par une source officielle : jamais affichés
 * comme règle (règle CLAUDE.md : seulement si vérifiés). Gardés ici pour la relecture d'un éditeur.
 */
export const MOROCCO_TEXTS_TO_VERIFY = [
  { ref: 'Décret n° 2-61-227 du 25 juillet 1962 (pêche à la nage dite « pêche sous-marine »), modifié par le décret n° 2-79-338 du 29 juin 1979', url: 'https://faolex.fao.org/docs/pdf/mor1547.pdf', note: 'Version arabe consolidée publiée par adala.justice.gov.ma (2025). Prévoit : jour seulement, autorisation annuelle, âge minimum, fusils à gaz seulement en cylindre étanche, pas d\'appareil respiratoire ni de lampe, pas d\'arme chargée hors de l\'eau, distances (100 m des engins / embarcations, 50 m des plages), vente interdite. Aucune abrogation trouvée, mais en vigueur NON confirmé.' },
  { ref: 'Loi n° 15-12 (dahir n° 1-14-95 du 12 mai 2014) modifiant le dahir n° 1-73-255', url: 'https://faolex.fao.org/docs/pdf/mor135031.pdf', note: 'Pêche de loisir entre lever et coucher du soleil, vente interdite ; portée exacte pour la chasse sous-marine à confirmer.' },
  { ref: 'Arrêté conjoint n° 212-61 du 25 juillet 1962 (aptitude physique)', url: '', note: 'Cité par le décret 2-01-2726 ; texte non trouvé.' },
] as const;

const doc = (fr: string, ar: string, dar: string, sources: string[], quote?: string): GuidePoint => ({ text: { fr, ar, dar }, basis: 'documented', sources, quote });
const gen = (fr: string, ar: string, dar: string): GuidePoint => ({ text: { fr, ar, dar }, basis: 'general', sources: [] });
const L = (fr: string, ar: string, dar: string): LText => ({ fr, ar, dar });

const BUDDY = doc('Chasser en binôme (recommandation FFESSM) ; ne jamais plonger sans un binôme vigilant (DAN).', 'الصيد مع رفيق (توصية FFESSM)؛ لا تغطس أبداً دون رفيق يقظ (DAN).', 'صيد مع صاحبك (توصية FFESSM)؛ عمرك تغطس بلا صاحب فايق (DAN).', ['FF3', 'DAN12'], 'La CNPSM préconise la pêche sous-marine en binôme … never dive without a vigilant buddy.');
const BLACKOUT = doc('Les plongées répétées fatiguent et favorisent la syncope ; trop de plomb et la perte de contact avec le binôme sont les premières causes.', 'الغطسات المتكررة تُتعب وتزيد خطر فقدان الوعي؛ الرصاص الزائد وفقدان الاتصال بالرفيق هما السببان الأولان.', 'الغطسات المتكررة كتعيّي وكتزيد خطر السينكوب؛ الرصاص الزايد وتفارق مع صاحبك هوما أول الأسباب.', ['DAN12'], 'Overweighting and failure to maintain buddy contact are the top causes of freedivers succumbing to these blackouts');
const UNLOADED = doc('Fusil désarmé pour entrer et sortir de l\'eau ; attention au fil entre la flèche et le fusil (risque d\'emmêlement).', 'البندقية غير معمّرة عند الدخول والخروج؛ انتبه للخيط بين السهم والبندقية (خطر التشابك).', 'الفيزي ماشي معمّر فالدخول والخروج؛ رد البال للخيط بين الفليشة والفيزي (يقدر يتشبك فيك).', ['DAN13'], 'Always enter the water with your speargun unloaded.');
const ROCK_EXIT = doc('Depuis une côte rocheuse, le plus dangereux est souvent le retour sur les roches quand il y a de la houle ; connaître marées et courants.', 'من شاطئ صخري، الأخطر غالباً هو العودة إلى الصخور عند وجود الموج؛ اعرف المد والجزر والتيارات.', 'من الصخر، الخطر الكبير غالباً هو الرجوع للصخر ملي كاين الموج؛ عرف المد والجزر والتيارات.', ['FF2'], 'c\'est le retour sur les roches (si aucune autre sortie abritée n\'est possible) qui est le plus problématique et dangereux');
const NO_OVERHEAD = doc('Ne jamais entrer dans un espace fermé (grotte, trou, surplomb) et ne pas se laisser entraîner dans une épave ou un récif par un poisson fléché.', 'لا تدخل أبداً مكاناً مغلقاً (مغارة، حفرة، صخرة بارزة) ولا تدع سمكة مصابة تجرّك إلى حطام أو شعاب.', 'عمرك تدخل لبلاصة مسدودة (غار، حفرة، تحت صخرة) وما تخليش حوتة مضروبة تجرّك لشي باطو غارق ولا صخر.', ['DAN12', 'DAN13'], 'Never enter spaces with overhead environments. … Be careful not to be pulled into a shipwreck or reef structure.');
const FLAG = doc('Bouée avec pavillon et site éloigné du passage des bateaux. (En France la bouée est obligatoire ; aucune obligation marocaine équivalente n\'a été confirmée.)', 'عوامة بعلم وموقع بعيد عن مرور القوارب. (في فرنسا العوامة إلزامية؛ لم يتأكد وجود إلزام مماثل في المغرب.)', 'بويّة بعلم وبلاصة بعيدة على الفلايك. (ففرنسا البويّة واجبة؛ ما تأكدش واش كاين بحالها فالمغرب.)', ['DAN2', 'FF2'], 'Les plongeurs doivent signaler leur présence à la surface à l\'aide d\'une bouée');
const LOOK_UP = doc('Regarder vers le haut et autour de soi en remontant (bateaux, obstacles).', 'انظر إلى الأعلى وحولك أثناء الصعود (قوارب، عوائق).', 'شوف للفوق وداير بيك وانت طالع (فلايك، عوائق).', ['DAN12'], 'look up and around as you ascend.');

export const SPEAR_STYLES: SpearStyleProfile[] = [
  {
    id: 'shore', icon: '🏖️', name: L('Chasse du bord', 'الصيد من الشاطئ', 'الصيد من الحاشية'), difficulty: 2, expertOnly: false,
    description: [gen('Mise à l\'eau directement depuis la côte (plage ou rochers), sans bateau.', 'النزول إلى الماء مباشرة من الساحل (شاطئ أو صخور) دون قارب.', 'كتدخل للما نيشان من الحاشية (رملة ولا صخر) بلا فلوكة.')],
    environment: [gen('Côte accessible à pied, avec une sortie de l\'eau repérée à l\'avance (et une sortie de secours).', 'ساحل يُصل إليه مشياً، مع مخرج من الماء محدد مسبقاً (ومخرج احتياطي).', 'حاشية كتوصل ليها على رجليك، مع بلاصة الخروج معروفة من قبل (وبلاصة أخرى إلا وقع شي حاجة).')],
    equipment: [gen('Combinaison, masque, tuba, palmes, ceinture de plomb à largage rapide, couteau, bouée avec pavillon, fusil adapté au fond.', 'بدلة، قناع، أنبوب تنفس، زعانف، حزام رصاص بتحرير سريع، سكين، عوامة بعلم، بندقية مناسبة للقاع.', 'كومبيناسيون، ماسك، طوبا، پالم، صمطة رصاص كتحيد بالزربة، موس، بويّة بعلم، فيزي مناسب.')],
    experience: [gen('Débutant accompagné, en eau calme et peu profonde.', 'مبتدئ مرافَق، في ماء هادئ وقليل العمق.', 'مبتدئ مع شي واحد عارف، فما هادي وماشي غارق.')],
    techniques: [doc('Techniques possibles selon le fond : à trou, à l\'agachon, à la coulée, à l\'indienne.', 'تقنيات حسب القاع: في الثقوب، بالترصد (أغاشون)، بالنزول المباشر، بالاقتراب البطيء (إنديان).', 'التقنيات على حساب القاع: فالتقب، بالتربص (أگاشون)، بالهبطة نيشان، بالتقرب بشوية (إنديان).', ['FF2'], 'à trou … à l\'agachon … à la coulée … à l\'indienne')],
    conditions: [ROCK_EXIT, gen('Houle et vagues rendent l\'entrée et la sortie dangereuses même par beau temps.', 'الموج والهولة يجعلان الدخول والخروج خطيرين حتى في طقس جميل.', 'الموج والهولة كيخليو الدخول والخروج خطيرين حتى إلا كان الجو زوين.')],
    dangers: [ROCK_EXIT, BUDDY, FLAG, UNLOADED],
    species: [
      { speciesId: 'sar', why: L('Zone de ressac et récifs rocheux côtiers (0–50 m).', 'منطقة تكسر الموج والشعاب الصخرية الساحلية (0–50 م).', 'فين كيتكسر الموج والصخر قريب للحاشية (0–50 م).'), basis: 'documented', sources: ['FB_DSAR'] },
      { speciesId: 'mulet', why: L('Bancs près du bord, fonds de sable ou de vase (souvent 0–10 m).', 'أسراب قرب الساحل فوق قيعان رملية أو طينية (غالباً 0–10 م).', 'جماعات قريبة للحاشية فوق الرملة ولا الغيس (غالباً 0–10 م).'), basis: 'documented', sources: ['FB_MCEP'] },
      { speciesId: 'loup', why: L('Plus commun en eaux peu profondes, estuaires et lagunes.', 'أكثر شيوعاً في المياه الضحلة والمصبات والبحيرات الساحلية.', 'كيكثر فالما اللي ماشي غارق، فم الواد والمرجات.'), basis: 'documented', sources: ['FB_DLAB'] },
    ],
  },
  {
    id: 'rocky_reef', icon: '🪨', name: L('Chasse sur fonds rocheux', 'الصيد في القيعان الصخرية', 'الصيد فالصخر'), difficulty: 3, expertOnly: false,
    description: [gen('Chasse le long des tombants, failles et blocs rocheux, où les poissons trouvent abri et nourriture.', 'الصيد على طول المنحدرات والشقوق والكتل الصخرية حيث تجد الأسماك المأوى والغذاء.', 'الصيد حدا الصخر والشقوق والحجر الكبير، فين كيلقى الحوت فين يتخبى وياكل.')],
    environment: [gen('Côte rocheuse, de quelques mètres à la limite de votre zone de confort.', 'ساحل صخري، من بضعة أمتار إلى حدود راحتك.', 'حاشية ديال الصخر، من شي متورات حتى للحد اللي مرتاح فيه.')],
    equipment: [doc('Arbalète moyenne pour le trou (75–90 cm), plus longue pour l\'agachon (100–120 cm).', 'بندقية متوسطة للثقوب (75–90 سم) وأطول للترصد (100–120 سم).', 'فيزي متوسط للتقب (75–90 سم) وطويل للتربص (100–120 سم).', ['FF2'], 'Pour une pêche à trou, on utilisera une arbalète de 75 à 90cm … Pour une pêche à l\'agachon, on utilisera une arbalète entre 100 et 120cm')],
    experience: [gen('Intermédiaire : bonne aisance en apnée et connaissance du site.', 'متوسط: راحة جيدة في الغطس الحر ومعرفة بالموقع.', 'متوسط: مرتاح فالأپنيا وعارف البلاصة.')],
    techniques: [doc('Agachon : rester immobile au fond, camouflé par le relief et les algues, l\'arbalète pointée devant soi.', 'الترصد: البقاء ساكناً في القاع، مختبئاً بالتضاريس والطحالب، والبندقية موجهة للأمام.', 'التربص: تبقى ساكن فالقاع، مخبي بالصخر والطحالب، والفيزي قدامك.', ['FF2'], 'Rester immobile, l\'arbalète pointée devant soi.')],
    conditions: [gen('Le ressac près des roches pousse le plongeur contre la paroi : rester à distance quand il y a de la houle.', 'تكسر الموج قرب الصخور يدفع الغطاس نحو الجدار: ابقَ بعيداً عند وجود الهولة.', 'الموج حدا الصخر كيدفعك للحيط: بعّد ملي كاينة الهولة.'), ROCK_EXIT],
    dangers: [BLACKOUT, NO_OVERHEAD, BUDDY, UNLOADED],
    species: [
      { speciesId: 'sar', why: L('Récifs rocheux côtiers.', 'الشعاب الصخرية الساحلية.', 'الصخر قريب للحاشية.'), basis: 'documented', sources: ['FB_DSAR'] },
      { speciesId: 'merou', why: L('Adultes sur fonds rocheux, solitaires et territoriaux.', 'البالغون على القيعان الصخرية، منفردون ومتمسكون بمنطقتهم.', 'الكبار فالصخر، بوحدهم وكيحميو البلاصة ديالهم.'), basis: 'documented', sources: ['FB_EMAR'] },
      { speciesId: 'pagre', why: L('Fonds de roche, de débris ou de sable (souvent 10–80 m).', 'قيعان صخرية أو حطامية أو رملية (غالباً 10–80 م).', 'قاع ديال الصخر ولا الحطام ولا الرملة (غالباً 10–80 م).'), basis: 'documented', sources: ['FB_PPAG'] },
    ],
  },
  {
    id: 'shallow', icon: '🌊', name: L('Chasse en eau peu profonde', 'الصيد في المياه الضحلة', 'الصيد فالما اللي ماشي غارق'), difficulty: 1, expertOnly: false,
    description: [gen('Chasse près de la surface et du bord, dans quelques mètres d\'eau : la meilleure façon de débuter.', 'الصيد قرب السطح والساحل في بضعة أمتار من الماء: أفضل طريقة للبدء.', 'الصيد قريب للفوق وللحاشية فشي متورات ديال الما: أحسن طريقة باش تبدا.')],
    environment: [gen('Criques abritées, eau calme.', 'خلجان محمية، ماء هادئ.', 'بلايص محمية، ما هادي.')],
    equipment: [gen('Arbalète courte ou moyenne, combinaison, lest léger.', 'بندقية قصيرة أو متوسطة، بدلة، رصاص خفيف.', 'فيزي قصير ولا متوسط، كومبيناسيون، رصاص خفيف.')],
    experience: [gen('Débutant, toujours accompagné.', 'مبتدئ، دائماً مع مرافق.', 'مبتدئ، ديما مع شي واحد.')],
    techniques: [doc('Indienne : nager lentement près de la surface ou du fond ; demande une mer belle « sans houle » et une bonne visibilité.', 'الإنديان: السباحة ببطء قرب السطح أو القاع؛ تتطلب بحراً هادئاً « دون هولة » ورؤية جيدة.', 'الإنديان: تعوم بشوية قريب للفوق ولا للقاع؛ خاصها بحر هادي « بلا هولة » والما صافي.', ['FF2', 'FF3'], 'les conditions sont une mer belle ou peu agitée «sans houle» avec une bonne visibilité')],
    conditions: [doc('La syncope arrive aussi en eau peu profonde : 99 % des syncopes ont lieu en surface ou dans les 5 derniers mètres.', 'فقدان الوعي يحدث أيضاً في الماء الضحل: 99% منه في السطح أو آخر 5 أمتار.', 'السينكوب كتوقع حتى فالما اللي ماشي غارق: 99% فالفوق ولا فآخر 5 متر.', ['DAN3'], '99 percent of blackouts happen either at the surface or within 16 feet of it.')],
    dangers: [BLACKOUT, BUDDY, FLAG, UNLOADED],
    species: [
      { speciesId: 'mulet', why: L('Bancs côtiers peu profonds.', 'أسراب ساحلية ضحلة.', 'جماعات قريبة وماشي غارقة.'), basis: 'documented', sources: ['FB_MCEP'] },
      { speciesId: 'sar', why: L('Fréquente la zone de ressac, surtout à l\'aube.', 'يرتاد منطقة تكسر الموج، خاصة عند الفجر.', 'كيدور فين كيتكسر الموج، خصوصاً مع الفجر.'), basis: 'documented', sources: ['FB_DSAR'] },
    ],
  },
  {
    id: 'deep', icon: '⬇️', name: L('Chasse profonde', 'الصيد في العمق', 'الصيد فالغارق'), difficulty: 5, expertOnly: true,
    description: [gen('Chasse à des profondeurs importantes, réservée aux chasseurs très expérimentés et entraînés.', 'الصيد في أعماق كبيرة، خاص بصيادين ذوي خبرة وتدريب عاليين.', 'الصيد فالعمق الكبير، غير للصيادة اللي عندهم تجربة وتدريب كبار.')],
    environment: [gen('Tombants et roches au large, souvent depuis un bateau.', 'منحدرات وصخور في عرض البحر، غالباً من قارب.', 'صخر غارق بعيد، غالباً من الفلوكة.')],
    equipment: [LANYARD_HINT(), gen('Lestage ajusté (neutre vers 9–10 m), bouée, binôme équipé pour aller chercher en profondeur.', 'أثقال مضبوطة (تعادل قرب 9–10 م)، عوامة، رفيق مجهز للنزول للعمق.', 'رصاص مضبوط (متوازن تقريباً ف 9–10 م)، بويّة، صاحب واجد ينزل للعمق.')],
    experience: [gen('Expert seulement. Lmaria ne donne aucun objectif de profondeur.', 'للخبراء فقط. لا تعطي لماريا أي هدف للعمق.', 'غير للخبراء. لماريا ما كتعطي حتى هدف ديال العمق.')],
    techniques: [doc('Coulée : descente directe de la surface vers le poisson ; demande une bonne visibilité verticale, un lestage adapté et un canard silencieux.', 'النزول المباشر من السطح نحو السمكة؛ يتطلب رؤية عمودية جيدة، أثقالاً مناسبة وغطسة هادئة.', 'الهبطة نيشان من الفوق للحوتة؛ خاصها الما صافي للتحت، رصاص مناسب وغطسة بلا صداع.', ['FF2', 'FF3'], 'En général technique employée avec une bonne visibilité verticale')],
    conditions: [gen('Le courant de fond n\'est fourni par aucune prévision : il peut être fort même si la surface est calme.', 'تيار القاع لا تقدمه أي توقعات: قد يكون قوياً حتى لو كان السطح هادئاً.', 'تيار القاع حتى توقع ما كيعطيه: يقدر يكون قوي واخا الفوق هادي.')],
    dangers: [BLACKOUT, doc('Syncope en fin de remontée : le binôme doit pouvoir descendre à votre rencontre ; ne jamais plonger plus profond que lui.', 'فقدان الوعي في آخر الصعود: يجب أن يستطيع الرفيق النزول إليك؛ لا تغطس أعمق منه أبداً.', 'السينكوب فآخر الطلوع: خاص صاحبك يقدر يهبط ليك؛ عمرك تغطس أغرق منو.', ['DAN2', 'DAN3'], 'never dive deeper than any of your buddies can'), LOOK_UP, UNLOADED],
    species: [
      { speciesId: 'seriole', why: L('Adultes sur récifs profonds côté large (souvent 18–72 m).', 'البالغون على شعاب عميقة جهة البحر (غالباً 18–72 م).', 'الكبار فالصخر الغارق جهة البحر (غالباً 18–72 م).'), basis: 'documented', sources: ['FB_SDUM'] },
      { speciesId: 'pagre', why: L('Souvent 10–80 m.', 'غالباً 10–80 م.', 'غالباً 10–80 م.'), basis: 'documented', sources: ['FB_PPAG'] },
    ],
  },
  {
    id: 'blue_water', icon: '🔵', name: L('Chasse en pleine eau (pélagique)', 'الصيد في المياه المفتوحة', 'الصيد فوسط البحر'), difficulty: 5, expertOnly: true,
    description: [gen('Chasse loin du fond, en pleine eau, de poissons pélagiques de passage. Aucune source de formation lue ne décrit cette technique en détail : contenu général.', 'الصيد بعيداً عن القاع في المياه المفتوحة لأسماك عابرة. لم يصف أي مصدر تكويني مقروء هذه التقنية بالتفصيل: محتوى عام.', 'الصيد بعيد على القاع، فوسط الما، ديال الحوت اللي كيدوز. حتى مصدر ما شرحها مزيان: هادشي كلام عام.')],
    environment: [gen('Au large, depuis un bateau, souvent sans repère visuel du fond.', 'في عرض البحر، من قارب، غالباً دون رؤية القاع.', 'بعيد فالبحر، من الفلوكة، غالباً بلا ما تشوف القاع.')],
    equipment: [gen('Arbalète longue, bouée et ligne de bouée solides, bateau de sécurité.', 'بندقية طويلة، عوامة وحبل متين، قارب سلامة.', 'فيزي طويل، بويّة وحبل قوي، فلوكة ديال السلامة.')],
    experience: [gen('Expert seulement, avec pilote de bateau.', 'للخبراء فقط، مع قائد قارب.', 'غير للخبراء، مع الريّس ديال الفلوكة.')],
    techniques: [gen('Attente en pleine eau et approche discrète des poissons de passage.', 'الانتظار في المياه المفتوحة والاقتراب بهدوء من الأسماك العابرة.', 'تسنى فوسط الما وتقرب بشوية للحوت اللي داز.')],
    conditions: [gen('Courant de surface et dérive importants ; sans repère, on perd facilement la notion de profondeur.', 'تيار سطحي وانجراف قويان؛ دون مرجع يسهل فقدان الإحساس بالعمق.', 'التيار والجرّة قويين؛ بلا علامة ساهل تنسى شحال غارق.')],
    dangers: [BLACKOUT, doc('Un gros poisson fléché peut entraîner le plongeur ; risque d\'emmêlement dans la ligne.', 'سمكة كبيرة مصابة قد تجر الغطاس؛ خطر التشابك في الحبل.', 'حوتة كبيرة مضروبة تقدر تجرّك؛ وخطر تتشبك فالحبل.', ['DAN13'], 'take action to avoid getting entangled in the line between the shaft and the speargun.'), LOOK_UP],
    species: [
      { speciesId: 'seriole', why: L('Grand poisson pélagique, entre parfois dans les baies côtières.', 'سمكة سطحية كبيرة، تدخل أحياناً الخلجان الساحلية.', 'حوتة كبيرة ديال وسط البحر، مرات كتدخل للخلجان.'), basis: 'documented', sources: ['FB_SDUM'] },
      { speciesId: 'liche', why: L('Pélagique côtière (0–50 m), y compris estuaires.', 'سطحية ساحلية (0–50 م)، بما فيها المصبات.', 'ديال وسط الما قريبة للحاشية (0–50 م)، حتى ففم الواد.'), basis: 'documented', sources: ['FB_LAMI'] },
    ],
  },
  {
    id: 'hole', icon: '🕳️', name: L('Chasse au trou', 'الصيد في الثقوب', 'الصيد فالتقب'), difficulty: 3, expertOnly: false,
    description: [doc('Aller chercher le poisson dans les trous et failles des rochers — en regardant depuis l\'entrée, jamais en y entrant.', 'البحث عن السمك في ثقوب وشقوق الصخور — بالنظر من المدخل، دون الدخول أبداً.', 'تقلب على الحوت فالتقب والشقوق ديال الصخر — تشوف من البرا، عمرك تدخل.', ['FF2', 'DAN12'], 'à trou, en allant chercher le poisson dans les trous et failles des rochers')],
    environment: [gen('Fonds rocheux avec failles et éboulis.', 'قيعان صخرية بشقوق وحجارة متساقطة.', 'قاع ديال الصخر فيه شقوق وحجر.')],
    equipment: [doc('Arbalète courte ou moyenne (75–90 cm).', 'بندقية قصيرة أو متوسطة (75–90 سم).', 'فيزي قصير ولا متوسط (75–90 سم).', ['FF2'], 'Il faut un fusil de taille moyenne (90cm) ou court (75cm)')],
    experience: [gen('Intermédiaire, avec formation. Ne jamais entrer dans une grotte ou un trou.', 'متوسط مع تكوين. لا تدخل أبداً مغارة أو ثقباً.', 'متوسط ومكوّن. عمرك تدخل لغار ولا تقبة.')],
    techniques: [gen('Se placer au-dessus ou devant le trou en tenant compte du courant, sans jamais y entrer.', 'التموضع فوق الثقب أو أمامه مع مراعاة التيار، دون الدخول أبداً.', 'وقف فوق التقبة ولا قدامها وحسب التيار، عمرك تدخل.')],
    conditions: [gen('Le ressac et la houle dans les failles peuvent plaquer le plongeur contre la roche.', 'تكسر الموج والهولة داخل الشقوق قد يضغطان الغطاس على الصخر.', 'الموج والهولة فالشقوق يقدرو يلصقوك مع الصخر.')],
    dangers: [NO_OVERHEAD, BLACKOUT, BUDDY],
    species: [
      { speciesId: 'merou', why: L('Fonds rocheux, 8–300 m (souvent jusqu\'à 50 m).', 'قيعان صخرية، 8–300 م (غالباً حتى 50 م).', 'الصخر، 8–300 م (غالباً حتى 50 م).'), basis: 'documented', sources: ['FB_EMAR'] },
    ],
  },
  {
    id: 'reef_hunting', icon: '🐠', name: L('Chasse sur récif (affût et approche)', 'الصيد على الشعاب (الترصد والاقتراب)', 'الصيد فالصخر (التربص والتقرب)'), difficulty: 3, expertOnly: false,
    description: [doc('Agachon (affût au fond) et indienne (approche lente) autour du récif.', 'الترصد في القاع (أغاشون) والاقتراب البطيء (إنديان) حول الشعاب.', 'التربص فالقاع (أگاشون) والتقرب بشوية (إنديان) داير بالصخر.', ['FF2'], 'à l\'agachon, qui revient à se mettre à l\'affût au fond en s\'aidant du relief et des algues pour se camoufler')],
    environment: [gen('Récifs et herbiers, eau assez claire pour voir venir le poisson.', 'شعاب وأعشاب بحرية، ماء صافٍ بما يكفي لرؤية السمك.', 'صخر وحشيش البحر، والما صافي باش تشوف الحوت جاي.')],
    equipment: [doc('Arbalète de 100–120 cm pour l\'agachon.', 'بندقية 100–120 سم للترصد.', 'فيزي 100–120 سم للتربص.', ['FF2'], 'Pour une pêche à l\'agachon, on utilisera une arbalète entre 100 et 120cm')],
    experience: [gen('Intermédiaire : maîtrise du canard silencieux et de l\'immobilité au fond.', 'متوسط: إتقان الغطسة الهادئة والسكون في القاع.', 'متوسط: كتعرف تغطس بلا صداع وتبقى ساكن فالقاع.')],
    techniques: [doc('Rester immobile, attention aux mouvements des palmes.', 'ابقَ ساكناً وانتبه لحركة الزعانف.', 'بقى ساكن ورد البال لحركة الپالم.', ['FF2'], 'Attention aux mouvements des palmes')],
    conditions: [doc('L\'indienne demande une mer belle ou peu agitée et une bonne visibilité.', 'الإنديان تتطلب بحراً هادئاً أو قليل الاضطراب ورؤية جيدة.', 'الإنديان خاصها بحر هادي ولا شوية والما صافي.', ['FF3'], 'les conditions sont une mer belle ou peu agitée «sans houle» avec une bonne visibilité')],
    dangers: [BLACKOUT, BUDDY, LOOK_UP],
    species: [
      { speciesId: 'sar', why: L('Récifs rocheux et herbiers.', 'الشعاب الصخرية والأعشاب البحرية.', 'الصخر وحشيش البحر.'), basis: 'documented', sources: ['FB_DSAR'] },
      { speciesId: 'pagre', why: L('Fonds de roche ou de débris.', 'قيعان صخرية أو حطامية.', 'قاع الصخر ولا الحطام.'), basis: 'documented', sources: ['FB_PPAG'] },
    ],
  },
  {
    id: 'boat', icon: '🚤', name: L('Chasse depuis un bateau', 'الصيد من القارب', 'الصيد من الفلوكة'), difficulty: 4, expertOnly: false,
    description: [doc('À la dérive : se faire déposer, surveiller et récupérer par un coéquipier resté à bord.', 'بالانجراف: يُنزلك زميل بقي على متن القارب ويراقبك ويستعيدك.', 'بالجرّة: صاحبك اللي بقى فالفلوكة كينزلك، كيراقبك وكيجمعك.', ['FF2'], 'à la dérive... se faisant déposer, surveiller et récupérer par un coéquipier resté à bord d\'un bateau')],
    environment: [gen('Sites éloignés du bord : têtes de roche au large, épaves (sans y entrer).', 'مواقع بعيدة عن الساحل: صخور في عرض البحر، حطام سفن (دون دخوله).', 'بلايص بعيدة: صخر فوسط البحر، بواطو غارقين (بلا ما تدخل ليهم).')],
    equipment: [gen('Bateau avec pilote qui reste à bord, pavillon, bouée pour chaque chasseur, gilet et moyen d\'appel.', 'قارب بقائد يبقى على متنه، علم، عوامة لكل صياد، سترة نجاة ووسيلة اتصال.', 'فلوكة والريّس باقي فيها، علم، بويّة لكل صياد، جيلي ووسيلة باش تعيط.')],
    experience: [gen('Intermédiaire à confirmé ; le pilote connaît les règles de navigation.', 'متوسط إلى متمكن؛ القائد يعرف قواعد الملاحة.', 'متوسط ولا عارف مزيان؛ الريّس كيعرف قوانين البحر.')],
    techniques: [gen('Dérive, coulée sur têtes de roche, chasse autour des épaves (de l\'extérieur).', 'الانجراف، النزول المباشر على الصخور، الصيد حول الحطام (من الخارج).', 'الجرّة، الهبطة على الصخر، الصيد داير بالبواطو الغارقين (من البرا).')],
    conditions: [gen('Vent et vagues compliquent la récupération des plongeurs ; une dégradation rapide impose de rentrer.', 'الريح والموج يصعّبان استعادة الغطاسين؛ أي تدهور سريع يفرض العودة.', 'الريح والموج كيصعّبو جمع الغطاسة؛ إلا تبدل الجو بالزربة خاصكم ترجعو.')],
    dangers: [LOOK_UP, FLAG, BLACKOUT, UNLOADED],
    species: [
      { speciesId: 'seriole', why: L('Récifs profonds côté large.', 'شعاب عميقة جهة البحر.', 'صخر غارق جهة البحر.'), basis: 'documented', sources: ['FB_SDUM'] },
      { speciesId: 'pagre', why: L('Fonds de roche au large (souvent 10–80 m).', 'قيعان صخرية في العرض (غالباً 10–80 م).', 'صخر بعيد (غالباً 10–80 م).'), basis: 'documented', sources: ['FB_PPAG'] },
    ],
  },
];

function LANYARD_HINT(): GuidePoint {
  return doc('Longe (lanyard) sur un câble conseillée quand la visibilité est faible.', 'يُنصح بحبل الأمان على حبل عمودي عندما تكون الرؤية ضعيفة.', 'مزيان الحبل ديال الأمان مع الحبل ملي الما ماشي صافي.', ['DAN4'], 'It is a safe practice for all participants to use a lanyard attached to the vertical line when visibility is poor.');
}

/** Notes « chasse » par espèce (FishBase) ; la saison et le reste sont dans la fiche espèce (sourcée). */
export const SPEAR_SPECIES: SpearSpeciesNote[] = [
  { speciesId: 'sar', points: [doc('0–50 m ; récifs rocheux côtiers et herbiers de posidonie ; fréquente la zone de ressac, surtout à l\'aube.', '0–50 م؛ شعاب صخرية ساحلية وأعشاب البوزيدونيا؛ يرتاد منطقة تكسر الموج خاصة عند الفجر.', '0–50 م؛ الصخر قريب للحاشية وحشيش البحر؛ كيدور فين كيتكسر الموج، خصوصاً مع الفجر.', ['FB_DSAR'], 'depth range 0 - 50 m … Inhabits coastal rocky reef areas and Posidonia oceanica beds... frequents the surf zone, primarily at dawn')], protection: [] },
  { speciesId: 'loup', points: [doc('10–100 m ; plus commun en eaux peu profondes, estuaires et lagunes.', '10–100 م؛ أكثر شيوعاً في المياه الضحلة والمصبات والبحيرات.', '10–100 م؛ كيكثر فالما اللي ماشي غارق، فم الواد والمرجات.', ['FB_DLAB'], 'depth range 10 - 100 m … more common in shallow waters... estuaries, lagoons')], protection: [] },
  { speciesId: 'merou', points: [doc('8–300 m (souvent jusqu\'à 50 m) ; adultes sur fonds rocheux, solitaires et territoriaux ; hermaphrodite (femelle puis mâle).', '8–300 م (غالباً حتى 50 م)؛ البالغون على القيعان الصخرية، منفردون؛ خنثى (أنثى ثم ذكر).', '8–300 م (غالباً حتى 50 م)؛ الكبار فالصخر، بوحدهم؛ كيبدا أنثى ومن بعد كيولي ذكر.', ['FB_EMAR'], 'depth range 8 - 300 m, usually ? - 50 m … Adults prefer rocky bottoms, are solitary and territorial... protogynous hermaphrodite')],
    protection: [gen('Statut de protection au Maroc non vérifié par Lmaria : renseignez-vous avant toute capture.', 'وضع الحماية في المغرب لم تتحقق منه لماريا: استعلم قبل أي صيد.', 'لماريا ما تأكداتش من الحماية ديالو فالمغرب: سوّل قبل ما تصيدو.')] },
  { speciesId: 'seriole', points: [doc('1–385 m (souvent 18–72 m) ; adultes sur récifs profonds côté large, entrent parfois dans les baies.', '1–385 م (غالباً 18–72 م)؛ البالغون على شعاب عميقة، يدخلون أحياناً الخلجان.', '1–385 م (غالباً 18–72 م)؛ الكبار فالصخر الغارق، مرات كيدخلو للخلجان.', ['FB_SDUM'], 'depth range 1 - 385 m, usually 18 - 72 m … Adults found in deep seaward reefs; occasionally entering coastal bays')], protection: [] },
  { speciesId: 'liche', points: [doc('Pélagique côtière, 0–50 m, y compris estuaires.', 'سطحية ساحلية، 0–50 م، بما فيها المصبات.', 'ديال وسط الما قريبة للحاشية، 0–50 م، حتى ففم الواد.', ['FB_LAMI'], 'pelagic-neritic ; depth range 0 - 50 m … coastal waters including estuaries')], protection: [] },
  { speciesId: 'pagre', points: [doc('0–250 m (souvent 10–80 m) ; fonds de roche, de débris ou de sable.', '0–250 م (غالباً 10–80 م)؛ قيعان صخرية أو حطامية أو رملية.', '0–250 م (غالباً 10–80 م)؛ قاع الصخر ولا الحطام ولا الرملة.', ['FB_PPAG'], 'depth range 0 - 250 m, usually 10 - 80 m')], protection: [] },
  { speciesId: 'mulet', points: [doc('Souvent 0–10 m ; en bancs au-dessus du sable ou de la vase.', 'غالباً 0–10 م؛ في أسراب فوق الرمل أو الطين.', 'غالباً 0–10 م؛ جماعات فوق الرملة ولا الغيس.', ['FB_MCEP'], 'usually 0 - 10 m … schools over sand or mud bottom')], protection: [] },
];

/** Comment chaque condition joue (conseil général, sauf mention). Ne change jamais le niveau de sécurité. */
export const CONDITION_EXPLAINERS: ConditionExplainer[] = [
  { param: 'waves', icon: '🌊', basis: 'general', sources: [], text: L('Vagues et houle : entrée/sortie dangereuses, ressac contre les roches, fatigue en surface. Une longue période (houle puissante) est dangereuse même si la mer paraît calme.', 'الأمواج والهولة: دخول وخروج خطيران، ارتطام بالصخور، تعب في السطح. الفترة الطويلة (هولة قوية) خطيرة حتى لو بدا البحر هادئاً.', 'الموج والهولة: الدخول والخروج خطيرين، الموج كيضربك مع الصخر، عيا فالفوق. الهولة الطويلة خطيرة حتى إلا بان البحر هادي.') },
  { param: 'wind', icon: '💨', basis: 'general', sources: [], text: L('Vent : clapot, dérive de la bouée et du plongeur, retour plus difficile ; un vent de terre peut pousser au large.', 'الريح: تموج سطحي، انجراف العوامة والغطاس، عودة أصعب؛ ريح البر قد تدفع نحو العرض.', 'الريح: الما كيتحرك، البويّة وانت كتجرّو، الرجوع صعيب؛ ريح البر تقدر تدّيك للبحر.') },
  { param: 'current', icon: '↗️', basis: 'general', sources: [], text: L('Courant : épuise et éloigne du point de sortie. Seul le courant de surface est estimé par le modèle ; le courant sous l\'eau est inconnu.', 'التيار: يُنهك ويبعدك عن نقطة الخروج. النموذج يقدّر التيار السطحي فقط؛ التيار تحت الماء غير معروف.', 'التيار: كيعيّي وكيبعدك على فين غادي تخرج. النموذج كيقدّر غير التيار ديال الفوق؛ اللي تحت ما معروفش.') },
  { param: 'clarity', icon: '👁', basis: 'general', sources: [], text: L('Clarté de l\'eau : en eau trouble on perd de vue son binôme et on identifie mal le poisson ; ne pas tirer sans voir clairement. L\'indice Lmaria est une estimation calculée, à vérifier sur place.', 'صفاء الماء: في الماء العكر تفقد رؤية رفيقك وتخطئ في التعرف على السمك؛ لا تطلق دون رؤية واضحة. مؤشر لماريا تقدير محسوب يجب التحقق منه في المكان.', 'صفاء الما: فالما المضبّب كتضيّع صاحبك وما كتعرفش الحوت مزيان؛ ما تضربش حتى تشوف مزيان. المؤشر ديال لماريا تقدير، تأكد منو فالبلاصة.') },
  { param: 'water_temp', icon: '🌡️', basis: 'documented', sources: ['DAN11'], quote: 'Even the slightest chill when freediving can cause your oxygen consumption to skyrocket. … Being cold may make your muscles tighten up and precipitate shivering, which can make equalizing harder.', text: L('Température : le froid augmente la consommation d\'oxygène et gêne l\'équilibrage ; adapter la combinaison.', 'الحرارة: البرد يرفع استهلاك الأكسجين ويصعّب الموازنة؛ اختر البدلة المناسبة.', 'السخانة: البرد كيزيد فالأوكسجين اللي كتستهلك وكيصعّب تعادل الضغط؛ ختار كومبيناسيون مناسبة.') },
  { param: 'weather', icon: '⛈️', basis: 'general', sources: [], text: L('Météo : orage = sortir de l\'eau. Un ciel bleu ne veut pas dire mer sûre : la houle vient souvent de loin.', 'الطقس: العاصفة الرعدية = اخرج من الماء. السماء الزرقاء لا تعني بحراً آمناً: الهولة تأتي غالباً من بعيد.', 'الجو: الرعد = خرج من الما. السما زرقا ماشي معناها البحر آمن: الهولة غالباً كتجي من بعيد.') },
];
