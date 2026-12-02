// Épisode 6 — Surf ou baignade ? Pas de voix : bulles et légendes darija + français.
// Écrans réels (2/12/2026, Mohammedia) : mode surf et mode natation de l'écran loisirs. Aucune plage présentée comme sûre.
/* global W, H, PAL, clamp, ease, lerp, live, walkBob, sky, clouds, sea, sand, sun, splash, bubble, endCard, demo, simo, yassine */
(() => {
  const FEET = 1720, SC = 1.25;
  const char = (fn, x, o) => `<g transform="translate(${x} ${FEET}) scale(${SC})">${fn(o)}</g>`;
  const beach = (t, amp = 45) => sky('#7FD3F0', '#D9F4FA') + sun(860, 250) + clouds(t, '#fff', 20) +
    sea(t, 1060, amp, ['#1673B8', '#0E3B6E', '#0B2E57']) + sand(1560);
  const ring = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse cx="0" cy="0" rx="150" ry="50" fill="none" stroke="${PAL.orange}" stroke-width="44"/>
    <path d="M-150 0 a150 50 0 0 1 60 -38 M150 0 a150 50 0 0 1 -60 38" stroke="#fff" stroke-width="44" fill="none"/>
    <ellipse cx="0" cy="0" rx="172" ry="72" fill="none" stroke="${PAL.ink}" stroke-width="4"/><ellipse cx="0" cy="0" rx="128" ry="28" fill="none" stroke="${PAL.ink}" stroke-width="4"/></g>`;
  const phoneIn = (x, y) => `<g transform="translate(${x} ${y}) rotate(10)"><rect x="-26" y="-46" width="52" height="92" rx="10" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="4"/><rect x="-19" y="-38" width="38" height="70" rx="5" fill="${PAL.turquoise}"/></g>`;
  const handR = (x, ang) => { const a = -ang * Math.PI / 180; return { x: x + (82 - 190 * Math.sin(a)) * SC, y: FEET + (-445 + 190 * Math.cos(a)) * SC }; };

  const L = {
    y1: ['الموج زوين اليوم!', 'Les vagues sont belles !'],
    s1: ['ولكن أنا بغيت نعوم...', 'Mais moi je veux nager...'],
    s2: ['هادا زوين ليك، ماشي ليا!', "C'est bien pour toi, pas pour moi !"],
    y3: ['نشوفو لمارية.', 'On regarde Lmaria.'],
    s5: ['نعوم نهار آخر.', 'Je nagerai un autre jour.'],
  };
  const STEPS = [
    { shot: 'surf', y: 330, hl: { x: 16, y: 380, w: 358, h: 372 }, d: 5, ar: 'السورف: الموج العريض، المدة، الاتجاه، الريح والمد', fr: 'Surf : houle, période, direction, vent et marée' },
    { shot: 'surf', y: 700, hl: { x: 16, y: 780, w: 358, h: 405 }, d: 4, ar: 'السوايع الجايين', fr: 'Les prochaines heures' },
    { shot: 'swim', y: 330, hl: { x: 16, y: 375, w: 358, h: 225 }, d: 4.6, ar: 'العوم: شاشة أخرى وخطر آخر', fr: 'Baignade : un autre écran, un autre risque' },
    { shot: 'swim', y: 330, hl: { x: 16, y: 615, w: 358, h: 295 }, d: 4.4, ar: 'الموج، حرارة الما، التيار والريح', fr: "Vagues, température de l'eau, courant et vent" },
    { shot: 'swim', y: 560, hl: { x: 16, y: 922, w: 358, h: 145 }, d: 4.2, ar: 'عمرك ما تدخل للما بوحدك', fr: 'Ne jamais se baigner seul' },
    { shot: 'surf', y: 330, hl: null, d: 4.6, ar: 'الموج اللي مزيان للسورف ماشي ديما مزيان للعوم', fr: 'Bonnes vagues pour le surf ≠ bonne baignade' },
  ];
  const DEMO0 = 14.6, DEMO1 = DEMO0 + STEPS.reduce((a, s) => a + s.d, 0), END0 = DEMO1 + 5.6, END1 = END0 + 4.4;

  const scenes = [
    { start: 0, end: 6.4, draw: (t, lt) => {
      const yx = lerp(1300, 760, ease(lt / 1.8)), sx = lerp(-250, 320, ease((lt - .3) / 1.8));
      const yl = live(t, lt > .8 && lt < 3.6, 2), sl = live(t, lt > 3.8, 1);
      return { svg: beach(t) + char(simo, sx, { armR: 20, armL: 20, rod: false, ...sl, mouth: sl.mouth || 'smile', look: 1, bob: walkBob(t, lt > .3 && lt < 2.1) }) +
        ring(sx, FEET - 300 * SC) +
        char(yassine, yx, { ...yl, look: -1, bob: walkBob(t, lt < 1.8) }) +
        (lt < 3.7 ? bubble(540, 420, ...L.y1, (lt - .8) / 1, 220) : bubble(540, 420, ...L.s1, (lt - 3.8) / 1, -220)) };
    } },
    { start: 6.4, end: 12, draw: (t, lt) => {
      // une vague arrive (0,4-1,6 s) et emporte la bouée
      const hit = lt > 1.4, p = clamp((lt - 1.4) / 1.2);
      const sl = live(t, lt > 2, 1);
      return { svg: beach(t, 45 + 40 * Math.sin(clamp(lt / 1.6) * Math.PI)) +
        char(simo, 320, { armR: hit ? 120 : 20, armL: hit ? 120 : 20, rod: false, ...sl, mouth: sl.mouth || (hit ? 'o' : 'smile'), look: 1 }) +
        ring(lerp(320, 980, p), lerp(FEET - 300 * SC, 900, p) - Math.sin(p * Math.PI) * 300, p * 540) +
        char(yassine, 760, { ...live(t, false, 2), mouth: 'grin', look: -1 }) +
        splash(t, 6.4 + 1.1, 320, 1250, 1.3, 1.3) +
        bubble(540, 420, ...L.s2, (lt - 2) / 1, -220) };
    } },
    { start: 12, end: DEMO0, noFade: true, draw: (t, lt) => {
      const ang = lerp(0, 140, ease(lt / .6)), h = handR(760, ang), open = clamp((lt - 1.6) / .9);
      return { svg: beach(t) + char(simo, 320, { armR: 20, rod: false, ...live(t, false, 1), mouth: 'flat', look: 1 }) +
        char(yassine, 760, { armR: ang, ...live(t, lt < 1.6, 2), look: -1 }) + phoneIn(h.x, h.y) +
        bubble(540, 420, ...L.y3, (lt - .1) / 1, 220),
        phone: open > 0 ? { shot: 'surf', y: 330, prevShot: 'surf', prevY: 330, mix: 1, open, ox: h.x, oy: h.y } : null };
    } },
    { start: DEMO0, end: DEMO1, noFade: true, draw: (t, lt) => {
      const d = demo(STEPS, lt);
      const bg = sky(PAL.navy, PAL.ocean) + Array.from({ length: 12 }, (_, i) =>
        `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('');
      return { svg: bg, phone: d.phone, caption: d.caption };
    } },
    { start: DEMO1, end: END0, draw: (t, lt) => {
      const sx = 80 + ((lt * 120) % 560), sy = 1035 + Math.sin(sx / 260 * 2 * Math.PI + t * 1.8) * 45;
      const by = 1500 - Math.abs(Math.sin(t * 3)) * 320;
      return { svg: beach(t) +
        `<g transform="translate(${sx} ${sy}) rotate(-8) scale(.3)"><ellipse cx="0" cy="10" rx="260" ry="40" fill="${PAL.softTurq}" stroke="${PAL.ink}" stroke-width="8"/>${yassine({ board: false, armL: 80, armR: 80, mouth: 'grin' })}</g>` +
        char(simo, 780, { armR: 140, armL: 30, rod: false, ...live(t, lt > .5 && lt < 4.8, 1), look: 1 }) +
        `<circle cx="380" cy="${by}" r="60" fill="#fff" stroke="${PAL.ink}" stroke-width="5"/><path d="M320 ${by} a60 60 0 0 0 120 0" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="5"/>` +
        bubble(540, 420, ...L.s5, (lt - .5) / 1, 240) };
    } },
    { start: END0, end: END1, brand: false, draw: (t, lt) => ({ svg: endCard(lt, ['عوم فين كاين المنقذ.', 'Baignez-vous là où il y a un sauveteur.']), brand: false }) },
  ];

  const subs = [
    [.8, 3.6, ...L.y1], [3.8, 6.3, ...L.s1], [8.4, 11.9, ...L.s2], [12.1, 14.5, ...L.y3],
    ...(() => { let a = DEMO0; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [DEMO1 + .5, END0 - .2, ...L.s5],
    [END0 + .6, END1, 'لمارية، البحر ساهل. عوم فين كاين المنقذ.', 'Lmaria, la mer en toute simplicité. Baignez-vous là où il y a un sauveteur.'],
  ];
  window.EP = { id: 6, slug: 'ep6-surf-baignade', title: ['السورف ولا العوم؟', 'Surf ou baignade ?'], duration: END1, scenes, subs, shots: ['surf', 'swim'], thumbAt: 8.2 };
})();
