# Vidéo promo BHAR (30 s, 9:16)

> Les vidéos finales sont regroupées dans [`../videos/`](../videos/).

- `bhar-promo-30s-9x16.mp4` : 1080 × 1920, 30 i/s, H.264, **sans son** (voix off et musique à ajouter au montage).
- `SCRIPT_VOIX_OFF.md` : voix off en darija, lettres arabes et latines, découpée par seconde.

## À savoir avant diffusion

- **Données illustratives.** Les spots, photos, appâts et pseudos sont des maquettes (aucun vrai mesayed n'existe encore). Ils sont rendus dans les vrais écrans de l'app (build Web), et la vidéo affiche « صور توضيحية » pendant toute la démonstration. Le bandeau « mode démo » de l'app est masqué sur ces captures.
- **Les données de l'app n'ont pas été modifiées.** `source/promoSeed.ts` n'a été branché que le temps de l'export Web, puis `demo.ts` a été restauré avec git.
- **Fin de vidéo : « قريبا ».** L'app n'est pas publiée : pas de liens ni de badges officiels Google Play / App Store (ils ne sont autorisés que pour une app en ligne).
- **Logo provisoire.** L'app n'a pas encore de logo (l'icône actuelle est celle du modèle Expo). La vidéo utilise un logo simple dessiné pour l'occasion (cercle turquoise, vague, hameçon) : à remplacer par le vrai logo dès qu'il existe.
- Le fond de carte est © OpenStreetMap (attribution visible dans l'image) ; les photos de poissons de l'écran « saison » viennent de Wikimedia Commons sous licence libre (auteurs listés dans `packages/core/src/species_photos.ts`).

## Régénérer la vidéo

Outils (hors du dépôt) : Node, Chrome, `npm install puppeteer-core@23.11.1 ffmpeg-static@5.2.0` dans un dossier de travail contenant le contenu de `source/`.

1. (Seulement si les écrans doivent changer) Copier `promoSeed.ts` dans `apps/mobile/src/lib/backend/`, ajouter dans `demo.ts` l'import `import { promoSpots } from './promoSeed';` et, à la fin du constructeur, `this.fishingSpots = promoSpots();` + les 3 profils `promo-*`. Exporter : `npx expo export -p web --output-dir <dossier>/dist`, puis **annuler ces changements** (`git checkout -- apps/mobile/src/lib/backend/demo.ts` et supprimer `promoSeed.ts`). Lancer `node capture.js` puis `node capture-new.js` → `shots/`.
2. Textes, minutage, logo et écran de fin : tout est dans `compose.html` (`CAPS`, `SHOTS`, `TAPS`, bloc `#end`). Pour la version après publication : remplacer « قريبا » par « حمّلها دابا » et les deux cadres texte par les badges officiels.
3. Aperçu d'images fixes : `node render.js --stills 1.5,8.6,13.9,20.8,28.5`.
4. Vidéo complète : `node render.js` → `bhar-promo.mp4` (environ 2 minutes).
