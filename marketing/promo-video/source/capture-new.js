// Capture du formulaire « شارك مكاناً » : connexion démo puis navigation dans la page (session en mémoire).
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const DIST = path.join(__dirname, 'dist');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const srv = http.createServer((req, res) => {
  let f = path.join(DIST, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  const ext = path.extname(f);
  res.writeHead(200, { 'Content-Type': ext === '.html' ? 'text/html; charset=utf-8' : ext === '.js' ? 'text/javascript' : ext === '.jpg' ? 'image/jpeg' : ext === '.png' ? 'image/png' : 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(8766);

const clickText = (page, test) => page.evaluate((src) => {
  const fn = new Function('t', 'return ' + src);
  const els = Array.from(document.querySelectorAll('[role="button"],[role="checkbox"],[role="radio"],[role="switch"]'));
  const el = els.find((e) => fn((e.textContent || '').trim()));
  if (el) { el.click(); return true; }
  return false;
}, test);

(async () => {
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('bhar:lang', '"dar"'); localStorage.setItem('bhar:place', '"mohammedia"'); } catch {} });
  await page.setViewport({ width: 390, height: 1900, deviceScaleFactor: 3 });
  await page.goto('http://localhost:8766/auth', { waitUntil: 'networkidle2' });
  await wait(2500);
  console.log('google', await clickText(page, "t.includes('Google')"));
  await wait(2500);
  await page.evaluate(() => { window.history.pushState({}, '', '/mesayed/new?city=mohammedia'); window.dispatchEvent(new PopStateEvent('popstate', { state: {} })); });
  await wait(3500);
  await page.addStyleTag({ content: '[role="alert"]{display:none!important}' });
  const input = await page.$('input');
  if (input) { await input.click(); await page.keyboard.type('الصخور ديالي', { delay: 15 }); }
  console.log('rod', await clickText(page, "t === 'القصبة'"));
  console.log('spin', await clickText(page, "t === 'السبينينغ'"));
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await wait(800);
  await page.screenshot({ path: path.join(__dirname, 'shots', 'new.png') });
  console.log('url', page.url());
  await browser.close();
  srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
