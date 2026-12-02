// Épisode 2 — Pourquoi ça ne mord pas ? Pas de voix : bulles et légendes darija + français.
// Écrans réels (2/12/2026, Mohammedia) : bloc « الوقت فاش كاياكل الحوت » (accueil), écran soleil-lune (solunar),
// onglet pêche (indice d'activité). Toujours présenté comme une estimation, jamais comme une garantie.
/* global W, H, PAL, clamp, ease, lerp, live, walkBob, sky, clouds, sea, sand, sun, bubble, endCard, demo, siHamid, simo, fish */
(() => {
  const FEET = 1720, SC = 1.25;
  const char = (fn, x, o) => `<g transform="translate(${x} ${FEET}) scale(${SC})">${fn(o)}</g>`;
  const mix = (a, b, p) => { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); const A = h(a), B = h(b);
    return '#' + A.map((v, i) => Math.round(lerp(v, B[i], p)).toString(16).padStart(2, '0')).join(''); };
  const beach = (t, top = '#7FD3F0', bottom = '#D9F4FA', sx = 860, sy = 260) => sky(top, bottom) + sun(sx, sy) + clouds(t, '#fff', 15) +
    sea(t, 1080, 18, ['#1673B8', '#0E3B6E', '#0B2E57']) + sand(1560);
  const chair = (x) => `<g transform="translate(${x} ${FEET})"><path d="M-150 -20 L-110 -330 L120 -330 L160 -20" fill="none" stroke="#8A5A2B" stroke-width="14"/>
    <path d="M-140 -60 L150 -60 L130 -300 L-110 -300 Z" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="5"/>
    <path d="M-120 -140 L140 -140 M-115 -220 L135 -220" stroke="#fff" stroke-width="22"/></g>`;
  const zzz = (t, x, y) => [0, 1, 2].map((k) => { const p = ((t * .6 + k / 3) % 1); return `<text x="${x + p * 120}" y="${y - p * 220}" font-size="${50 + k * 14}" font-weight="900" fill="${PAL.navy}" opacity="${1 - p}">Z</text>`; }).join('');
  const rodStand = (x) => `<g transform="translate(${x} ${FEET})"><path d="M0 0 L0 -180" stroke="#6B7280" stroke-width="10"/><path d="M0 -170 L340 -820" stroke="#3A2A1A" stroke-width="9" stroke-linecap="round"/></g>`;
  // sous l'eau
  const under = (t, warm = 0) => `<defs><linearGradient id="uw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix('#3FC1C9', '#F2B266', warm)}"/><stop offset=".45" stop-color="#1673B8"/><stop offset="1" stop-color="#0B2E57"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#uw)"/>
    ${[0, 1, 2, 3].map((k) => `<path d="M${150 + k * 260 + Math.sin(t + k) * 30} 0 L${60 + k * 260} 1300 L${260 + k * 260} 1300 Z" fill="#fff" opacity=".07"/>`).join('')}
    <path d="M0 1650 Q540 1560 ${W} 1650 V${H} H0 Z" fill="#D8C08A"/>
    ${[120, 330, 860, 980].map((x, k) => `<path d="M${x} 1660 q${30 * Math.sin(t * 1.5 + k)} -120 0 -240 q${-30 * Math.sin(t * 1.5 + k)} -120 0 -240" stroke="#2E8B57" stroke-width="22" fill="none" stroke-linecap="round"/>`).join('')}
    ${Array.from({ length: 10 }, (_, i) => `<circle cx="${(i * 173) % W}" cy="${H - ((i * 271 + t * 140) % H)}" r="${8 + (i % 3) * 6}" fill="none" stroke="#E8FBFD" stroke-width="3" opacity=".6"/>`).join('')}`;
  const hook = (t, x = 540, y = 900) => `<path d="M${x} 0 L${x} ${y}" stroke="#fff" stroke-width="3" opacity=".8"/>
    <g transform="translate(${x} ${y + Math.sin(t * 2) * 8})"><path d="M0 0 v40 q0 34 -30 34 q-24 0 -24 -22" stroke="#9CA3AF" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M-6 30 q20 10 0 24 q-22 10 -6 26" stroke="#C2410C" stroke-width="14" fill="none" stroke-linecap="round"/></g>`;
  const fishAt = (kind, x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})">${fish(kind, o)}</g>`;

  const L = {
    f1: ['واش غادي تاكل اليوم؟', "Tu vas manger aujourd'hui ?"],
    f2: ['لا، خليهم يتسناو شوية! 😂', "Non, qu'ils attendent un peu ! 😂"],
    s3: ['راه عندو الوقت ديالو!', 'Le poisson a ses heures !'],
    s5: ['جا فالوقت هاد المرة!', "Cette fois il est venu à l'heure !"],
  };
  const STEPS = [
    { shot: 'home', y: 2060, hl: { x: 16, y: 2090, w: 358, h: 420 }, d: 4.8, ar: 'الأوقات القوية 🐟🐟 والمتوسطة 🐟', fr: 'Périodes fortes 🐟🐟 et moyennes 🐟' },
    { shot: 'solunar', y: 0, hl: { x: 16, y: 195, w: 358, h: 200 }, d: 4.4, ar: 'الصباح والعشية: طلوع وغروب الشمس', fr: 'Matin et soir : lever et coucher du soleil' },
    { shot: 'solunar', y: 0, hl: { x: 16, y: 430, w: 358, h: 160 }, d: 4.2, ar: 'محسوبة بالشمس والقمر', fr: 'Calculées avec le soleil et la lune' },
    { shot: 'fishing-surfcasting', y: 0, hl: { x: 8, y: 205, w: 374, h: 200 }, d: 4.6, ar: 'مؤشر النشاط: ضعيف، متوسط ولا ملائم', fr: "Indice d'activité : faible, modéré ou favorable" },
    { shot: 'solunar', y: 0, hl: { x: 16, y: 590, w: 358, h: 62 }, d: 4.4, ar: 'هادا تقدير، ماشي ضمانة', fr: 'Une estimation, pas une garantie' },
  ];
  const DEMO0 = 15.8, DEMO1 = DEMO0 + STEPS.reduce((a, s) => a + s.d, 0), END0 = DEMO1 + 5.4, END1 = END0 + 4.2;

  const scenes = [
    { start: 0, end: 5, draw: (t, lt) => {
      const p = lt / 5, a = Math.PI * (1 - p * .85);
      const top = mix('#7FD3F0', '#F2A65A', p), bottom = mix('#D9F4FA', '#FCE1B8', p);
      return { svg: beach(t, top, bottom, 540 + Math.cos(a) * 420, 620 - Math.sin(a) * 420) + rodStand(860) +
        `<g transform="translate(470 ${FEET + 60}) scale(${SC})">${simo({ armR: 10, blink: 1, mouth: 'o', rod: false })}</g>` + chair(470) + zzz(t, 560, 820) +
        `<g transform="translate(540 300)"><rect x="-190" y="-60" width="380" height="110" rx="55" fill="${PAL.navy}" opacity=".85"/><text x="0" y="18" text-anchor="middle" font-size="58" font-weight="900" fill="#fff">⏳ ${String(Math.floor(9 + p * 8)).padStart(2, '0')}:00</text></g>` };
    } },
    { start: 5, end: 12.6, draw: (t, lt) => {
      const t1 = lt > .4 && lt < 3.6, t2 = lt > 3.8;
      return { svg: under(t) + hook(t) +
        fishAt('loup', 290 + Math.sin(t * 1.3) * 20, 1050, 1.4, { mouth: t1 && Math.floor(t * 8) % 2 ? 'open' : null, blink: live(t, false, 2).blink }) +
        fishAt('dorade', 800 + Math.sin(t * 1.1) * 20, 1380, 1.4, { flip: true, mouth: t2 && Math.floor(t * 8) % 2 ? 'open' : null, blink: live(t, false, 3).blink }) +
        bubble(540, 420, ...L.f1, (lt - .4) / 1, -200) .replace(/^/, lt < 3.7 ? '' : '<g opacity="0">') + (lt < 3.7 ? '' : '</g>') +
        (lt > 3.8 ? bubble(540, 420, ...L.f2, (lt - 3.8) / 1, 230) : '') };
    } },
    { start: 12.6, end: DEMO0, noFade: true, draw: (t, lt) => {
      const awake = lt > .6, open = clamp((lt - 2.3) / .9);
      return { svg: beach(t, '#F2A65A', '#FCE1B8', 160, 560) + rodStand(860) +
        `<g transform="translate(560 ${FEET + 60}) scale(${SC})">${simo({ armR: awake ? 60 : 10, blink: awake ? live(t, false, 1).blink : 1, mouth: awake ? 'o' : 'flat', rod: false, look: -1 })}</g>` + chair(560) +
        char(siHamid, 230, { armR: lerp(20, 140, ease(lt / .6)), ...live(t, lt > .3 && lt < 2.6, 0), look: 1 }) +
        bubble(540, 420, ...L.s3, (lt - .3) / 1, -270),
        phone: open > 0 ? { shot: 'home', y: 2060, prevShot: 'home', prevY: 2060, mix: 1, open, ox: 230 + 204 * SC, oy: FEET - 590 * SC } : null };
    } },
    { start: DEMO0, end: DEMO1, noFade: true, draw: (t, lt) => {
      const d = demo(STEPS, lt);
      const bg = sky(PAL.navy, PAL.ocean) + Array.from({ length: 12 }, (_, i) =>
        `<circle cx="${(i * 197) % W}" cy="${H - ((i * 331 + t * 60) % (H + 200))}" r="${10 + (i % 4) * 8}" fill="#BFEDEF" opacity=".18"/>`).join('');
      return { svg: bg, phone: d.phone, caption: d.caption };
    } },
    { start: DEMO1, end: END0, draw: (t, lt) => {
      const talk = lt > .5 && lt < 4.8;
      return { svg: under(t, .8) + hook(t, 620, 820) +
        fishAt('loup', 330 + Math.sin(t * 6) * 30, 1180, 1.5, { mouth: talk && Math.floor(t * 8) % 2 ? 'open' : 'open' }) +
        fishAt('dorade', 820 + Math.sin(t * 5) * 30, 1300, 1.3, { flip: true, blink: live(t, false, 3).blink }) +
        `<g transform="translate(540 1520)"><rect x="-220" y="-70" width="440" height="130" rx="65" fill="${PAL.navy}" opacity=".9"/><text x="0" y="22" text-anchor="middle" font-size="68" font-weight="900" fill="#fff">⏰ 06:10</text></g>` +
        bubble(540, 420, ...L.s5, (lt - .5) / 1, -210) };
    } },
    { start: END0, end: END1, brand: false, draw: (t, lt) => ({ svg: endCard(lt, ['تقدير ديال لمارية، ماشي ضمانة.', 'Estimation Lmaria, pas une garantie.']), brand: false }) },
  ];

  const subs = [
    [5.4, 8.6, ...L.f1], [8.8, 12.5, ...L.f2], [12.9, 15.7, ...L.s3],
    ...(() => { let a = DEMO0; return STEPS.map((s) => { const r = [a + .2, a + s.d - .1, s.ar, s.fr]; a += s.d; return r; }); })(),
    [DEMO1 + .5, END0 - .2, ...L.s5],
    [END0 + .6, END1, 'لمارية، البحر ساهل. تقدير، ماشي ضمانة.', 'Lmaria, la mer en toute simplicité. Estimation, pas une garantie.'],
  ];
  window.EP = { id: 2, slug: 'ep2-ca-ne-mord-pas', title: ['علاش الحوت ما كياكلش؟', 'Pourquoi ça ne mord pas ?'], duration: END1, scenes, subs,
    shots: ['home', 'solunar', 'fishing-surfcasting'], thumbAt: 10.5 };
})();
