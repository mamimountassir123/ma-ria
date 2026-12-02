// Moteur d'animation des épisodes (9:16, 1080×1920). Chargé après characters.js.
// Un épisode définit window.EP = { duration, scenes: [{ start, end, draw(t, lt) -> {svg?, phone?, caption?} }], subs: [...] }.
/* global PAL, siHamid, simo, karim, yassine, fish */
const W = 1080, H = 1920;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = (x) => { x = clamp(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
const lerp = (a, b, x) => a + (b - a) * x;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Pose vivante : clignement toutes les ~3,4 s, bouche qui bouge si le personnage parle. */
function live(t, talking, seed = 0) {
  const ph = (t + seed * 1.37) % 3.4;
  const blink = ph < .12 ? Math.sin(ph / .12 * Math.PI) : 0;
  const mouth = talking ? (Math.floor(t * 8 + seed) % 2 ? 'open' : 'o') : null;
  return { blink, mouth };
}
/** Marche : balancement vertical. */
const walkBob = (t, moving) => (moving ? -Math.abs(Math.sin(t * 9)) * 14 : 0);

// ---------- décors ----------
function sky(top, bottom) {
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>`;
}
function clouds(t, color = '#fff', speed = 20, op = .9) {
  return [[120, 260, 1], [620, 180, .8], [900, 380, 1.2]].map(([x, y, s], i) => {
    const xx = ((x + t * speed * (1 + i * .3)) % (W + 400)) - 200;
    return `<g transform="translate(${xx} ${y}) scale(${s})" opacity="${op}"><ellipse cx="0" cy="0" rx="110" ry="46" fill="${color}"/><ellipse cx="-60" cy="12" rx="70" ry="36" fill="${color}"/><ellipse cx="70" cy="10" rx="80" ry="38" fill="${color}"/></g>`;
  }).join('');
}
/** Mer animée : plusieurs couches de vagues. amp = hauteur des vagues (px). */
function sea(t, y0, amp, colors = ['#1673B8', '#0E3B6E', '#0B2E57'], foam = true) {
  let out = '';
  colors.forEach((c, k) => {
    const yy = y0 + k * 70, a = amp * (1 - k * .2), len = 260 + k * 90, sp = 1.8 + k * .5;
    let d = `M0 ${H} L0 ${yy}`;
    for (let x = 0; x <= W; x += 20) d += ` L${x} ${(yy + a * Math.sin(x / len * 2 * Math.PI + t * sp * (k % 2 ? -1 : 1))).toFixed(1)}`;
    out += `<path d="${d} L${W} ${H} Z" fill="${c}"/>`;
    if (foam && k === 0) {
      let f = '';
      for (let x = 0; x <= W; x += 20) f += `${x === 0 ? 'M' : 'L'}${x} ${(yy + a * Math.sin(x / len * 2 * Math.PI + t * sp)).toFixed(1)} `;
      out += `<path d="${f}" stroke="#E8FBFD" stroke-width="${8 + amp * .08}" fill="none" stroke-linecap="round" opacity=".85"/>`;
    }
  });
  return out;
}
/** Lignes de vent. */
function wind(t, n = 9, strength = 1) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const y = 200 + (i * 137) % 900, len = 140 + (i * 53) % 160;
    const x = ((i * 271 + t * 900 * strength) % (W + 600)) - 300;
    out += `<path d="M${x} ${y} q${len / 2} -18 ${len} 0" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>`;
  }
  return out;
}
/** Éclaboussure : gerbe d'eau à (x, y) pendant [t0, t0+d]. */
function splash(t, t0, x, y, size = 1, d = 1.3) {
  const p = (t - t0) / d; if (p < 0 || p > 1) return '';
  let out = '';
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (i - 13) * .09, v = (380 + (i * 97) % 260) * size;
    const xx = x + Math.cos(a) * v * p * 1.2, yy = y + Math.sin(a) * v * p * 1.6 + 900 * p * p * size;
    out += `<circle cx="${xx}" cy="${yy}" r="${(22 + (i % 5) * 8) * size * (1 - p * .5)}" fill="#D6F4FB" stroke="#7CC8E6" stroke-width="4" opacity="${1 - p * .6}"/>`;
  }
  out += `<ellipse cx="${x}" cy="${y}" rx="${260 * size * ease(p * 2)}" ry="${200 * size * ease(p * 2) * (1 - p)}" fill="#fff" opacity="${.9 * (1 - p)}"/>`;
  return out;
}
function rocks(y) {
  return `<path d="M-20 ${y + 40} L80 ${y - 60} L230 ${y - 90} L360 ${y - 40} L520 ${y - 110} L700 ${y - 70} L860 ${y - 120} L1100 ${y - 40} L1100 ${H} L-20 ${H} Z" fill="#4B5563" stroke="#1B2B3A" stroke-width="6"/>
    <path d="M80 ${y - 60} L150 ${y + 30} M520 ${y - 110} L560 ${y - 10} M860 ${y - 120} L900 ${y - 20}" stroke="#374151" stroke-width="8"/>
    <path d="M-20 ${y + 120} L1100 ${y + 80} L1100 ${H} L-20 ${H} Z" fill="#3B4452"/>`;
}
function sand(y) { return `<path d="M0 ${y} Q540 ${y - 50} ${W} ${y} V${H} H0 Z" fill="${PAL.sand}"/>`; }
function sun(x, y, r = 80) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFD66B"/><circle cx="${x}" cy="${y}" r="${r + 30}" fill="#FFD66B" opacity=".25"/>`; }

// ---------- texte ----------
/** Bulle de dialogue : darija (grand) + français (petit). tailX = position de la pointe (relative). */
const fitAr = (s, w, max) => Math.min(max, Math.floor((w - 70) / (String(s).length * .5)));
const fitFr = (s, w, max) => Math.min(max, Math.floor((w - 70) / (String(s).length * .5)));
function bubble(x, y, ar, fr, p = 1, tailX = 0, w = 940) {
  if (p <= 0) return '';
  const fa = fitAr(ar, w, 64), ffr = fitFr(fr, w, 38);
  const s = .6 + .4 * ease(p * 2.5), o = clamp(p * 4);
  return `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">
    <rect x="${-w / 2}" y="-95" width="${w}" height="190" rx="56" fill="#fff" stroke="${PAL.ink}" stroke-width="6"/>
    <path d="M${tailX - 30} 90 L${tailX} 170 L${tailX + 34} 90 Z" fill="#fff" stroke="${PAL.ink}" stroke-width="6" stroke-linejoin="round"/>
    <rect x="${tailX - 34}" y="82" width="72" height="14" fill="#fff"/>
    <text x="0" y="-12" text-anchor="middle" font-size="${fa}" font-weight="900" fill="${PAL.navy}" direction="rtl">${esc(ar)}</text>
    <text x="0" y="58" text-anchor="middle" font-size="${ffr}" fill="${PAL.ocean}" direction="ltr">${esc(fr)}</text>
  </g>`;
}
/** Bande de légende en bas (démonstration de l'app). */
function caption(ar, fr, p = 1, y = 1600) {
  if (p <= 0) return '';
  const fa = fitAr(ar, W - 120, 66), ffr = fitFr(fr, W - 120, 42);
  return `<g opacity="${clamp(p * 4)}" transform="translate(0 ${(1 - ease(p * 3)) * 40})">
    <rect x="40" y="${y}" width="${W - 80}" height="250" rx="44" fill="${PAL.navy}" opacity=".95"/>
    <rect x="40" y="${y}" width="14" height="250" rx="7" fill="${PAL.orange}"/>
    <text x="${W / 2}" y="${y + 105}" text-anchor="middle" font-size="${fa}" font-weight="900" fill="#fff" direction="rtl">${esc(ar)}</text>
    <text x="${W / 2}" y="${y + 185}" text-anchor="middle" font-size="${ffr}" fill="${PAL.softTurq}" direction="ltr">${esc(fr)}</text>
  </g>`;
}
/** Petite marque en haut (logo + nom). */
function brand(op = 1, dark = false) {
  return `<g opacity="${op}" transform="translate(${W - 70} 80)">
    <rect x="-96" y="-46" width="92" height="92" rx="24" fill="#fff"/><image href="logo.png" x="-92" y="-42" width="84" height="84"/>
    <text x="-116" y="18" text-anchor="end" font-size="52" font-weight="900" fill="${dark ? PAL.navy : '#fff'}">لمارية</text></g>`;
}
/** Carte de fin : logo + slogan + mention. */
function endCard(lt, note) {
  const p = ease(lt / .8);
  return `<rect width="${W}" height="${H}" fill="${PAL.navy}"/>
    <circle cx="${W / 2}" cy="760" r="${520 * p}" fill="${PAL.ocean}" opacity=".35"/>
    <g transform="translate(${W / 2} 700) scale(${.7 + .3 * p})" opacity="${p}">
      <rect x="-190" y="-190" width="380" height="380" rx="90" fill="#fff"/>
      <image href="logo.png" x="-170" y="-170" width="340" height="340"/>
    </g>
    <text x="${W / 2}" y="1080" text-anchor="middle" font-size="150" font-weight="900" fill="#fff" opacity="${p}">لمارية</text>
    <text x="${W / 2}" y="1190" text-anchor="middle" font-size="62" fill="${PAL.softTurq}" opacity="${p}" direction="rtl">البحر، ساهل.</text>
    <text x="${W / 2}" y="1260" text-anchor="middle" font-size="40" fill="${PAL.softTurq}" opacity="${p}" direction="ltr">Lmaria, la mer en toute simplicité.</text>
    ${note ? `<text x="${W / 2}" y="1700" text-anchor="middle" font-size="36" fill="#fff" opacity="${.85 * clamp((lt - .6) / .5)}" direction="rtl">${esc(note[0])}</text>
    <text x="${W / 2}" y="1752" text-anchor="middle" font-size="30" fill="${PAL.softTurq}" opacity="${.85 * clamp((lt - .6) / .5)}" direction="ltr">${esc(note[1])}</text>` : ''}`;
}

// ---------- téléphone (vrais écrans de l'app) ----------
// shot : nom de la capture (shots/<nom>.png, largeur 390 px CSS) ; y : haut de la zone (px CSS) ; hl : zone à entourer {x,y,w,h} en px CSS.
const PHONE = { x: 190, y: 150, w: 700, h: 1400, pad: 22 };
const SCALE = (PHONE.w - 2 * PHONE.pad) / 390;
function phoneLayer(st) {
  // st : { shot, y, prevShot, prevY, mix (0..1), hl, hlP, open (0..1 ouverture en cercle), ox, oy }
  const el = document.getElementById('phone');
  if (!st) { el.style.display = 'none'; return; }
  el.style.display = 'block';
  const r = st.open == null ? 2400 : 2400 * ease(st.open);
  el.style.clipPath = `circle(${r}px at ${st.ox || W / 2}px ${st.oy || H / 2}px)`;
  document.querySelectorAll('#screen img').forEach((im) => {
    const k = im.dataset.k;
    const a = k === st.shot ? st.mix ?? 1 : k === st.prevShot ? 1 - (st.mix ?? 1) : 0;
    const yy = k === st.shot ? st.y : st.prevY;
    im.style.opacity = a; im.style.transform = `translateY(${-yy * SCALE}px)`;
  });
  const hl = document.getElementById('hl');
  if (st.hl && st.hlP > 0) {
    const pulse = 1 + .03 * Math.sin(st.hlP * 12);
    hl.style.display = 'block';
    hl.style.left = st.hl.x * SCALE - 8 + 'px'; hl.style.top = (st.hl.y - st.y) * SCALE - 8 + 'px';
    hl.style.width = st.hl.w * SCALE + 16 + 'px'; hl.style.height = st.hl.h * SCALE + 16 + 'px';
    hl.style.opacity = clamp(st.hlP * 3); hl.style.transform = `scale(${pulse})`;
  } else hl.style.display = 'none';
}

/** Démonstration : suite d'étapes [{shot, y, hl, ar, fr, d}] entre t0 et t1. */
function demo(steps, lt) {
  let acc = 0, i = 0;
  for (; i < steps.length - 1; i++) { if (lt < acc + steps[i].d) break; acc += steps[i].d; }
  const s = steps[i], prev = steps[i - 1] || s, local = lt - acc;
  const same = prev.shot === s.shot;
  const y = same ? lerp(prev.y, s.y, ease(local / .9)) : s.y;
  return {
    phone: { shot: s.shot, y, prevShot: prev.shot, prevY: prev.y, mix: same ? 1 : ease(local / .5), hl: s.hl, hlP: clamp((local - .8) / 1) },
    caption: caption(s.ar, s.fr, (local - .2) / 1),
    step: i, local,
  };
}

// ---------- boucle de rendu ----------
window.ready = () => new Promise((ok) => {
  const imgs = [...document.images]; let n = 0;
  if (!imgs.length) return ok();
  imgs.forEach((im) => (im.complete ? ++n === imgs.length && ok() : im.addEventListener('load', () => ++n === imgs.length && ok())));
  if (n === imgs.length) ok();
});
window.render = (t) => {
  const EP = window.EP;
  const sc = EP.scenes.find((s) => t >= s.start && t < s.end) || EP.scenes[EP.scenes.length - 1];
  const r = sc.draw(t, t - sc.start) || {};
  document.getElementById('bg').innerHTML = r.svg || '';
  phoneLayer(r.phone || null);
  document.getElementById('fg').innerHTML = (r.caption || '') + (r.over || '') + (r.brand === false ? '' : brand(r.phone ? 1 : 0, false));
  // fondu au noir entre les scènes
  const fin = clamp((t - sc.start) / .25), fout = clamp((sc.end - t) / .25);
  document.getElementById('fade').style.opacity = sc.noFade ? 0 : 1 - Math.min(fin, fout);
};
