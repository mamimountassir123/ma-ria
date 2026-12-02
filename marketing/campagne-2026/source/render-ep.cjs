// Rend un épisode : images (30 i/s, 1080x1920) -> MP4 + musique originale + sous-titres .srt (ar, fr) + miniatures.
// Usage : node render-ep.cjs <node_modules> <numéro> [--stills 1,5,12]
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const [NM, EPN] = args;
const puppeteer = require(path.join(NM, 'puppeteer-core'));
const ffmpeg = require(path.join(NM, 'ffmpeg-static'));
const si = args.indexOf('--stills');
const stills = si >= 0 ? args[si + 1].split(',').map(Number) : null;
const FPS = 30;
const thumbOnly = args.includes('--thumb');
const ROOT = path.resolve(__dirname, '..');
const VIDEOS = path.resolve(ROOT, '..', 'videos');

const srtTime = (s) => { const ms = Math.round(s * 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };

async function thumb(page, EP) {
  // miniature : image de l'épisode + titre
  await page.evaluate((t, title) => {
    window.render(t);
    document.getElementById('fade').style.opacity = 0;
    document.getElementById('fg').innerHTML = '';
    document.getElementById('fg').insertAdjacentHTML('beforeend', `<g><rect x="40" y="1480" width="1000" height="330" rx="50" fill="#0E3B6E" opacity=".94"/>
      <rect x="40" y="1480" width="16" height="330" rx="8" fill="#F28C28"/>
      <text x="540" y="1625" text-anchor="middle" font-size="${Math.min(88, Math.floor(820 / (title[0].length * .52)))}" font-weight="900" fill="#fff" direction="rtl">${title[0]}</text>
      <text x="540" y="1730" text-anchor="middle" font-size="54" fill="#BFEDEF" direction="ltr">${title[1]}</text></g>`);
  }, EP.thumbAt, EP.title);
  const thumbDir = path.join(ROOT, 'miniatures'); fs.mkdirSync(thumbDir, { recursive: true });
  const thumbV = path.join(thumbDir, `ep${EPN}-1080x1920.jpg`);
  await page.screenshot({ path: thumbV, type: 'jpeg', quality: 90 });
  execFileSync(ffmpeg, ['-nostdin', '-y', '-loglevel', 'error', '-i', thumbV, '-filter_complex',
    '[0]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=24[b];[0]scale=-1:720[f];[b][f]overlay=(W-w)/2:0', path.join(thumbDir, `ep${EPN}-1280x720.jpg`)]);

}

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 120000, args: ['--allow-file-access-from-files', '--disable-gpu'] });
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('erreur page', e.message));
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(__dirname, 'episode.html')).href + '?ep=' + EPN, { waitUntil: 'networkidle0' });
  await page.waitForFunction(() => window.loaded === true);
  await page.evaluate(() => window.ready());
  const EP = await page.evaluate(() => ({ duration: window.EP.duration, slug: window.EP.slug, subs: window.EP.subs, thumbAt: window.EP.thumbAt, title: window.EP.title }));
  const tmp = path.join(__dirname, 'tmp'); fs.mkdirSync(tmp, { recursive: true });

  if (stills) {
    for (const x of stills) { await page.evaluate((v) => window.render(v), x); await page.screenshot({ path: path.join(tmp, `ep${EPN}-${x}.jpg`), type: 'jpeg', quality: 80 }); }
    await browser.close(); console.log('durée', EP.duration.toFixed(1), 's'); return;
  }

  const name = `lmaria-${EP.slug}-9x16`;
  if (thumbOnly) { await thumb(page, EP); await browser.close(); return; }
  const silent = path.join(tmp, `${name}-sans-son.mp4`);
  const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-an', silent], { stdio: ['pipe', 'ignore', 'pipe'] });
  let err = ''; ff.stderr.on('data', (d) => { err += d; });
  const total = Math.ceil(FPS * EP.duration);
  for (let i = 0; i < total; i++) {
    let buf;
    for (let k = 0; ; k++) {
      try { await page.evaluate((x) => window.render(x), i / FPS); buf = await page.screenshot({ type: 'jpeg', quality: 92 }); break; }
      catch (e) { if (k >= 3) throw e; console.log('  nouvel essai image', i, e.message.slice(0, 120)); await new Promise((r) => setTimeout(r, 2000)); }
    }
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.log(`image ${i}/${total}`);
  }
  ff.stdin.end();
  if ((await new Promise((r) => ff.on('close', r))) !== 0) { console.error(err.slice(-2000)); process.exit(1); }

  await thumb(page, EP);
  await browser.close();
  // musique originale + assemblage, son normalisé (-14 LUFS)
  const musicDir = path.join(ROOT, 'musique'); fs.mkdirSync(musicDir, { recursive: true });
  const wav = path.join(tmp, `ep${EPN}.wav`);
  execFileSync('node', [path.join(__dirname, 'music.cjs'), String(EP.duration), wav, String(EPN * 11 + 3)], { stdio: 'inherit' });
  execFileSync(ffmpeg, ['-nostdin', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', path.join(musicDir, `ep${EPN}.m4a`)]);
  fs.mkdirSync(VIDEOS, { recursive: true });
  const out = path.join(VIDEOS, `${name}.mp4`);
  execFileSync(ffmpeg, ['-nostdin', '-y', '-loglevel', 'error', '-i', silent, '-i', path.join(musicDir, `ep${EPN}.m4a`), '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', out]);
  fs.unlinkSync(silent); fs.unlinkSync(wav);

  // sous-titres
  const subDir = path.join(ROOT, 'sous-titres'); fs.mkdirSync(subDir, { recursive: true });
  for (const [k, idx] of [['ar', 2], ['fr', 3]]) {
    const srt = EP.subs.map((s, i) => `${i + 1}\n${srtTime(s[0])} --> ${srtTime(s[1])}\n${s[idx]}\n`).join('\n');
    fs.writeFileSync(path.join(subDir, `ep${EPN}.${k}.srt`), srt, 'utf8');
  }
  console.log('vidéo', out, EP.duration.toFixed(1) + ' s');
})().catch((e) => { console.error(e); process.exit(1); });
