// Épisode 5 — Apnée et chasse sous-marine. Pas de voix : bulles et légendes darija + français.
// Écrans réels (2/12/2026, Mohammedia) : écran plongée (risque, houle, eau, vent, courant modélisé, marées,
// clarté de l'eau ESTIMÉE — jamais en mètres — et observations des plongeurs), mode apnée (« jamais seul »).
/* global W, H, PAL, clamp, ease, lerp, live, walkBob, sky, clouds, sea, rocks, bubble, endCard, demo, simo, karim */
(() => {
  const FEET = 1720, SC = 1.25;
  const char = (fn, x, o) => `<g transform="translate(${x} ${FEET}) scale(${SC})">${fn(o)}</g>`;
  const shore = (t) => sky('#9FB8C8', '#DCE6EC') + clouds(t, '#F4F7F9', 18) + sea(t, 1060, 26, ['#6E8B6A', '#56705A', '#3F5646']) + rocks(1760);
  const buoy = (x, y) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="70" ry="44" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="5"/>
    <path d="M0 -40 V-230" stroke="${PAL.ink}" stroke-width="6"/><path d="M0 -230 L110 -195 L0 -160 Z" fill="#DC2626" stroke="${PAL.ink}" stroke-width="4"/><path d="M4 -222 L96 -197" stroke="#fff" stroke-width="10"/></g>`;
  const phoneIn = (x, y) => `<g transform="translate(${x} ${y}) rotate(10)"><rect x="-26" y="-46" width="52" height="92" rx="10" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="4"/><rect x="-19" y="-38" width="38" height="70" rx="5" fill="${PAL.turquoise}"/></g>`;
  const handR = (x, ang) => { const a = -ang * Math.PI / 180; return { x: x + (82 - 190 * Math.sin(a)) * SC, y: FEET + (-445 + 190 * Math.cos(a)) * SC }; };

  const L = {
    s2: ['واش غادي تنزل دابا؟ حتى الرؤية ما واضحة!', 'Tu descends maintenant ? On ne voit même rien !'],
    k3: ['نشوفو لمارية قبل.', "On regarde Lmaria d'abord."],
    k5: ['ماشي بوحدك، وديما مع صاحبك المكوّن.', 'Jamais seul, toujours avec un binôme formé.'],
  };
  const STEPS = [
    { shot: 'diving', y: 200, hl: { x: 16, y: 235, w: 358, h: 215 }, d: 4.4, ar: 'الخطر ديال الغطس', fr: 'Le risque pour la plongée' },
    { shot: 'diving', y: 420, hl: { x: 16, y: 462, w: 358, h: 290 }, d: 4.6, ar: 'الموج والمدة، الما، الريح والتيار', fr: 'Houle et période, eau, vent et courant' },
    { shot: 'diving', y: 740, hl: { x: 16, y: 795, w: 358, h: 170 }, d: 4.2, ar: 'التبدال ديال المد والجزر', fr: 'Les changements de marée' },
    { shot: 'diving', y: 990, hl: { x: 16, y: 1040, w: 358, h: 400 }, d: 5, ar: 'صفا الما: تقدير، ماشي قياس', fr: "Clarté de l'eau : une estimation, pas une mesure" },
    { shot: 'diving', y: 1240, hl: { x: 16, y: 1470, w: 358, h: 145 }, d: 4.2, ar: 'الملاحظات ديال الغطاسة', fr: 'Les observations des plongeurs' },
    { shot: 'apnea', y: 560, hl: { x: 16, y: 920, w: 358, h: 135 }, d: 4.4, ar: 'عمرك ما تغطس بوحدك', fr: 'Ne jamais plonger seul' },
  ];
  const DEMO0 = 13.6, DEMO1 = DEMO0 + STEPS.reduce((a, s) => a + s.d, 0), END0 = DEMO1 + 5.6, END1 = END0 + 4.4;

  const scenes = [
    { start: 0, end: 5.4, draw: (t, lt) => {
      const kx = lerp(-250, 330, ease(lt / 1.8));
      return { svg: shore(t) + buoy(560, FEET - 10) +
        char(karim, kx, { armR: lt > 2.2 ? 150 + Math.sin(t * 5) * 10 : 20, armL: lt > 2.2 ? 150 : 10, ...live(t, false, 4), mouth: 'smile', look: 1, bob: walkBob(t, lt < 1.8) }) };
    } },
    { start: 5.4, end: 10.4, draw: (t, lt) => {
      const sx = lerp(1250, 780, ease(lt / 1.4));
      return { svg: shore(t) + buoy(560, FEET - 10) +
        char(karim, 330, { armR: 20, ...live(t, false, 4), mouth: 'flat', look: 1 }) +
        char(simo, sx, { armR: lt > 1.4 ? 110 : 20, rod: false, ...live(t, lt > .6, 1), look: -1, bob: walkBob(t, lt < 1.4) }) +
        bubble(540, 420, ...L.s2, (lt - .6) / 1, 240, 1000) };
    } },
    { start: 10.4, end: DEMO0, noFade: true, draw: (t, lt) => {
      const ang = lerp(20, 140, ease(lt / .6)), h = handR(330, ang), open = clamp((lt - 2.2) / .9);
      return { svg: shore(t) + buoy(560, FEET - 10) +
        char(simo, 780, { armR: 20, rod: false, ...live(t, false, 1), mouth: 'smile', look: -1 }) +
        char(karim, 330, { armR: ang, ...live(t, lt < 2.2, 4), look: 1 }) + phoneIn(h.x, h.y) +
        bubble(540, 420, ...L.k3, (lt - .1) / 1, -210),
        phone: open > 0 ? { shot: 'diving', y: 200, prevShot: 'diving', prevY: 200, mix: 1, open, ox: h.x, oy: h.y } : null };
    } },
    { start: DEMO0, end: DEMO1, noFade: true, draw: (t, lt) => {
      const d = demo(STEPS, lt);
      const bg = sky(PAL.navy, PAL.ocean) + Array.from({ length: 12 }, (_, i) =>
        `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('');
      return { svg: bg, phone: d.phone, caption: d.caption };
    } },
    { start: DEMO1, end: END0, draw: (t, lt) => {
      const kl = live(t, lt > .4 && lt < 5, 4);
      return { svg: shore(t) + buoy(560, FEET - 10) +
        char(karim, 330, { armR: 150, ...kl, look: 1 }) + `<text x="${330 + 120}" y="${FEET - 980}" font-size="110">👍</text>` +
        char(simo, 780, { armR: 150, rod: false, ...live(t, false, 1), mouth: 'grin', look: -1 }) +
        bubble(540, 420, ...L.k5, (lt - .4) / 1, -210) };
    } },
    { start: END0, end: END1, brand: false, draw: (t, lt) => ({ svg: endCard(lt, ['لمارية ما كتضمنش السلامة. ديما مع صاحبك.', 'Lmaria ne garantit pas la sécurité. Toujours en binôme.']), brand: false }) },
  ];

  const subs = [
    [6.0, 10.3, ...L.s2], [10.5, 13.5, ...L.k3],
    ...(() => { let a = DEMO0; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [DEMO1 + .4, END0 - .2, ...L.k5],
    [END0 + .6, END1, 'لمارية، البحر ساهل. لمارية ما كتضمنش السلامة.', 'Lmaria, la mer en toute simplicité. Lmaria ne garantit pas la sécurité.'],
  ];
  window.EP = { id: 5, slug: 'ep5-apnee', title: ['واش غادي تنزل دابا؟', 'Apnée : on regarde avant'], duration: END1, scenes, subs, shots: ['diving', 'apnea'], thumbAt: 8 };
})();
