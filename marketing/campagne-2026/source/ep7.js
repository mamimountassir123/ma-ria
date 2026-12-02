// Épisode 7 — Découvrir Lmaria : visite des 12 écrans réels (2/12/2026, Mohammedia, darija).
// Écran communauté : la publication d'un utilisateur réel est floutée (community-flou).
/* global W, H, PAL, clamp, ease, lerp, sky, endCard, demo */
(() => {
  const STEPS = [
    { shot: 'home', y: 0, hl: null, d: 4, ar: 'الدار: كلشي فشاشة وحدة', fr: 'Accueil : tout sur un seul écran' },
    { shot: 'home', y: 170, hl: { x: 16, y: 250, w: 358, h: 160 }, d: 4, ar: 'حالة البحر دابا', fr: 'La mer, maintenant' },
    { shot: 'hourly', y: 140, hl: { x: 8, y: 200, w: 374, h: 590 }, d: 4, ar: 'التوقعات ديال السيمانة', fr: 'Prévisions de la semaine' },
    { shot: 'hourly', y: 140, hl: { x: 8, y: 318, w: 374, h: 260 }, d: 4, ar: 'الموج والريح، ساعة بساعة', fr: 'Vagues et vent, heure par heure' },
    { shot: 'home', y: 1130, hl: { x: 16, y: 1150, w: 358, h: 470 }, d: 4, ar: 'المد والجزر', fr: 'Les marées' },
    { shot: 'home', y: 2060, hl: { x: 16, y: 2090, w: 358, h: 420 }, d: 4, ar: 'وقتاش كاياكل الحوت (تقدير)', fr: 'Activité des poissons (estimation)' },
    { shot: 'fishing', y: 0, hl: { x: 8, y: 205, w: 374, h: 200 }, d: 4, ar: 'الصيد: الخطر على حساب الطريقة', fr: 'Pêche : le risque selon la technique' },
    { shot: 'map', y: 0, hl: null, d: 4, ar: 'الخريطة: الموج، الريح والتيارات', fr: 'Carte : vagues, vent et courants' },
    { shot: 'community-flou', y: 0, hl: null, d: 4, ar: 'الناس: شارك مع الصيادة', fr: 'Communauté : partagez avec les pêcheurs' },
    { shot: 'surf', y: 330, hl: null, d: 4, ar: 'السورف', fr: 'Surf' },
    { shot: 'swim', y: 330, hl: null, d: 4, ar: 'العوم', fr: 'Baignade' },
    { shot: 'diving', y: 200, hl: null, d: 4, ar: 'الغطس والصيد تحت الما', fr: 'Plongée et chasse sous-marine' },
  ];
  const I1 = 3.6, DEMO1 = I1 + STEPS.reduce((a, s) => a + s.d, 0), E1 = DEMO1 + 4.6;
  const bg = (t) => sky(PAL.navy, PAL.ocean) + Array.from({ length: 14 }, (_, i) =>
    `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('') +
    `<path d="M0 ${H - 120 + Math.sin(t) * 10} Q${W / 2} ${H - 200} ${W} ${H - 120 - Math.sin(t) * 10} V${H} H0 Z" fill="${PAL.turquoise}" opacity=".18"/>`;
  const tilt = (t) => { const f = document.getElementById('frame'); if (f) f.style.transform = `perspective(2400px) rotateY(${Math.sin(t * .6) * 7}deg) rotateX(${Math.cos(t * .5) * 2}deg)`; };

  const scenes = [
    { start: 0, end: I1, brand: false, draw: (t, lt) => {
      const p = ease(lt / 1);
      return { brand: false, svg: bg(t) + `<g transform="translate(${W / 2} 760) scale(${.6 + .4 * p})" opacity="${p}">
        <rect x="-180" y="-180" width="360" height="360" rx="86" fill="#fff"/><image href="logo.png" x="-160" y="-160" width="320" height="320"/></g>
        <text x="${W / 2}" y="1110" text-anchor="middle" font-size="110" font-weight="900" fill="#fff" opacity="${clamp((lt - .5) / .6)}">اكتشف لمارية</text>
        <text x="${W / 2}" y="1200" text-anchor="middle" font-size="52" fill="${PAL.softTurq}" opacity="${clamp((lt - .8) / .6)}" direction="ltr">Découvrez Lmaria</text>` };
    } },
    { start: I1, end: DEMO1, draw: (t, lt) => {
      tilt(t);
      const d = demo(STEPS, lt);
      const n = `<g transform="translate(110 110)"><circle r="56" fill="${PAL.orange}"/><text y="20" text-anchor="middle" font-size="56" font-weight="900" fill="#fff">${d.step + 1}</text></g>`;
      return { svg: bg(t), phone: { ...d.phone, open: lt < .8 ? lt / .8 : 1, ox: W / 2, oy: H / 2 }, caption: d.caption, over: n };
    } },
    { start: DEMO1, end: E1, brand: false, draw: (t, lt) => ({ svg: endCard(lt), brand: false }) },
  ];
  const subs = [
    [.6, I1 - .1, 'اكتشف لمارية', 'Découvrez Lmaria'],
    ...(() => { let a = I1; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [DEMO1 + .6, E1, 'لمارية، البحر ساهل.', 'Lmaria, la mer en toute simplicité.'],
  ];
  window.EP = { id: 7, slug: 'ep7-decouvrir-lmaria', title: ['اكتشف لمارية', 'Découvrez Lmaria'], duration: E1, scenes, subs,
    shots: ['home', 'hourly', 'fishing', 'map', 'community-flou', 'surf', 'swim', 'diving'], thumbAt: 6 };
})();
