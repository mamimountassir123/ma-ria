# Vidéo explicative Lmaria / لمارية (60 s, 4:5)

> Les vidéos finales sont regroupées dans [`../videos/`](../videos/).

- `lmaria-explicative-60s-4x5.mp4` : 1080 × 1350, 30 i/s, H.264, **sans son** (Facebook lit les vidéos sans son par défaut ; musique à ajouter dans l'éditeur Meta si souhaité).
- `ADS_FACEBOOK.md` : post pour les groupes (darija + français) et textes des publicités Meta.

## Contenu (10 fonctions numérotées, textes en darija)
1. Feu de sécurité (calcul de l'app, « ماشي تحذير رسمي » écrit à l'écran) · 2. Vagues, vent, eau, marée heure par heure · 3. Heures où le poisson mange · 4. Carte de la mer · 5. Conseils par type de pêche · 6. 28 espèces avec photos · 7. Mesayed par ville · 8. Fiche d'un spot · 9. Poissons de saison et appâts · 10. Ajouter et partager ses spots · Fin : logo, « قريبا », Google Play / App Store en simple texte.

## À savoir avant diffusion
- Écrans 1 à 6 : **vraies données** du 24/11/2026 pour Mohammedia (Open-Meteo) ; le feu était rouge ce jour-là.
- Écrans 7 à 10 : **spots, saisons et appâts illustratifs** (aucun vrai spot publié encore), mention « صور توضيحية » à l'écran. Captures faites sur le build Web en mode démo, bandeau masqué ; le code de l'app n'a pas été modifié (injection temporaire annulée).
- L'app n'est pas publiée : pas de badges officiels ni de « حمّلها دابا ».

## Régénérer
Même procédure que `marketing/promo-video/README.md`, avec `source/capture2.js`, `source/compose2.html` et `source/render2.js`
(`node render2.js --stills 7,12` pour des aperçus, `node render2.js` pour la vidéo, ~5 min).
