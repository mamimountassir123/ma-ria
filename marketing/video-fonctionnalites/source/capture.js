const fs = require('fs');
const NM = process.env.NM;
const puppeteer = require(NM + '/puppeteer-core');
const serve = require('./serve');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv.slice(2);
const LANG = process.env.LANG_APP || 'fr';
const OUT = process.env.OUT || 'shots';
const AR = LANG !== 'fr';
const BASE = 'http://localhost:8772';

async function clickText(p, txt) {
  return p.evaluate((t) => {
    const els = Array.from(document.querySelectorAll('[role="button"],[role="tab"],[role="link"],a,button,div'));
    const e = els.reverse().find((x) => (x.textContent || '').trim() === t);
    if (e) { e.click(); return true; }
    return false;
  }, txt);
}
async function fullHeight(p) {
  return p.evaluate(() => {
    let m = 0;
    document.querySelectorAll('div').forEach((d) => {
      const cs = getComputedStyle(d);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && d.scrollHeight > d.clientHeight + 5) m = Math.max(m, d.scrollHeight - d.clientHeight);
    });
    return m;
  });
}
async function login(p) {
  await p.goto(BASE + '/auth', { waitUntil: 'networkidle2' });
  await wait(2500);
  // Mode démo : « Continuer avec Google » ouvre directement une session simulée (aucun vrai compte).
  await p.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find((x) => /Google/.test(x.textContent));
    if (b) b.click();
  });
  await wait(3000);
}
async function nav(p, url) {
  await p.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate')); }, url);
}

const S = [
  { n: 'home', u: '/', w: 14000 },
  { n: 'map', u: '/map', w: 10000 },
  { n: 'fishing', u: '/fishing', w: 9000 },
  { n: 'hourly', u: '/hourly', w: 9000 },
  { n: 'diving', u: '/diving', w: 9000 },
  { n: 'solunar', u: '/solunar', w: 6000 },
  { n: 'assistant', u: '/assistant', w: 3000, act: async (p) => { await clickText(p, AR ? 'واش البحر غادي يكون هادئ غدا في سلا؟' : 'Est-ce que la mer sera calme demain à Salé ?'); await wait(9000); } },
  { n: 'species', u: '/species', w: 4000 },
  { n: 'species-loup', u: '/species/loup', w: 6000 },
  { n: 'mesayed', u: '/mesayed', w: 5000 },
  { n: 'city-map', u: '/mesayed/city/mohammedia', w: 3000, act: async (p) => { await clickText(p, AR ? '🗺️ خريطة' : '🗺️ Carte'); await wait(8000); } },
  { n: 'spot', u: '/mesayed/city/mohammedia', w: 3000, act: async (p) => { await p.evaluate(() => { const e = Array.from(document.querySelectorAll('div')).reverse().find((x) => /^\[D/.test((x.textContent || '').trim()) && x.children.length === 0); if (e) e.click(); }); await wait(7000); } },
  { n: 'season', u: '/mesayed/season', w: 6000 },
  { n: 'community', u: '/community', w: 5000 },
  { n: 'regulation', u: '/regulation', w: 4000 },
  { n: 'calendar', u: '/calendar', w: 4000 },
  { n: 'alerts', login: '/alerts', w: 5000 },
  { n: 'new-spot', login: '/mesayed/new?city=mohammedia', w: 5000 },
  { n: 'post-new', login: '/post/new', w: 5000 },
  { n: 'logbook', login: '/logbook', w: 5000 },
  { n: 'messages', login: '/messages', w: 5000 },
  { n: 'profile', login: '/profile', w: 5000 },
  { n: 'home-ar', u: '/', w: 14000, lang: 'ar' },
];

(async () => {
  const srv = await serve(8772);
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  fs.mkdirSync(OUT, { recursive: true });
  for (const s of S) {
    if (only.length && !only.includes(s.n)) continue;
    const p = await b.newPage();
    await p.evaluateOnNewDocument((l) => { localStorage.setItem('bhar:lang', JSON.stringify(l)); localStorage.setItem('bhar:place', '"mohammedia"'); }, s.lang || LANG);
    await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
    try {
      if (s.login) { await login(p); await nav(p, s.login); }
      else await p.goto(BASE + s.u, { waitUntil: 'networkidle2', timeout: 60000 });
      await wait(s.w);
      if (s.act) await s.act(p);
      const extra = await fullHeight(p);
      if (extra > 0) { await p.setViewport({ width: 390, height: Math.min(844 + extra, 4200), deviceScaleFactor: 2 }); await wait(1500); }
      await p.screenshot({ path: OUT + '/' + s.n + '.png' });
      console.log('ok', s.n, 844 + extra, p.url());
    } catch (e) { console.log('FAIL', s.n, e.message); }
    await p.close();
  }
  await b.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
