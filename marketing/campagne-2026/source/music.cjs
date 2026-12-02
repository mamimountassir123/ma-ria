// Musique originale synthétisée (aucun échantillon externe) : groove joyeux d'inspiration marocaine.
// Darbouka (doum / tek / ka), mains frappées, basse, mélodie pincée façon oud (Karplus-Strong) en mode hijaz sur ré.
// Usage : node music.cjs <durée en s> <sortie.wav> [graine]
const fs = require('fs');

const DUR = +process.argv[2] || 50, OUT = process.argv[3] || 'music.wav', SEED = +process.argv[4] || 7;
const SR = 44100, N = Math.ceil(DUR * SR), BPM = 104, BEAT = 60 / BPM, STEP = BEAT / 4;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = SEED; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const add = (buf, i, v) => { if (i >= 0 && i < N) buf[i] += v; };
const put = (i, v, pan = 0) => { add(L, i, v * (1 - Math.max(0, pan))); add(R, i, v * (1 + Math.min(0, pan))); };

// --- percussions ---
function doum(t0, g = 1) { // grave : sinus avec chute de hauteur
  const s = Math.floor(t0 * SR);
  for (let k = 0; k < SR * .35; k++) { const t = k / SR; const f = 70 + 90 * Math.exp(-t * 30); put(s + k, g * .9 * Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9)); }
}
function tek(t0, g = 1, pan = .2) { // claquant : bruit filtré + petit ton aigu
  const s = Math.floor(t0 * SR); let y = 0, x1 = 0;
  for (let k = 0; k < SR * .09; k++) { const t = k / SR; const x = rnd() * 2 - 1; const hp = x - x1; x1 = x; y = .6 * y + .4 * hp;
    put(s + k, g * (.55 * y + .25 * Math.sin(2 * Math.PI * 1900 * t)) * Math.exp(-t * 55), pan); }
}
function clap(t0, g = 1) {
  const s = Math.floor(t0 * SR);
  for (const d of [0, .011, .022]) for (let k = 0; k < SR * .12; k++) { const t = k / SR; put(s + Math.floor(d * SR) + k, g * .22 * (rnd() * 2 - 1) * Math.exp(-t * 40), -.3); }
}
// --- basse ---
function bass(t0, f, len, g = 1) {
  const s = Math.floor(t0 * SR);
  for (let k = 0; k < SR * len; k++) { const t = k / SR; const env = Math.min(1, t * 200) * Math.exp(-t * 3);
    put(s + k, g * .32 * env * (Math.sin(2 * Math.PI * f * t) + .3 * Math.sin(4 * Math.PI * f * t))); }
}
// --- corde pincée (Karplus-Strong) ---
function pluck(t0, f, len, g = 1, pan = -.15) {
  const s = Math.floor(t0 * SR), p = Math.max(2, Math.round(SR / f)); const buf = new Float32Array(p);
  for (let k = 0; k < p; k++) buf[k] = rnd() * 2 - 1;
  let idx = 0;
  for (let k = 0; k < SR * len; k++) { const a = buf[idx], b = buf[(idx + 1) % p]; const v = .4985 * (a + b); buf[idx] = v; idx = (idx + 1) % p;
    put(s + k, g * .38 * a * Math.min(1, (SR * len - k) / 2000), pan); }
}

// Mode hijaz sur ré : ré mi♭ fa♯ sol la si♭ do ré
const D4 = 293.66; const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12];
const note = (deg, oct = 0) => D4 * Math.pow(2, (HIJAZ[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + oct)) / 12);
// Phrases (degrés, durée en pas de double-croche)
const PHRASES = [
  [[4, 2], [5, 2], [4, 2], [2, 2], [1, 4], [0, 4]],
  [[0, 2], [1, 2], [2, 2], [3, 2], [4, 4], [4, 4]],
  [[7, 2], [6, 2], [5, 2], [4, 2], [5, 2], [4, 2], [2, 4]],
  [[2, 2], [1, 2], [2, 2], [4, 2], [1, 4], [0, 4]],
];
const BASS = [0, 0, 3, 4]; // ré ré sol la par mesure

const bars = Math.ceil(DUR / (BEAT * 4));
for (let b = 0; b < bars; b++) {
  const t = b * BEAT * 4; if (t > DUR - .5) break;
  const intro = b < 2, outro = t > DUR - BEAT * 8;
  // darbouka : D . t k | t . D . | D . t k | t k t .
  const pat = ['D', '', 't', 'k', 't', '', 'D', '', 'D', '', 't', 'k', 't', 'k', 't', ''];
  pat.forEach((x, i) => { const tt = t + i * STEP; if (x === 'D') doum(tt, intro ? .6 : 1); else if (x === 't') tek(tt, .9); else if (x === 'k') tek(tt, .45, -.3); });
  if (!intro) { clap(t + BEAT, .9); clap(t + 3 * BEAT, .9); }
  if (!intro) { const root = note(BASS[b % 4], -2); bass(t, root, BEAT * 1.5); bass(t + BEAT * 2, root, BEAT * .8); bass(t + BEAT * 3, root * 1.5, BEAT * .8); }
  if (!intro && !outro) { let tt = t; for (const [deg, st] of PHRASES[b % 4]) { pluck(tt, note(deg), st * STEP + .25, .9); tt += st * STEP; } }
  if (outro || intro) pluck(t, note(0), BEAT * 3, .7);
}
// fin : accord pincé
const end = DUR - 2.2; [0, 2, 4, 7].forEach((d, i) => pluck(end + i * .04, note(d), 2.1, .8));

// normalisation + fondu de sortie
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const out = Buffer.alloc(44 + N * 4);
out.write('RIFF', 0); out.writeUInt32LE(36 + N * 4, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / (SR * 1.5));
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] / peak * .9 * fade)) * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] / peak * .9 * fade)) * 32767), 46 + i * 4);
}
fs.writeFileSync(OUT, out);
console.log('musique', OUT, DUR + ' s');
