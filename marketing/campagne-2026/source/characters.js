// Personnages de la campagne Lmaria (dessin vectoriel plat, SVG).
// Chaque fonction renvoie un <g> dont l'origine (0,0) est entre les pieds ; hauteur ≈ 700 px.
// Options de pose communes : armL / armR (degrés, 0 = bras le long du corps, positif = vers l'avant/haut),
// mouth ('smile' | 'open' | 'o' | 'flat' | 'grin'), blink (0..1), look (-1..1, regard gauche/droite), bob (px).
/* eslint-disable no-unused-vars */
const PAL = {
  navy: '#0E3B6E', ocean: '#1673B8', turquoise: '#3FC1C9', softTurq: '#BFEDEF', orange: '#F28C28',
  sand: '#F1D9A7', white: '#FFFFFF', ink: '#1B2B3A', skin1: '#C98B5E', skin2: '#B9784C', skin3: '#D9A07A',
};

function eyes(o) {
  const b = 1 - (o.blink || 0), lx = (o.look || 0) * 6;
  const eye = (x) => `
    <ellipse cx="${x}" cy="-600" rx="17" ry="${Math.max(1.5, 21 * b)}" fill="#fff" stroke="${PAL.ink}" stroke-width="3"/>
    ${b > .3 ? `<circle cx="${x + lx}" cy="-597" r="9" fill="${PAL.ink}"/><circle cx="${x + lx + 3}" cy="-601" r="3" fill="#fff"/>` : ''}`;
  return eye(-36) + eye(36);
}
function mouth(kind, y = -545) {
  switch (kind) {
    case 'open': return `<path d="M-26 ${y} Q0 ${y + 38} 26 ${y} Z" fill="#6B1F1F" stroke="${PAL.ink}" stroke-width="3"/><path d="M-14 ${y + 14} Q0 ${y + 26} 14 ${y + 14}" fill="#E86A6A"/>`;
    case 'o': return `<ellipse cx="0" cy="${y + 8}" rx="12" ry="15" fill="#6B1F1F" stroke="${PAL.ink}" stroke-width="3"/>`;
    case 'flat': return `<path d="M-20 ${y + 6} L20 ${y + 6}" stroke="${PAL.ink}" stroke-width="5" stroke-linecap="round"/>`;
    case 'grin': return `<path d="M-32 ${y - 4} Q0 ${y + 34} 32 ${y - 4} Z" fill="#fff" stroke="${PAL.ink}" stroke-width="3"/>`;
    default: return `<path d="M-24 ${y} Q0 ${y + 24} 24 ${y}" fill="none" stroke="${PAL.ink}" stroke-width="5" stroke-linecap="round"/>`;
  }
}
function arm(side, angle, color, skin, hand = '') {
  const x = side * 82, a = side * -angle;
  return `<g transform="translate(${x} -445) rotate(${a})">
    <rect x="-21" y="-8" width="42" height="190" rx="21" fill="${color}" stroke="${PAL.ink}" stroke-width="4"/>
    <circle cx="0" cy="190" r="24" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/>${hand}</g>`;
}
function legs(pants, shoes, opts = {}) {
  const sh = opts.shorts ? 120 : 245, skin = opts.skin;
  return `
    ${opts.shorts ? `<rect x="-52" y="-150" width="38" height="140" rx="18" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/><rect x="14" y="-150" width="38" height="140" rx="18" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/>` : ''}
    <rect x="-58" y="-255" width="50" height="${sh}" rx="22" fill="${pants}" stroke="${PAL.ink}" stroke-width="4"/>
    <rect x="8" y="-255" width="50" height="${sh}" rx="22" fill="${pants}" stroke="${PAL.ink}" stroke-width="4"/>
    ${opts.fins
      ? `<path d="M-40 -14 l-60 22 q-20 8 0 14 l78 -4 z" fill="${shoes}" stroke="${PAL.ink}" stroke-width="4"/><path d="M40 -14 l60 22 q20 8 0 14 l-78 -4 z" fill="${shoes}" stroke="${PAL.ink}" stroke-width="4"/>`
      : `<ellipse cx="-38" cy="-10" rx="40" ry="18" fill="${shoes}" stroke="${PAL.ink}" stroke-width="4"/><ellipse cx="38" cy="-10" rx="40" ry="18" fill="${shoes}" stroke="${PAL.ink}" stroke-width="4"/>`}`;
}
function headBase(skin) {
  return `
    <rect x="-20" y="-505" width="40" height="45" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/>
    <circle cx="-94" cy="-588" r="19" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/>
    <circle cx="94" cy="-588" r="19" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/>
    <circle cx="0" cy="-590" r="96" fill="${skin}" stroke="${PAL.ink}" stroke-width="4"/>
    <circle cx="-58" cy="-560" r="13" fill="#E9806A" opacity=".35"/><circle cx="58" cy="-560" r="13" fill="#E9806A" opacity=".35"/>
    <path d="M-6 -585 Q0 -562 10 -568" fill="none" stroke="${PAL.ink}" stroke-width="4" stroke-linecap="round"/>`;
}
const phone = `<g transform="translate(-18 185) rotate(10)"><rect x="0" y="-18" width="38" height="66" rx="8" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="3"/><rect x="5" y="-12" width="28" height="50" rx="4" fill="${PAL.turquoise}"/></g>`;
const rod = (len = 420) => `<g transform="translate(0 190) rotate(-160)"><line x1="0" y1="0" x2="0" y2="${len}" stroke="#3A2A1A" stroke-width="7" stroke-linecap="round"/><circle cx="0" cy="40" r="14" fill="#555" stroke="${PAL.ink}" stroke-width="3"/></g>`;

/** Si Hamid : pêcheur expérimenté, bonnet bleu marine, veste orange, moustache grise. */
function siHamid(o = {}) {
  const sk = PAL.skin2;
  return `<g transform="translate(0 ${o.bob || 0})">
    ${legs(PAL.navy, '#4A3426')}
    ${arm(-1, o.armL || 0, PAL.orange, sk, o.rodL ? rod(o.rodL) : '')}
    <rect x="-86" y="-475" width="172" height="250" rx="52" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="4"/>
    <path d="M0 -470 L0 -232" stroke="#C96A12" stroke-width="5"/><path d="M-40 -472 L0 -430 L40 -472" fill="#fff" stroke="${PAL.ink}" stroke-width="4"/>
    <rect x="-70" y="-330" width="44" height="34" rx="8" fill="#E07A16" stroke="${PAL.ink}" stroke-width="3"/><rect x="26" y="-330" width="44" height="34" rx="8" fill="#E07A16" stroke="${PAL.ink}" stroke-width="3"/>
    ${arm(1, o.armR || 0, PAL.orange, sk, o.phone !== false ? phone : '')}
    ${headBase(sk)}
    ${eyes(o)}
    <path d="M-60 -636 l42 6 M18 -630 l42 -6" stroke="#8E8E8E" stroke-width="9" stroke-linecap="round"/>
    <path d="M-62 -552 Q-30 -578 0 -560 Q30 -578 62 -552 Q40 -540 0 -548 Q-40 -540 -62 -552 Z" fill="#9A9A9A" stroke="${PAL.ink}" stroke-width="3"/>
    ${mouth(o.mouth, -530)}
    <path d="M-100 -615 Q-98 -705 0 -712 Q98 -705 100 -615 Z" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="4"/>
    <rect x="-104" y="-640" width="208" height="38" rx="16" fill="#174E8C" stroke="${PAL.ink}" stroke-width="4"/>
    <circle cx="0" cy="-718" r="16" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="3"/>
  </g>`;
}

/** Simo : jeune pêcheur pressé, casquette à l'envers, sweat turquoise, canne de spinning. */
function simo(o = {}) {
  const sk = PAL.skin3;
  return `<g transform="translate(0 ${o.bob || 0})">
    ${legs('#3E6EA8', '#FFFFFF')}
    ${arm(-1, o.armL || 0, PAL.turquoise, sk)}
    <rect x="-84" y="-472" width="168" height="248" rx="50" fill="${PAL.turquoise}" stroke="${PAL.ink}" stroke-width="4"/>
    <path d="M-52 -330 h104 v44 q0 18 -18 18 h-68 q-18 0 -18 -18 z" fill="#2FA6AE" stroke="${PAL.ink}" stroke-width="3"/>
    <path d="M-22 -468 v46 M22 -468 v46" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    ${arm(1, o.armR || 0, PAL.turquoise, sk, o.rod !== false ? rod(o.rodLen || 460) : '')}
    ${headBase(sk)}
    ${eyes(o)}
    <path d="M-60 -640 l40 -4 M20 -644 l40 4" stroke="${PAL.ink}" stroke-width="7" stroke-linecap="round"/>
    ${mouth(o.mouth, -540)}
    <path d="M-98 -612 Q-96 -700 0 -704 Q96 -700 98 -612 Z" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="4"/>
    <path d="M60 -640 q70 -10 96 18 q-40 12 -92 4 z" fill="${PAL.navy}" stroke="${PAL.ink}" stroke-width="4"/>
    <rect x="-30" y="-690" width="60" height="22" rx="8" fill="${PAL.orange}"/>
  </g>`;
}

/** Karim : apnéiste formé, combinaison noire et bleue, masque sur le front, palmes, barbe courte. */
function karim(o = {}) {
  const sk = PAL.skin1, suit = '#1E2530';
  return `<g transform="translate(0 ${o.bob || 0})">
    ${legs(suit, PAL.ocean, { fins: true })}
    ${arm(-1, o.armL || 0, suit, sk)}
    <rect x="-84" y="-472" width="168" height="250" rx="50" fill="${suit}" stroke="${PAL.ink}" stroke-width="4"/>
    <path d="M-84 -400 Q0 -360 84 -400" stroke="${PAL.ocean}" stroke-width="14" fill="none"/>
    <path d="M-72 -300 L-72 -230 M72 -300 L72 -230" stroke="${PAL.turquoise}" stroke-width="8"/>
    ${arm(1, o.armR || 0, suit, sk)}
    ${headBase(sk)}
    <path d="M-92 -560 Q-90 -480 0 -486 Q90 -480 92 -560 Q60 -520 0 -522 Q-60 -520 -92 -560 Z" fill="#2A1A14" opacity=".85"/>
    <path d="M-96 -610 Q-96 -692 0 -694 Q96 -692 96 -610 Q60 -650 0 -648 Q-60 -650 -96 -610 Z" fill="#2A1A14" stroke="${PAL.ink}" stroke-width="4"/>
    ${eyes(o)}
    <path d="M-60 -638 l40 -2 M20 -640 l40 2" stroke="#2A1A14" stroke-width="8" stroke-linecap="round"/>
    ${mouth(o.mouth, -538)}
    <rect x="-104" y="-668" width="208" height="16" rx="8" fill="${PAL.ocean}" stroke="${PAL.ink}" stroke-width="3"/>
    <rect x="-62" y="-704" width="124" height="52" rx="22" fill="${PAL.softTurq}" stroke="${PAL.ink}" stroke-width="5" opacity=".95"/>
    <path d="M0 -704 v52" stroke="${PAL.ink}" stroke-width="4"/>
  </g>`;
}

/** Yassine : surfeur, cheveux bouclés, t-shirt blanc, short orange, planche. */
function yassine(o = {}) {
  const sk = PAL.skin2;
  const curls = [[-80, -640], [-50, -675], [-10, -690], [30, -684], [66, -660], [88, -625], [-92, -605], [92, -600]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30" fill="#24150F" stroke="${PAL.ink}" stroke-width="3"/>`).join('');
  return `<g transform="translate(0 ${o.bob || 0})">
    ${o.board !== false ? `<g transform="translate(-150 -330) rotate(-8)"><ellipse cx="0" cy="0" rx="62" ry="330" fill="${PAL.softTurq}" stroke="${PAL.ink}" stroke-width="5"/><path d="M0 -320 L0 320" stroke="${PAL.orange}" stroke-width="10"/></g>` : ''}
    ${legs(PAL.orange, '#E7C9A0', { shorts: true, skin: sk })}
    ${arm(-1, o.armL ?? 25, sk, sk)}
    <rect x="-82" y="-470" width="164" height="235" rx="50" fill="#fff" stroke="${PAL.ink}" stroke-width="4"/>
    <path d="M-40 -380 q20 -24 40 0 t40 0" stroke="${PAL.ocean}" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${arm(1, o.armR || 0, sk, sk)}
    ${headBase(sk)}
    ${curls}
    ${eyes(o)}
    <path d="M-58 -640 l38 -2 M20 -642 l38 2" stroke="#24150F" stroke-width="7" stroke-linecap="round"/>
    ${mouth(o.mouth || 'grin', -545)}
  </g>`;
}

/** Poissons : 'loup' (bar, allongé, gris-bleu) et 'dorade' (dorade royale, ronde, bande dorée). */
function fish(kind, o = {}) {
  const loup = kind === 'loup';
  const body = loup ? '#8FA9BF' : '#C9D3DB', belly = loup ? '#DCE6EE' : '#EEF2F5';
  const rx = loup ? 150 : 120, ry = loup ? 68 : 85, f = o.flip ? -1 : 1;
  return `<g transform="scale(${f} 1) translate(0 ${o.bob || 0})">
    <path d="M${rx - 20} 0 L${rx + 70} -60 L${rx + 55} 0 L${rx + 70} 60 Z" fill="${body}" stroke="${PAL.ink}" stroke-width="4"/>
    ${loup ? `<path d="M-40 ${-ry + 8} l20 -42 l14 40 l16 -40 l14 40 l16 -38 l10 40 z" fill="${body}" stroke="${PAL.ink}" stroke-width="4"/>` : `<path d="M-60 ${-ry + 12} Q0 ${-ry - 50} 60 ${-ry + 12} Z" fill="${body}" stroke="${PAL.ink}" stroke-width="4"/>`}
    <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="${body}" stroke="${PAL.ink}" stroke-width="4"/>
    <path d="M${-rx + 30} 20 Q0 ${ry - 6} ${rx - 30} 20" fill="${belly}" opacity=".9"/>
    ${loup ? '' : `<path d="M-70 -62 Q-62 -20 -66 30" stroke="#E2B33C" stroke-width="12" fill="none" stroke-linecap="round"/>`}
    <path d="M10 -20 q20 30 0 60" stroke="${PAL.ink}" stroke-width="4" fill="none" opacity=".5"/>
    <ellipse cx="${-rx + 52}" cy="-18" rx="24" ry="${26 * (1 - (o.blink || 0)) + 2}" fill="#fff" stroke="${PAL.ink}" stroke-width="3"/>
    ${(o.blink || 0) < .7 ? `<circle cx="${-rx + 46}" cy="-16" r="11" fill="${PAL.ink}"/><circle cx="${-rx + 42}" cy="-21" r="4" fill="#fff"/>` : ''}
    ${o.mouth === 'open' ? `<ellipse cx="${-rx + 12}" cy="22" rx="14" ry="12" fill="#6B1F1F" stroke="${PAL.ink}" stroke-width="3"/>` : `<path d="M${-rx + 4} 20 q14 10 26 0" stroke="${PAL.ink}" stroke-width="4" fill="none" stroke-linecap="round"/>`}
    <path d="M-10 30 q-30 30 -10 50 q20 -10 30 -40" fill="${body}" stroke="${PAL.ink}" stroke-width="3"/>
  </g>`;
}
