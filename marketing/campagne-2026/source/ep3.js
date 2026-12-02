// Épisode 3 — Mauvais appât, mauvais montage. Pas de voix : bulles et légendes darija + français.
// Écrans réels (2/12/2026) : fiche espèce « الدنيس » (dorade royale) et guide surfcasting (montages « à valider »).
// Le « guide malin » (espèce + technique + matériel -> appât, hameçon, fil) N'EXISTE PAS : il est montré comme
// CONCEPT, avec le bandeau « فكرة جاية / Bientôt » et des résultats masqués (aucune recommandation inventée).
// Les appâts partagés par la communauté (Mesayed > saison) ne sont pas montrés : aucune donnée publiée à ce jour.
/* global W, H, PAL, clamp, ease, lerp, live, sky, clouds, sea, sand, sun, bubble, caption, endCard, demo, siHamid, simo, fish */
(() => {
  const FEET = 1720, SC = 1.25;
  const char = (fn, x, o) => `<g transform="translate(${x} ${FEET}) scale(${SC})">${fn(o)}</g>`;
  const beach = (t) => sky('#7FD3F0', '#D9F4FA') + sun(860, 250) + clouds(t, '#fff', 20) + sea(t, 1060, 22, ['#1673B8', '#0E3B6E', '#0B2E57']) + sand(1560);
  const under = (t) => `<defs><linearGradient id="uw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FC1C9"/><stop offset=".45" stop-color="#1673B8"/><stop offset="1" stop-color="#0B2E57"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#uw)"/><path d="M0 1650 Q540 1560 ${W} 1650 V${H} H0 Z" fill="#D8C08A"/>
    ${[120, 330, 860, 980].map((x, k) => `<path d="M${x} 1660 q${30 * Math.sin(t * 1.5 + k)} -120 0 -240 q${-30 * Math.sin(t * 1.5 + k)} -120 0 -240" stroke="#2E8B57" stroke-width="22" fill="none" stroke-linecap="round"/>`).join('')}`;
  // énorme appât (comique) au bout de la ligne
  const bigBait = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -400 V-40" stroke="#fff" stroke-width="3"/>
    <path d="M0 -40 v40 q0 40 -40 40 q-30 0 -30 -26" stroke="#9CA3AF" stroke-width="10" fill="none"/>
    <ellipse cx="-10" cy="40" rx="150" ry="70" fill="#9CA3AF" stroke="${PAL.ink}" stroke-width="5"/><path d="M130 40 l70 -50 v100 z" fill="#9CA3AF" stroke="${PAL.ink}" stroke-width="5"/>
    <circle cx="-110" cy="24" r="14" fill="#fff" stroke="${PAL.ink}" stroke-width="3"/><circle cx="-112" cy="24" r="6" fill="${PAL.ink}"/></g>`;
  const smallBait = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 -400 V-40" stroke="#fff" stroke-width="3"/><path d="M0 -40 v40 q0 34 -30 34 q-24 0 -24 -22" stroke="#9CA3AF" stroke-width="8" fill="none"/><path d="M-6 0 q20 10 0 24 q-22 10 -6 26" stroke="#C2410C" stroke-width="14" fill="none" stroke-linecap="round"/></g>`;
  const fishAt = (kind, x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})">${fish(kind, o)}</g>`;
  const phoneIn = (x, y) => `<g transform="translate(${x} ${y}) rotate(10)"><rect x="-26" y="-46" width="52" height="92" rx="10" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="4"/><rect x="-19" y="-38" width="38" height="70" rx="5" fill="${PAL.turquoise}"/></g>`;

  // Écran CONCEPT (dessiné, pas une capture) : sélection puis résultats masqués « قريبا ».
  function concept(t, lt) {
    const fields = [['الحوتة', 'Poisson', 'الدنيس'], ['الطريقة', 'Technique', 'السيرفكاستينغ'], ['البلاصة', 'Lieu', 'رملة'], ['المعدات', 'Matériel', 'قصبة ديالي']];
    const res = [['الطعم', 'Appât'], ['الصنارة', 'Hameçon'], ['الخيط والبطانة', 'Fil et bas de ligne'], ['المونطاج', 'Montage'], ['نصايح', 'Conseils']];
    const x0 = 190, y0 = 230, w = 700;
    let s = `<rect x="${x0}" y="${y0 - 80}" width="${w}" height="1400" rx="86" fill="#0B1B24"/><rect x="${x0 + 22}" y="${y0 - 58}" width="${w - 44}" height="1356" rx="66" fill="#F3F7F9"/>
      <rect x="${x0 + 22}" y="${y0 - 58}" width="${w - 44}" height="150" rx="66" fill="${PAL.orange}"/>
      <text x="${W / 2}" y="${y0 + 10}" text-anchor="middle" font-size="50" font-weight="900" fill="#fff" direction="rtl">فكرة جاية — قريبا</text>
      <text x="${W / 2}" y="${y0 + 62}" text-anchor="middle" font-size="32" fill="#fff" direction="ltr">CONCEPT · Bientôt · pas encore dans l'app</text>`;
    fields.forEach(([ar, fr, v], i) => {
      const y = y0 + 150 + i * 120, p = clamp((lt - .3 - i * .45) / .4);
      s += `<rect x="${x0 + 60}" y="${y}" width="${w - 120}" height="96" rx="24" fill="#fff" stroke="${PAL.ocean}" stroke-width="4"/>
        <text x="${x0 + w - 85}" y="${y + 44}" text-anchor="end" font-size="34" font-weight="800" fill="${PAL.navy}">${ar}</text>
        <text x="${x0 + w - 85}" y="${y + 80}" text-anchor="end" font-size="24" fill="${PAL.ocean}" direction="ltr">${fr}</text>
        <text x="${x0 + 90}" y="${y + 60}" font-size="36" font-weight="800" fill="${PAL.orange}" opacity="${p}">▾ ${v}</text>`;
    });
    res.forEach(([ar, fr], i) => {
      const y = y0 + 660 + i * 100, p = clamp((lt - 2.4 - i * .3) / .4);
      s += `<g opacity="${p}"><text x="${x0 + w - 85}" y="${y + 40}" text-anchor="end" font-size="32" font-weight="800" fill="${PAL.navy}">${ar}</text>
        <text x="${x0 + w - 85}" y="${y + 72}" text-anchor="end" font-size="22" fill="${PAL.ocean}" direction="ltr">${fr}</text>
        <rect x="${x0 + 70}" y="${y + 14}" width="300" height="34" rx="17" fill="#D9E3EA"/><text x="${x0 + 220}" y="${y + 41}" text-anchor="middle" font-size="24" fill="#7A8A99">قريبا · bientôt</text></g>`;
    });
    return s;
  }

  const L = {
    s1: ['هاد الطعم غادي يجيب ليا الدوراد!', 'Avec cet appât je vais prendre la dorade !'],
    f2: ['شوف هاد الطعم! 😂', 'Regarde-moi cet appât ! 😂'],
    s3: ['كل حوتة عندها الطريقة ديالها.', "Chaque poisson a sa façon d'être pêché."],
    c5: ['وقريبا: دليل ذكي كيقترح عليك الطعم، الصنارة والخيط.', 'Bientôt : un guide malin qui proposera appât, hameçon et fil.'],
    f6: ['ولّا كيفهم هادا!', 'Il commence à comprendre, celui-là !'],
  };
  const STEPS = [
    { shot: 'species-dorade', y: 60, hl: { x: 10, y: 80, w: 370, h: 380 }, d: 4.4, ar: 'كل حوتة عندها الفيشة ديالها', fr: 'Chaque poisson a sa fiche' },
    { shot: 'species-dorade', y: 990, hl: { x: 10, y: 1010, w: 370, h: 330 }, d: 4.6, ar: 'فين كتعيش، شنو كتاكل، والتقنيات', fr: 'Habitat, alimentation et techniques' },
    { shot: 'species-dorade', y: 1320, hl: { x: 10, y: 1340, w: 370, h: 560 }, d: 4.6, ar: 'المونطاجات المناسبة — خاصها تأكيد', fr: 'Montages adaptés — à valider' },
    { shot: 'guide-surfcasting', y: 530, hl: { x: 10, y: 555, w: 370, h: 690 }, d: 4.6, ar: 'المونطاج مشروح بالرسم', fr: 'Montages expliqués en schéma' },
    { shot: 'guide-surfcasting', y: 1240, hl: { x: 10, y: 1260, w: 370, h: 660 }, d: 4.6, ar: 'إمتى كيتستعمل وشنو خاصو', fr: "Quand l'utiliser et avec quel matériel" },
  ];
  const S1 = 6.4, S2 = S1 + 3.4, S3 = S2 + 4, DEMO1 = S3 + STEPS.reduce((a, s) => a + s.d, 0), C1 = DEMO1 + 8, E0 = C1 + 5.4, E1 = E0 + 4.4;

  const scenes = [
    { start: 0, end: S1, draw: (t, lt) => {
      const sl = live(t, lt > 1 && lt < 6.2, 1);
      return { svg: beach(t) + char(simo, 640, { armR: 120, ...sl, mouth: sl.mouth || 'grin', look: 1, rod: false }) +
        bigBait(640 + 82 * SC + 150, FEET - 760 + Math.sin(t * 3) * 10, .9) +
        bubble(540, 420, ...L.s1, (lt - 1) / 1, 120, 1000) };
    } },
    { start: S1, end: S2, draw: (t, lt) => {
      const m = Math.floor(t * 8) % 2 ? 'open' : null;
      return { svg: under(t) + bigBait(560, 900, 1.2) +
        fishAt('dorade', 280 + Math.sin(t * 4) * 10, 1300, 1.4, { mouth: m || 'open' }) +
        fishAt('loup', 820, 1180 + Math.sin(t * 5) * 14, 1.2, { flip: true, mouth: 'open', blink: .8 }) +
        bubble(540, 330, ...L.f2, (lt - .3) / 1, -230) };
    } },
    { start: S2, end: S3, noFade: true, draw: (t, lt) => {
      const ang = lt < 1.6 ? 20 + Math.sin(t * 10) * 8 : lerp(20, 140, ease((lt - 1.6) / .5)), open = clamp((lt - 3) / .9);
      const hx = 300, h = { x: hx + 204 * SC, y: FEET - 590 * SC };
      return { svg: beach(t) + char(simo, 760, { armR: 20, ...live(t, false, 1), mouth: 'flat', look: -1, rod: false }) +
        char(siHamid, hx, { armR: ang, phone: lt > 1.6, ...live(t, lt > .3 && lt < 3, 0), look: 1 }) +
        bubble(540, 420, ...L.s3, (lt - .3) / 1, -240),
        phone: open > 0 ? { shot: 'species-dorade', y: 60, prevShot: 'species-dorade', prevY: 60, mix: 1, open, ox: h.x, oy: h.y } : null };
    } },
    { start: S3, end: DEMO1, noFade: true, draw: (t, lt) => {
      const d = demo(STEPS, lt);
      const bg = sky(PAL.navy, PAL.ocean) + Array.from({ length: 12 }, (_, i) =>
        `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('');
      return { svg: bg, phone: d.phone, caption: d.caption };
    } },
    { start: DEMO1, end: C1, draw: (t, lt) => ({
      svg: sky(PAL.navy, PAL.ocean) + concept(t, lt),
      caption: caption(...L.c5, (lt - .3) / 1),
    }) },
    { start: C1, end: E0, draw: (t, lt) => ({
      svg: under(t) + smallBait(600, 1000) +
        fishAt('dorade', 300 + Math.sin(t * 2) * 10, 1250, 1.4, { blink: live(t, false, 3).blink, mouth: lt > .4 && Math.floor(t * 8) % 2 ? 'open' : null }) +
        bubble(540, 420, ...L.f6, (lt - .4) / 1, -230),
    }) },
    { start: E0, end: E1, brand: false, draw: (t, lt) => ({ svg: endCard(lt, ['الدليل الذكي: فكرة جاية، ماشي موجود دابا.', 'Guide malin : concept à venir, pas encore disponible.']), brand: false }) },
  ];

  const subs = [
    [1, 6.3, ...L.s1], [S1 + .3, S2 - .1, ...L.f2], [S2 + .3, S3 - .1, ...L.s3],
    ...(() => { let a = S3; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [DEMO1 + .3, C1 - .1, ...L.c5], [C1 + .4, E0 - .2, ...L.f6],
    [E0 + .6, E1, 'لمارية، البحر ساهل. الدليل الذكي فكرة جاية.', 'Lmaria, la mer en toute simplicité. Guide malin : concept à venir.'],
  ];
  window.EP = { id: 3, slug: 'ep3-appat-montage', title: ['الطعم والمونطاج', 'Mauvais appât, mauvais montage'], duration: E1, scenes, subs,
    shots: ['species-dorade', 'guide-surfcasting'], thumbAt: 3.5 };
})();
