// Captures des vrais écrans de Lmaria (build Web de la branche ma-ria), en darija, lieu : Mohammedia.
// Les prévisions sont les vraies données Open-Meteo au moment de la capture (date notée dans shots/infos.json).
// Usage : node capture-app.cjs <node_modules> <dossier build web> [noms,séparés,par,virgule]
const http = require('http');
const fs = require('fs');
const path = require('path');

const [NM, DIST_ARG, ONLY] = process.argv.slice(2);
const DIST = path.resolve(DIST_ARG);
const puppeteer = require(path.join(NM, 'puppeteer-core'));
const SHOTS = path.join(__dirname, 'shots');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// click : texte exact d'un bouton à toucher avant la capture
const LIST = [
  { name: 'home', url: '/', h: 4200, wait: 10000 },
  { name: 'why', url: '/', h: 1800, wait: 10000, click: 'ⓘ' },
  { name: 'hourly', url: '/hourly', h: 2400, wait: 9000 },
  { name: 'solunar', url: '/solunar', h: 1600, wait: 7000 },
  { name: 'fishing', url: '/fishing', h: 2800, wait: 9000 },
  { name: 'fishing-surfcasting', url: '/fishing', h: 1600, wait: 9000, clickHas: 'السيرف' },
  { name: 'fishing-shore', url: '/fishing', h: 1600, wait: 9000, clickHas: 'الصيد من الشط' },
  { name: 'diving', url: '/diving', h: 3000, wait: 10000 },
  { name: 'swim', url: '/leisure?mode=swim', h: 2200, wait: 9000 },
  { name: 'surf', url: '/leisure?mode=surf', h: 2200, wait: 9000 },
  { name: 'apnea', url: '/leisure?mode=apnea', h: 2200, wait: 9000 },
  { name: 'map', url: '/map', h: 844, wait: 10000 },
  { name: 'community', url: '/community', h: 2400, wait: 9000 },
  { name: 'mesayed', url: '/mesayed', h: 2000, wait: 6000 },
  { name: 'season', url: '/mesayed/season', h: 2600, wait: 8000 },
  { name: 'species', url: '/species', h: 2000, wait: 6000 },
  { name: 'species-dorade', url: '/species/dorade-royale', h: 3000, wait: 6000 },
  { name: 'guide-surfcasting', url: '/guide/surfcasting', h: 3000, wait: 6000 },
].filter((s) => !ONLY || ONLY.split(',').includes(s.name));

const srv = http.createServer((req, res) => {
  let f = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((ok) => srv.listen(8770, ok));
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--lang=ar-MA'] });
  for (const s of LIST) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.log('  erreur', s.name, e.message.slice(0, 160)));
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('bhar:lang', '"dar"'); localStorage.setItem('bhar:place', '"mohammedia"'); } catch {} });
    await page.setViewport({ width: 390, height: s.h, deviceScaleFactor: 3 });
    await page.goto('http://localhost:8770' + s.url, { waitUntil: 'networkidle2', timeout: 90000 });
    await wait(s.wait);
    if (s.click) {
      await page.evaluate((w) => { const el = [...document.querySelectorAll('[role="button"]')].find((e) => (e.textContent || '').trim() === w); if (el) el.click(); }, s.click);
      await wait(1200);
    }
    if (s.clickHas) {
      const ok = await page.evaluate((w) => { const el = [...document.querySelectorAll('[role="button"],[role="radio"],[role="tab"]')].find((e) => (e.textContent || '').trim().startsWith(w)); if (el) el.click(); return !!el; }, s.clickHas);
      console.log('  clic', s.clickHas, ok); await wait(2500);
    }
    const len = (await page.evaluate(() => document.body.innerText)).length;
    await page.screenshot({ path: path.join(SHOTS, s.name + '.png') });
    console.log('ok', s.name, len, 'caractères');
    await page.close();
  }
  fs.writeFileSync(path.join(SHOTS, 'infos.json'), JSON.stringify({ captured: new Date().toISOString(), place: 'mohammedia', lang: 'dar' }, null, 1));
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
