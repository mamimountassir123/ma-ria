// Rend compose.html image par image (30 i/s) et encode en MP4 H.264 1080x1920 sans son.
// Usage : node render.js [sortie.mp4] [--stills 1,5,12]
const path = require('path');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');
const ffmpeg = require('ffmpeg-static');

const FPS = 30, DURATION = 60;
const args = process.argv.slice(2);
const stillsArg = args.indexOf('--stills');
const stills = stillsArg >= 0 ? args[stillsArg + 1].split(',').map(Number) : null;
const fi = args.indexOf('--f'); const F = fi >= 0 ? args[fi + 1] : '45';
const SIZE = { '45': [1080, 1350], '916': [1080, 1920], '169': [1920, 1080] }[F];
const out = path.join(__dirname, 'lmaria-' + F + '.mp4');

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage();
  await page.setViewport({ width: SIZE[0], height: SIZE[1], deviceScaleFactor: 1 });
  await page.goto('file:///' + path.join(__dirname, 'compose3.html').replace(/\\/g, '/') + '?f=' + F, { waitUntil: 'networkidle0' });
  await page.evaluate(() => window.ready());

  if (stills) {
    for (const t of stills) {
      await page.evaluate((x) => window.render(x), t);
      await page.screenshot({ path: path.join(__dirname, `s3-${F}-${t}.jpg`), type: 'jpeg', quality: 85 });
    }
    await browser.close();
    return;
  }

  const ff = spawn(ffmpeg, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', '-an', out], { stdio: ['pipe', 'inherit', 'pipe'] });
  let err = ''; ff.stderr.on('data', (d) => { err += d; });
  const total = FPS * DURATION;
  for (let i = 0; i < total; i++) {
    await page.evaluate((x) => window.render(x), i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(`frame ${i}/${total}`);
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  await browser.close();
  if (code !== 0) { console.error(err.slice(-2000)); process.exit(1); }
  console.log('written', out);
})().catch((e) => { console.error(e); process.exit(1); });
