// Monte la vidéo : timeline depuis les durées audio, piste voix off, rendu image par image, encodage MP4.
// Usage : node build.js [--stills 3,20,60]
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const NM = process.env.NM;
const puppeteer = require(NM + '/puppeteer-core');
const ffmpeg = require(NM + '/ffmpeg-static');

const FPS = 25, RATE = 44100, LEAD = 0.7, TAIL = 0.9;
const dir = __dirname;
const V = process.env.VARIANT || 'fr';
const CFG = V === 'dar' ? { scenes: 'scenes-dar.json', audio: 'audio-dar', shots: 'shots-dar', out: 'bhar-fonctionnalites-darija.mp4', rtl: true } : { scenes: 'scenes.json', audio: 'audio', shots: 'shots', out: 'bhar-fonctionnalites.mp4', rtl: false };
const scenes = JSON.parse(fs.readFileSync(path.join(dir, CFG.scenes), 'utf8'));

function readWav(file) {
  const b = fs.readFileSync(file);
  let off = 12, data = null;
  while (off < b.length) {
    const id = b.toString('ascii', off, off + 4), size = b.readUInt32LE(off + 4);
    if (id === 'data') { data = b.subarray(off + 8, off + 8 + size); break; }
    off += 8 + size;
  }
  return data;
}
function splitSubs(text, start, dur) {
  const parts = text.match(/[^.?!:؟]+[.?!:؟]?/g).map((x) => x.trim()).filter(Boolean);
  const total = parts.reduce((n, p) => n + p.length, 0);
  let a = start; return parts.map((p) => { const d = dur * p.length / total; const r = { text: p, a, b: a + d }; a += d; return r; });
}

// timeline + audio
let t = 0; const pcm = [];
const silence = (sec) => Buffer.alloc(Math.round(sec * RATE) * 2);
for (const s of scenes) {
  const data = readWav(path.join(dir, CFG.audio, s.id + '.wav'));
  const voice = data.length / 2 / RATE;
  const tail = s.id === 'outro' ? 2.5 : TAIL;
  s.start = t; s.end = t + LEAD + voice + tail;
  s.subs = splitSubs(s.say, LEAD, voice);
  pcm.push(silence(LEAD), data, silence(tail));
  t = s.end;
}
const DURATION = t;
const audio = Buffer.concat(pcm);
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + audio.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12);
hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(RATE, 24);
hdr.writeUInt32LE(RATE * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(audio.length, 40);
fs.writeFileSync(path.join(dir, 'voixoff-' + V + '.wav'), Buffer.concat([hdr, audio]));
fs.writeFileSync(path.join(dir, 'timeline-' + V + '.json'), JSON.stringify(scenes.map(({ id, start, end }) => ({ id, start: +start.toFixed(2), end: +end.toFixed(2) })), null, 1));
console.log('duration', DURATION.toFixed(1), 's');

const args = process.argv.slice(2);
const si = args.indexOf('--stills');
const stills = si >= 0 ? args[si + 1].split(',').map(Number) : null;

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.goto('file:///' + path.join(dir, 'compose.html').replace(/\\/g, '/'), { waitUntil: 'load' });
  await page.evaluate((tl) => window.setup(tl), { scenes, shots: CFG.shots, rtl: CFG.rtl });
  if (stills) {
    for (const x of stills) { await page.evaluate((v) => window.render(v), x); await page.screenshot({ path: path.join(dir, `still-${V}-${x}.jpg`), type: 'jpeg', quality: 85 }); }
    await browser.close(); return;
  }
  const out = path.join(dir, CFG.out);
  const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', path.join(dir, 'voixoff-' + V + '.wav'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'pipe'] });
  let err = ''; ff.stderr.on('data', (d) => { err += d; });
  const total = Math.ceil(FPS * DURATION);
  const load = async () => {
    await page.goto('file:///' + path.join(dir, 'compose.html').replace(/\\/g, '/'), { waitUntil: 'load' });
    await page.evaluate((tl) => window.setup(tl), { scenes, shots: CFG.shots, rtl: CFG.rtl });
  };
  for (let i = 0; i < total; i++) {
    let buf = null;
    for (let attempt = 0; !buf; attempt++) {
      try {
        await page.evaluate((x) => window.render(x), i / FPS);
        buf = await page.screenshot({ type: 'jpeg', quality: 92 });
      } catch (e) {
        if (attempt >= 3) throw e;
        console.log(`frame ${i}: ${e.message} — rechargement`);
        await load();
      }
    }
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 500 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  await browser.close();
  if (code !== 0) { console.error(err.slice(-2000)); process.exit(1); }
  console.log('written', out);
})().catch((e) => { console.error(e); process.exit(1); });
