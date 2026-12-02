// Compilation : les 7 épisodes bout à bout (même encodage -> copie sans réencodage) + sous-titres décalés.
// Usage : node compile.cjs <node_modules>
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ffmpeg = require(path.join(process.argv[2], 'ffmpeg-static'));
const ROOT = path.resolve(__dirname, '..'), VIDEOS = path.resolve(ROOT, '..', 'videos');
const EPS = [
  [1, 'ep1-surfcasting-spinning'], [2, 'ep2-ca-ne-mord-pas'], [3, 'ep3-appat-montage'], [4, 'ep4-mer-trop-forte'],
  [5, 'ep5-apnee'], [6, 'ep6-surf-baignade'], [7, 'ep7-decouvrir-lmaria'],
];
const dur = (f) => { let s = ''; try { execFileSync(ffmpeg, ['-nostdin', '-i', f], { stdio: 'pipe' }); } catch (e) { s = String(e.stderr); }
  const m = s.match(/Duration: (\d+):(\d+):([\d.]+)/); return +m[1] * 3600 + +m[2] * 60 + +m[3]; };
const parse = (t) => { const [h, m, r] = t.split(':'); const [s, ms] = r.split(','); return +h * 3600 + +m * 60 + +s + +ms / 1000; };
const fmt = (x) => { const ms = Math.round(x * 1000); return `${String(Math.floor(ms / 3600000)).padStart(2, '0')}:${String(Math.floor(ms / 60000) % 60).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

const list = path.join(__dirname, 'tmp', 'concat.txt');
fs.mkdirSync(path.dirname(list), { recursive: true });
const files = EPS.map(([, slug]) => path.join(VIDEOS, `lmaria-${slug}-9x16.mp4`));
fs.writeFileSync(list, files.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
const out = path.join(VIDEOS, 'lmaria-compilation-9x16.mp4');
execFileSync(ffmpeg, ['-nostdin', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' });

for (const lang of ['ar', 'fr']) {
  let off = 0, n = 0; const all = [];
  EPS.forEach(([id], k) => {
    const srt = fs.readFileSync(path.join(ROOT, 'sous-titres', `ep${id}.${lang}.srt`), 'utf8').trim().split(/\r?\n\r?\n/);
    for (const block of srt) {
      const lines = block.split(/\r?\n/); const [a, b] = lines[1].split(' --> ');
      all.push(`${++n}\n${fmt(parse(a) + off)} --> ${fmt(parse(b) + off)}\n${lines.slice(2).join('\n')}\n`);
    }
    off += dur(files[k]);
  });
  fs.writeFileSync(path.join(ROOT, 'sous-titres', `compilation.${lang}.srt`), all.join('\n'), 'utf8');
}
console.log('compilation', out, dur(out).toFixed(1) + ' s');
