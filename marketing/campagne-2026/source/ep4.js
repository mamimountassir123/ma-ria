// Épisode 4 — La mer est trop forte (sécurité). Pas de voix : bulles et légendes darija + français.
// Écrans réels : risque ouvert (why), accueil (home). Captures du 2/12/2026, Mohammedia, pêche aux rochers :
// l'app affichait « خطير » (orange) → dans l'app, orange et rouge = sortie déconseillée.
/* global W, H, PAL, clamp, ease, lerp, live, walkBob, sky, clouds, sea, wind, splash, rocks, bubble, caption, endCard, demo, siHamid, simo */
(() => {
  const FEET = 1720, SC = 1.25;
  const storm = (t) => sky('#5B7A99', '#B4C8D8') + clouds(t, '#E5ECF2', 60, .95) + sea(t, 1050, 60, ['#2B6CA3', '#1C4E7E', '#123A63']) +
    splash(t, Math.floor(t / 3.1) * 3.1 + .2, 900, 1330, .8) + wind(t, 10, 1.2) + rocks(1760);
  const char = (fn, x, o) => `<g transform="translate(${x} ${FEET}) scale(${SC})">${fn(o)}</g>`;
  const drops = (t, x) => Array.from({ length: 14 }, (_, i) => {
    const yy = (FEET - 650 + ((i * 97 + t * 420) % 640)), xx = x - 100 + (i * 53) % 200;
    return `<path d="M${xx} ${yy} q8 14 0 22 q-8 -8 0 -22z" fill="#9EDCF0" stroke="#1B2B3A" stroke-width="2"/>`;
  }).join('') + `<ellipse cx="${x}" cy="${FEET + 10}" rx="160" ry="22" fill="#7FC6E8" opacity=".7"/>`;

  const L = {
    s1: ['اليوم الحوت كثير، يالاه!', "Il y a du poisson aujourd'hui, allez !"],
    s2: ['واش باقي باغي تصيد؟ شوف البحر آ خويا!', 'Tu veux encore pêcher ? Regarde la mer, mon frère !'],
    s3: ['حتى هي كتقولي لا!', 'Même elle me dit non !'],
    s4: ['قبل ما تخرج، شوف لمارية!', 'Avant de sortir, regarde Lmaria !'],
    s6: ['البحر ما غاديش يهرب.', 'La mer ne va pas s’enfuir.'],
  };
  const STEPS = [
    { shot: 'why', y: 170, hl: { x: 16, y: 190, w: 358, h: 305 }, d: 4.6, ar: 'شوف لون الخطر والسبب ديالو', fr: 'La couleur du risque, et pourquoi' },
    { shot: 'why', y: 170, hl: { x: 16, y: 192, w: 358, h: 46 }, d: 3.8, ar: 'برتقالي ولا أحمر: ما تخرجش', fr: 'Orange ou rouge : on ne sort pas' },
    { shot: 'why', y: 470, hl: { x: 16, y: 505, w: 358, h: 102 }, d: 4.0, ar: 'الموج، الريح والهبات', fr: 'Vagues, vent et rafales' },
    { shot: 'why', y: 690, hl: { x: 16, y: 960, w: 358, h: 128 }, d: 4.2, ar: 'المدة ومنين جاي الموج، ساعة بساعة', fr: 'Période et direction des vagues, heure par heure' },
    { shot: 'home', y: 1130, hl: { x: 16, y: 1150, w: 358, h: 470 }, d: 4.2, ar: 'المد والجزر: طالع ولا هابط، وإمتى', fr: 'La marée : montante ou descendante, et quand' },
    { shot: 'home', y: 2990, hl: { x: 16, y: 3055, w: 358, h: 480 }, d: 4.4, ar: 'قبل ما تخرج من الدار، شوف الأيام الجاية', fr: 'Avant de partir, regardez les jours suivants' },
  ];
  const DEMO0 = 17.6, DEMO1 = DEMO0 + STEPS.reduce((a, s) => a + s.d, 0);
  const CAFE0 = DEMO1, CAFE1 = CAFE0 + 5, END1 = CAFE1 + 4.2;

  const scenes = [
    { start: 0, end: 6.5, draw: (t, lt) => {
      const sx = lerp(1250, 720, ease(lt / 2.2)), moving = lt < 2.2;
      const lv = live(t, lt > 1.3 && lt < 6.2, 1);
      return { svg: storm(t) + char(simo, sx, { armR: 30, ...lv, mouth: lv.mouth || 'grin', bob: walkBob(t, moving) }) +
        bubble(540, 420, ...L.s1, (lt - 1.2) / 1, 180) };
    } },
    { start: 6.5, end: 11.5, draw: (t, lt) => {
      const hx = lerp(-250, 330, ease(lt / 1.8)), moving = lt < 1.8;
      const hl = live(t, lt > .5, 0), sl = live(t, false, 1);
      return { svg: storm(t) + char(simo, 720, { armR: 30, ...sl, mouth: 'o', look: -1 }) +
        char(siHamid, hx, { armR: moving ? 20 : lerp(20, 82, ease((lt - 1.8) / .5)), phone: false, ...hl, look: 1, bob: walkBob(t, moving) }) +
        bubble(540, 420, ...L.s2, (lt - .5) / 1, -210, 1000) };
    } },
    { start: 11.5, end: 15.2, draw: (t, lt) => {
      const wet = lt > 1.1, sl = live(t, lt > 1.6, 1), hl = live(t, false, 0);
      return { svg: storm(t) + char(siHamid, 330, { armR: 20, phone: false, ...hl, mouth: wet ? 'grin' : 'o', look: 1 }) +
        char(simo, 720, { armR: wet ? 10 : 30, armL: wet ? 60 : 0, ...sl, mouth: sl.mouth || 'flat', look: -.5, rod: !wet }) +
        (wet ? drops(t, 720) : '') + splash(t, 11.9, 760, 1250, 1.7, 1.4) +
        bubble(540, 420, ...L.s3, (lt - 1.6) / 1, 180) };
    } },
    { start: 15.2, end: DEMO0, noFade: true, draw: (t, lt) => {
      const hl = live(t, lt < 1.6, 0);
      const open = clamp((lt - 1.5) / .9);
      return { svg: storm(t) + char(simo, 720, { armR: 10, ...live(t, false, 1), mouth: 'smile', look: -1, rod: false }) + drops(t, 720) +
        char(siHamid, 330, { armR: lerp(20, 140, ease(lt / .6)), ...hl, look: 1 }) +
        bubble(540, 420, ...L.s4, (lt - .1) / 1, -210),
        phone: open > 0 ? { shot: 'why', y: 170, prevShot: 'why', prevY: 170, mix: 1, open, ox: 330 + 204 * SC, oy: FEET - 590 * SC } : null };
    } },
    { start: DEMO0, end: DEMO1, noFade: true, draw: (t, lt) => {
      const d = demo(STEPS, lt);
      const bg = sky(PAL.navy, PAL.ocean) + Array.from({ length: 12 }, (_, i) =>
        `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('');
      return { svg: bg, phone: d.phone, caption: d.caption };
    } },
    { start: CAFE0, end: CAFE1, draw: (t, lt) => {
      const hl = live(t, lt > .4 && lt < 4.6, 0), sl = live(t, false, 1);
      const steam = (x) => [0, 1, 2].map((k) => `<path d="M${x + k * 14 - 14} ${1330 - ((t * 60 + k * 30) % 90)} q12 -20 0 -40" stroke="#fff" stroke-width="6" fill="none" opacity=".6"/>`).join('');
      const glass = (x) => `<g transform="translate(${x} 1445)"><path d="M-34 -90 L34 -90 L26 0 L-26 0 Z" fill="#E9B96E" stroke="${PAL.ink}" stroke-width="4" opacity=".95"/><rect x="-34" y="-96" width="68" height="14" rx="6" fill="#fff" opacity=".7"/></g>`;
      return { svg: `<rect width="${W}" height="${H}" fill="#F4E3C3"/>
          <rect x="90" y="220" width="900" height="620" rx="30" fill="#7FB6D9" stroke="#8A5A2B" stroke-width="22"/>
          <g transform="translate(0 0)"><clipPath id="win"><rect x="101" y="231" width="878" height="598" rx="20"/></clipPath><g clip-path="url(#win)">${sky('#5B7A99', '#B4C8D8').replace(/<rect[^>]*url\(#sky\)[^>]*\/>/, '<rect x="0" y="0" width="1080" height="900" fill="url(#sky)"/>')}${sea(t, 560, 40, ['#2B6CA3', '#1C4E7E'])}</g></g>
          <path d="M540 220 V840 M90 530 H990" stroke="#8A5A2B" stroke-width="16"/>
          <g transform="translate(330 1860) scale(1.25)">${siHamid({ armR: 70, phone: false, ...hl, look: 1 })}</g>
          <g transform="translate(750 1860) scale(1.25)">${simo({ armR: 60, rod: false, ...sl, mouth: 'grin', look: -1 })}</g>
          <rect x="40" y="1440" width="1000" height="70" rx="22" fill="#8A5A2B"/><rect x="40" y="1500" width="1000" height="420" fill="#A8743F"/><path d="M40 1600 H1040 M40 1720 H1040" stroke="#8A5A2B" stroke-width="8"/>
          ${glass(430)}${glass(650)}${steam(430)}${steam(650)}
          <g transform="translate(540 1445)"><ellipse cx="0" cy="0" rx="110" ry="22" fill="#C0C0C0"/><path d="M-60 -10 Q0 -130 60 -10 Z" fill="#D9D9D9" stroke="${PAL.ink}" stroke-width="4"/><path d="M60 -50 q50 -10 60 -40" stroke="#BDBDBD" stroke-width="10" fill="none"/></g>
          ${bubble(540, 420, ...L.s6, (lt - .4) / 1, -210)}` };
    } },
    { start: CAFE1, end: END1, brand: false, draw: (t, lt) => ({ svg: endCard(lt, ['حساب ديال لمارية، ماشي تحذير رسمي.', 'Calcul Lmaria, pas un avertissement officiel.']), brand: false }) },
  ];

  const subs = [
    [1.2, 6.4, ...L.s1], [7.0, 11.4, ...L.s2], [13.1, 15.1, ...L.s3], [15.3, 17.5, ...L.s4],
    ...(() => { let a = DEMO0; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [CAFE0 + .4, CAFE1 - .2, ...L.s6],
    [CAFE1 + .6, END1, 'لمارية، البحر ساهل. حساب ديال لمارية، ماشي تحذير رسمي.', 'Lmaria, la mer en toute simplicité. Calcul Lmaria, pas un avertissement officiel.'],
  ];
  window.EP = { id: 4, slug: 'ep4-mer-trop-forte', title: ['واش باقي باغي تصيد؟', 'La mer est trop forte'], duration: END1, scenes, subs, shots: ['why', 'home'], thumbAt: 12.6 };
})();
