# Sources de la vidéo de lancement

- `compose3.html` : composition animée ; `?f=45`, `?f=916` ou `?f=169` choisit le format.
- `render3.js` : `node render3.js --f 45|916|169` (vidéo, ~6 min) ou `--stills 7,42` (aperçus).
- `capture2.js` : captures des écrans réels de l'app (build Web), dans `shots2/` — même procédure que `marketing/promo-video/README.md`.
- Dépendances : puppeteer-core, ffmpeg-static, Google Chrome. Les captures sont dans `marketing/explainer-video/source/shots/` (à copier en `shots2/`).
