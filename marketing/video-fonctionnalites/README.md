# Vidéo « Fonctionnalités de BHAR » (voix off, 16:9)

> Les vidéos finales sont regroupées dans [`../videos/`](../videos/).

- `bhar-fonctionnalites.mp4` : version française. 1920 × 1080, 25 i/s, H.264 + AAC, sous-titres incrustés.
- `bhar-fonctionnalites-darija.mp4` : version darija. Écrans de l'app en darija, mise en page de droite à gauche, voix Microsoft ar-MA (Jamal), sous-titres en darija.
- `SCRIPT_VOIX_OFF.md` et `SCRIPT_VOIX_OFF_DARIJA.md` : textes des voix off, scène par scène, avec le minutage.

Version darija : la voix est une synthèse en ligne (service Microsoft Edge, le texte du script lui est envoyé). Elle a l'accent marocain, mais certaines phrases peuvent sonner « arabe standard ». Faites relire le texte darija et, idéalement, faites-le enregistrer par une voix humaine. Certains écrans de l'app (Mesayed) n'ont pas encore de traduction darija et s'affichent en arabe standard.

## Contenu

Introduction, puis 16 écrans réels de l'app (build Web) : Accueil, Carte, Pêche, Heure par heure, Plongée & apnée, Assistant, fiche Poisson, Mesayed (villes, carte, fiche d'un spot, partage d'un spot), Poissons par saison, Communauté, Carnet de pêche, Mes alertes, version arabe. La conclusion rappelle que les évaluations ne sont pas des avertissements officiels (bulletins DGM).

## À savoir avant diffusion

- **Mode démo.** La communauté, le compte et le spot « [DÉMO] » sont simulés. Le bandeau violet « Mode démonstration » reste visible dans l'app, et une mention sous le téléphone le rappelle.
- **Données marines réelles.** Ce sont les prévisions Open-Meteo du 23 nov. 2026 (Mohammedia). Elles changeront si la vidéo est régénérée.
- **Voix de synthèse.** La voix est Microsoft Hortense, installée avec Windows. Pour une diffusion publique, une voix enregistrée par une personne sera plus naturelle : réutiliser `SCRIPT_VOIX_OFF.md`.
- **Logo provisoire.** C'est le même que dans la vidéo promo : à remplacer quand le vrai logo existera.
- Fond de carte © OpenStreetMap. Photo du loup : Wikimedia Commons, CC BY 2.0 (crédit visible à l'écran).

## Régénérer

Outils : Node, Chrome, `puppeteer-core@23.11.1` et `ffmpeg-static@5.2.0`. Indiquer leur dossier `node_modules` dans la variable `NM`.

1. `npx expo export -p web --output-dir <travail>/dist` (depuis `apps/mobile`), puis copier `source/*` dans `<travail>`.
2. `node capture.js` → `shots/`. La connexion démo passe par « Continuer avec Google », qui ne crée qu'une session simulée.
3. `powershell -File tts.ps1` → `audio/*.wav`. Le texte vient de `scenes.json`.
4. `node build.js --stills 4,20,250` pour des aperçus, puis `node build.js` pour la vidéo (environ 15 min).
5. Darija : `LANG_APP=dar OUT=shots-dar node capture.js`. Ensuite `npm install msedge-tts@2.1.1`, puis `node edge.mjs scenes-dar.json audio-dar-mp3` et une conversion en WAV 44,1 kHz mono dans `audio-dar/`. Il faut copier `shots/home.png` en `shots-dar/home-fr.png`. Enfin, `VARIANT=dar node build.js`.
