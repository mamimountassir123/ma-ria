// Capture des écrans réels de BHAR (build Web + données illustratives) pour la vidéo.
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const SHOTS = path.join(ROOT, 'shots');
const BROWSER = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };

function serve(port) {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      let f = path.join(DIST, p);
      if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(port, () => ok(srv));
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.mkdirSync(path.join(DIST, 'promo'), { recursive: true });
  const browser = await puppeteer.launch({ executablePath: BROWSER, headless: true, args: ['--lang=ar-MA'] });

  // 1) photos illustratives des spots
  const sc = await browser.newPage();
  await sc.setViewport({ width: 780, height: 540, deviceScaleFactor: 1 });
  await sc.goto('file:///' + path.join(ROOT, 'scenes.html').replace(/\\/g, '/'));
  for (const i of [1, 2, 3]) {
    const el = await sc.$('#s' + i);
    await el.screenshot({ path: path.join(DIST, 'promo', `spot${i}.jpg`), type: 'jpeg', quality: 90 });
  }
  await sc.close();

  // 2) écrans de l'app
  const srv = await serve(8765);
  const shots = [
    { name: 'mesayed', url: '/mesayed', h: 1500, wait: 3500 },
    { name: 'city-map', url: '/mesayed/city/mohammedia?view=map', h: 844, wait: 9000 },
    { name: 'spot', url: '/mesayed/promo-1', h: 2700, wait: 8000 },
    { name: 'season', url: '/mesayed/season', h: 1400, wait: 7000 },
    { name: 'new', url: '/mesayed/new?city=mohammedia', h: 1700, wait: 4000, fill: true },
  ];
  for (const s of shots) {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('bhar:lang', '"dar"'); localStorage.setItem('bhar:place', '"mohammedia"'); } catch {} });
    await page.setViewport({ width: 390, height: s.h, deviceScaleFactor: 3 });
    await page.goto('http://localhost:8765' + s.url, { waitUntil: 'networkidle2', timeout: 60000 });
    await wait(s.wait);
    // Le bandeau « mode démo » est remplacé dans la vidéo par la mention « صور توضيحية ».
    await page.addStyleTag({ content: '[role="alert"]{display:none!important}' });
    if (s.fill) {
      const input = await page.$('input');
      if (input) { await input.click(); await page.keyboard.type('الصخور ديالي', { delay: 20 }); }
      await page.evaluate(() => {
        const want = ['القصبة', 'السبينينغ'];
        for (const el of Array.from(document.querySelectorAll('[role="button"],[role="checkbox"],[role="radio"],div'))) {
          if (want.includes((el.textContent || '').trim()) && el.children.length <= 1) { el.click(); want.splice(want.indexOf(el.textContent.trim()), 1); }
        }
      });
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    await wait(800);
    await page.screenshot({ path: path.join(SHOTS, s.name + '.png') });
    console.log('ok', s.name);
    await page.close();
  }
  srv.close();
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
