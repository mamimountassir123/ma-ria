// Capture d'une page HTML locale en image. Usage : node still.cjs <node_modules> <page.html> <sortie.png> [largeur] [hauteur]
const path = require('path');
const { pathToFileURL } = require('url');
const [NM, page, out, w = 1080, h = 1920] = process.argv.slice(2);
const puppeteer = require(path.join(NM, 'puppeteer-core'));
(async () => {
  const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--allow-file-access-from-files'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('erreur', e.message));
  await p.setViewport({ width: +w, height: +h });
  await p.goto(pathToFileURL(path.resolve(page)).href, { waitUntil: 'networkidle0' });
  await p.screenshot({ path: out });
  await b.close();
})();
