// Captures des écrans réels de Lmaria (build Web) pour la vidéo explicative.
// Prévisions : vraies données Open-Meteo au moment de la capture. Spots : données illustratives (promoSeed).
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const SHOTS = path.join(ROOT, 'shots2');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv[2] ? process.argv[2].split(',') : null;

const srv = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

const clickText = (page, want) => page.evaluate((w) => {
  const els = Array.from(document.querySelectorAll('[role="button"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"]'));
  const el = els.find((e) => (e.textContent || '').trim().includes(w));
  if (el) { el.click(); return true; }
  return false;
}, want);

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((ok) => srv.listen(8767, ok));
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--lang=ar-MA'] });
  const shots = [
    { name: 'home', url: '/', h: 3000, wait: 9000 },
    { name: 'hourly', url: '/hourly', h: 2000, wait: 8000 },
    { name: 'fishing', url: '/fishing', h: 2600, wait: 9000 },
    { name: 'map', url: '/map', h: 844, wait: 10000 },
    { name: 'mesayed', url: '/mesayed', h: 1500, wait: 4000 },
    { name: 'city-map', url: '/mesayed/city/mohammedia?view=map', h: 844, wait: 9000 },
    { name: 'spot', url: '/mesayed/promo-1', h: 2700, wait: 8000 },
    { name: 'species', url: '/species', h: 1800, wait: 5000 },
    { name: 'season', url: '/mesayed/season', h: 1400, wait: 7000 },
    { name: 'alerts', url: '/alerts', h: 1600, wait: 5000 },
    { name: 'new', url: '/auth', h: 1700, wait: 3000, form: true },
  ].filter((s) => !only || only.includes(s.name));
  for (const s of shots) {
    const page = await browser.newPage();
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('bhar:lang', '"dar"'); localStorage.setItem('bhar:place', '"mohammedia"'); } catch {} });
    await page.setViewport({ width: 390, height: s.h, deviceScaleFactor: 3 });
    await page.goto('http://localhost:8767' + s.url, { waitUntil: 'networkidle2', timeout: 90000 });
    await wait(s.wait);
    if (s.form) {
      await clickText(page, 'Google');
      await wait(2500);
      await page.evaluate(() => { window.history.pushState({}, '', '/mesayed/new?city=mohammedia'); window.dispatchEvent(new PopStateEvent('popstate', { state: {} })); });
      await wait(3500);
      const input = await page.$('input');
      if (input) { await input.click(); await page.keyboard.type('الصخور ديالي', { delay: 15 }); }
      await page.evaluate(() => {
        const want = ['القصبة', 'السبينينغ'];
        for (const el of Array.from(document.querySelectorAll('[role="button"],[role="checkbox"],[role="radio"]'))) {
          const t = (el.textContent || '').trim();
          if (want.includes(t)) { el.click(); want.splice(want.indexOf(t), 1); }
        }
        document.activeElement && document.activeElement.blur();
      });
    }
    // Le bandeau « mode démo » est remplacé dans la vidéo par la mention « صور توضيحية » sur les écrans illustratifs.
    await page.addStyleTag({ content: '[role="alert"]{display:none!important}' });
    await wait(900);
    await page.screenshot({ path: path.join(SHOTS, s.name + '.png') });
    console.log('ok', s.name);
    await page.close();
  }
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
