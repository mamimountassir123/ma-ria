// Épisode 1 — Surfcasting ou spinning ? Pas de voix : bulles et légendes darija + français.
// Écrans réels (2/12/2026, Mohammedia) : heure par heure (hourly), accueil (home), onglet pêche réglé sur
// surfcasting (risque faible, vert) puis pêche du bord (modéré, jaune). Aucune technique présentée comme meilleure.
/* global W, H, PAL, clamp, ease, lerp, live, walkBob, sky, clouds, sea, wind, sand, sun, bubble, endCard, demo, siHamid, simo */
(() => {
  const FEET = 1720, SC = 1.25;
  const beach = (t, w = 1) => sky('#7FD3F0', '#D9F4FA') + sun(860, 260) + clouds(t, '#fff', 25) +
    sea(t, 1080, 28, ['#1673B8', '#0E3B6E', '#0B2E57']) + sand(1560) + wind(t, 8, w);
  const char = (fn, x, o) => `<g transform="translate(${x} ${FEET}) scale(${SC})">${fn(o)}</g>`;
  // support de surfcasting (trépied) avec deux longues cannes vers la mer
  const rodPod = (x) => `<g transform="translate(${x} ${FEET})">
    <path d="M-60 0 L0 -260 L60 0 M0 -260 L0 0" stroke="#6B7280" stroke-width="10" stroke-linecap="round"/>
    <path d="M10 -250 L-300 -820 M-10 -230 L-360 -760" stroke="#3A2A1A" stroke-width="9" stroke-linecap="round"/></g>`;
  const lure = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse cx="0" cy="0" rx="28" ry="12" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="3"/><path d="M26 0 l16 -10 v20 z" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="3"/><circle cx="-14" cy="-3" r="4" fill="#fff"/></g>`;

  const L = {
    s1: ['اليوم غادي نصيد بالسبينينغ!', "Aujourd'hui je pêche au spinning !"],
    s2: ['ولكن شوف الموج والريح!', 'Mais regarde les vagues et le vent !'],
    s3: ['الريح ضربات فيا!', "Le vent m'a renvoyé le leurre !"],
    s4: ['قبل ما تخرج، شوف لمارية.', 'Avant de sortir, regarde Lmaria.'],
    s6: ['كل طريقة عندها وقتها.', 'Chaque technique a son moment.'],
  };
  const STEPS = [
    { shot: 'hourly', y: 140, hl: { x: 8, y: 455, w: 374, h: 122 }, d: 4.6, ar: 'الموج: الطول، المدة ومنين جاي', fr: 'Vagues : hauteur, période et direction' },
    { shot: 'hourly', y: 140, hl: { x: 8, y: 318, w: 374, h: 130 }, d: 4.2, ar: 'الريح، الهبات ومنين جاية', fr: 'Vent, rafales et direction' },
    { shot: 'home', y: 1130, hl: { x: 16, y: 1150, w: 358, h: 470 }, d: 4.2, ar: 'المد والجزر', fr: 'La marée' },
    { shot: 'fishing-surfcasting', y: 0, hl: { x: 8, y: 205, w: 374, h: 200 }, d: 4.6, ar: 'السيرفكاستينغ: الخطر ضعيف اليوم', fr: 'Surfcasting : risque faible aujourd’hui' },
    { shot: 'fishing-shore', y: 0, hl: { x: 8, y: 205, w: 374, h: 200 }, d: 4.4, ar: 'الصيد من الشط: رد بالك', fr: 'Pêche du bord : prudence' },
    { shot: 'fishing-shore', y: 300, hl: { x: 8, y: 450, w: 374, h: 185 }, d: 4.4, ar: 'هادشي كيعاونك تختار الطريقة والبلاصة', fr: 'De quoi choisir sa technique et son coin' },
  ];
  const DEMO0 = 16.6, DEMO1 = DEMO0 + STEPS.reduce((a, s) => a + s.d, 0), END0 = DEMO1 + 5.2, END1 = END0 + 4.2;

  const scenes = [
    { start: 0, end: 5.2, draw: (t, lt) => {
      const sx = lerp(1250, 760, ease(lt / 1.6)), hx = lerp(-300, 300, ease((lt - .4) / 2.2));
      const sl = live(t, lt > 1.2, 1);
      return { svg: beach(t) + rodPod(hx - 200) + char(siHamid, hx, { armR: 15, phone: false, ...live(t, false, 0), mouth: 'smile', look: 1, bob: walkBob(t, lt > .4 && lt < 2.6) }) +
        char(simo, sx, { armR: 30, ...sl, mouth: sl.mouth || 'grin', look: -1, bob: walkBob(t, lt < 1.6) }) +
        bubble(540, 420, ...L.s1, (lt - 1.2) / 1, 220) };
    } },
    { start: 5.2, end: 9.4, draw: (t, lt) => {
      const hl = live(t, lt > .3, 0);
      return { svg: beach(t, 1.6) + rodPod(110) + char(siHamid, 330, { armR: lerp(15, 120, ease(lt / .6)), phone: false, ...hl, look: 1 }) +
        char(simo, 760, { armR: 30, ...live(t, false, 1), mouth: 'flat', look: -1 }) +
        bubble(540, 420, ...L.s2, (lt - .3) / 1, -240) };
    } },
    { start: 9.4, end: 14.2, draw: (t, lt) => {
      // lancer (0,2-0,7 s), le leurre part (0,7-1,4 s), le vent le ramène dans la casquette (1,4-2,2 s)
      const swing = lt < .2 ? 30 : lt < .7 ? lerp(-40, 160, ease((lt - .2) / .5)) : lerp(160, 40, ease((lt - .7) / .8));
      const hand = { x: 760 + 82 * SC, y: FEET - 445 * SC }, cap = { x: 760, y: FEET - 700 * SC };
      let lx, ly, rot = 0;
      if (lt < .7) { lx = hand.x; ly = hand.y - 300; } else if (lt < 1.4) { const p = ease((lt - .7) / .7); lx = lerp(hand.x, 300, p); ly = lerp(hand.y - 300, 700, p) - Math.sin(p * Math.PI) * 300; rot = -30; }
      else { const p = ease((lt - 1.4) / .8); lx = lerp(300, cap.x, p); ly = lerp(700, cap.y, p) - Math.sin(p * Math.PI) * 200; rot = p * 360; }
      const hit = lt > 2.2, sl = live(t, lt > 2.4, 1);
      return { svg: beach(t, 2.4) + rodPod(110) + char(siHamid, 330, { armR: 15, phone: false, ...live(t, false, 0), mouth: hit ? 'grin' : 'o', look: 1 }) +
        char(simo, 760, { armR: swing, ...sl, mouth: sl.mouth || (hit ? 'o' : 'flat'), look: hit ? 0 : -1 }) +
        (lt > .2 ? `<path d="M${hand.x} ${hand.y - 300} Q${(hand.x + lx) / 2} ${Math.min(hand.y, ly) - 120} ${lx} ${ly}" stroke="#fff" stroke-width="2" fill="none" opacity=".9"/>` : '') +
        lure(lx, ly, hit ? 20 : rot) + (hit ? `<text x="${cap.x + 60}" y="${cap.y - 40}" font-size="70">💫</text>` : '') +
        bubble(540, 420, ...L.s3, (lt - 2.4) / 1, 220) };
    } },
    { start: 14.2, end: DEMO0, noFade: true, draw: (t, lt) => {
      const open = clamp((lt - 1.4) / .9);
      return { svg: beach(t, 1.6) + rodPod(110) + char(simo, 760, { armR: 30, ...live(t, false, 1), mouth: 'flat', look: -1 }) + lure(760, FEET - 700 * SC, 20) +
        char(siHamid, 300, { armR: lerp(15, 140, ease(lt / .6)), ...live(t, lt < 1.5, 0), look: 1 }) +
        bubble(540, 420, ...L.s4, (lt - .1) / 1, -240),
        phone: open > 0 ? { shot: 'hourly', y: 140, prevShot: 'hourly', prevY: 140, mix: 1, open, ox: 300 + 204 * SC, oy: FEET - 590 * SC } : null };
    } },
    { start: DEMO0, end: DEMO1, noFade: true, draw: (t, lt) => {
      const d = demo(STEPS, lt);
      const bg = sky(PAL.navy, PAL.ocean) + Array.from({ length: 12 }, (_, i) =>
        `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('');
      return { svg: bg, phone: d.phone, caption: d.caption };
    } },
    { start: DEMO1, end: END0, draw: (t, lt) => {
      const hl = live(t, lt > .4 && lt < 4.6, 0);
      return { svg: beach(t, .6) + rodPod(110) + char(siHamid, 330, { armR: 40, phone: false, ...hl, look: 1 }) +
        char(simo, 780, { armR: lerp(30, 150, (Math.sin(t * 2) + 1) / 2), ...live(t, false, 1), mouth: 'grin', look: -1 }) +
        bubble(540, 420, ...L.s6, (lt - .4) / 1, -240) };
    } },
    { start: END0, end: END1, brand: false, draw: (t, lt) => ({ svg: endCard(lt), brand: false }) },
  ];

  const subs = [
    [1.2, 5.1, ...L.s1], [5.5, 9.3, ...L.s2], [11.8, 14.1, ...L.s3], [14.3, 16.5, ...L.s4],
    ...(() => { let a = DEMO0; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [DEMO1 + .4, END0 - .2, ...L.s6],
    [END0 + .6, END1, 'لمارية، البحر ساهل.', 'Lmaria, la mer en toute simplicité.'],
  ];
  window.EP = { id: 1, slug: 'ep1-surfcasting-spinning', title: ['السيرفكاستينغ ولا السبينينغ؟', 'Surfcasting ou spinning ?'], duration: END1, scenes, subs,
    shots: ['hourly', 'home', 'fishing-surfcasting', 'fishing-shore'], thumbAt: 12.2 };
})();
