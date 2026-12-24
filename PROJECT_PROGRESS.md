# BHAR — Avancement du projet

_Dernière mise à jour : 03/12/2026_

Légende : ✅ implémenté **et testé** · 🟡 implémenté, test partiel/manuel · ⏳ à faire · 🔑 nécessite un compte/clé externe

## Phases

| # | Phase | Statut | Vérification |
|---|-------|--------|--------------|
| 1 | Audit de l'environnement | ✅ | Aucun dépôt existant fourni → projet créé de zéro (monorepo npm workspaces). |
| 2 | Architecture | ✅ | `docs/ARCHITECTURE.md` |
| 3 | Modèle de données | ✅ | `supabase/migrations/*` — 32 tables, RLS sur toutes |
| 4 | Backend & authentification | ✅ | 27 tests SQL (RLS, confidentialité, modération, suppression de compte) |
| 4b | Connexion Google / Apple / téléphone (SMS) | 🟡 🔑 | 23/11/2026 — Apple (iCloud) aussi sur Android (OAuth), URL de retour compatible Expo Go (`Linking.createURL`), messages clairs si un fournisseur n'est pas activé. 20/11/2026 — code + tests unitaires (normalisation +212, backend démo) OK ; test SQL du trigger écrit mais **non exécuté** (PostgreSQL absent) ; fournisseurs à activer dans Supabase (`docs/AUTH_PROVIDERS.md`) ; non testé sur appareil |
| 5 | Services de données marines | ✅ | `@bhar/core` : Open-Meteo Marine + Forecast, marées, astro — 62 tests unitaires |
| 6 | Interface principale | 🟡 | Typecheck OK, build Web OK, test navigateur (Chromium) OK. Android/iOS : non lancés ici (pas d'émulateur) |
| 7 | Pêche, plongée, espèces | ✅/🟡 | Moteurs testés ; écrans vérifiés sur Web |
| 8 | BHAR Community | 🟡 | Logique serveur testée (SQL) ; écrans testés sur Web en mode démo |
| 9 | Notifications | 🟡 | Moteur d'alertes testé ; push Expo 🔑 (projet EAS requis) ; job serveur typé (Deno) mais non exécuté contre un vrai projet Supabase |
| 10 | Administration | 🟡 | Écran + RPC `moderate` testée en SQL |
| 11 | Tests | ✅ | `npm test`, `npm run test:db`, `deno check`, `expo export` |
| 12 | Corrections | ✅ | Voir « Problèmes rencontrés » |
| 13 | Documentation | ✅ | `README.md`, `docs/` |
| 14 | Navigation et calendrier (06/12/2026) | 🟡 | Glissement entre onglets façon galerie (pages côte à côte, la page voisine suit le doigt ; aperçu tant qu'un onglet n'a jamais été ouvert), « glisser vers le bas pour actualiser » sur toutes les pages sauf les formulaires (`RouteRefresh`, `noRefresh`), calendrier annuel rempli avec 9 lignes sourcées et relues (repos biologique 2026 du poulpe, reproduction poulpe, sardine, bonite, pageot) dans `CALENDAR_SEED`, photos d'espèces recompressées (3,7 → 1,6 Mo), images inutilisées supprimées. Testé sur Web (Chromium) ; à vérifier sur téléphone. |
| 15 | Prévisions sans attente (20/12/2026) | 🟡 | Tableau 📊 et écrans météo : dernière prévision gardée sur le téléphone (AsyncStorage, 12 h max) affichée tout de suite puis mise à jour ; une seule demande par lieu (3 jours d'historique, partagée par accueil / plongée / semaine / guide), pas de requête en double ; hors ligne, la dernière prévision reste affichée ; ligne « Mis à jour il y a … » sous le tableau (fr/ar/en/dar). Mesuré sur Web : 2e lancement = 0 requête prévision. À vérifier sur téléphone. |
| 16 | Refonte visuelle « Mode plongée & apnée » (24/12/2026) | 🟡 | Sélecteur de jours commun (pastille = statut du jour) ; carte statut en couleur + jauge de difficulté 4 niveaux ; visibilité en indice visuel (œil + 3 barres, estimation, jamais en mètres) ; 3 cartes vagues / vent (flèche) / eau ; marées ↑ ↓ avec heures du jour choisi ; explications dans « Plus d'infos ». Règle du vert (`core/diving.ts` `diveConditions`, 15 tests) : vagues < 0,7 m ET période < 8 s (valeur la plus défavorable mer totale / houle) ET risque `safety.ts` faible ET eau non estimée trouble ; rouge = risque élevé / très élevé (seuils existants) ; orange sinon ; gris sans données. Autres jours : heure de jour la plus défavorable. Aucun seuil de sécurité modifié ; la clarté ne peut qu'empêcher le vert. Vérifié sur le Web avec données réelles (Salé rouge, Nador orange / vert), clair / sombre, fr / dar (RTL), 320 / 360 / 390 / 900 px. Android / iOS non testés. |

## Résultats des tests (dernière exécution)
> Dernière exécution : 20/11/2026 (Windows 11, Node 26.3.1). `npm test`, `npm run typecheck`, `sync:functions`, `expo install --check` (dépendances alignées sur SDK 58.0.26, dernière version) et `expo export -p android -p ios -p web` : OK. `deno check` et `npm run test:db` **non relancés** (Deno et PostgreSQL absents de ce poste) ; les résultats ci-dessous pour la base et les edge functions datent de l'exécution précédente.
> Dernière exécution : 19/11/2026 (Windows 11, Node 26.3.1). `npm test`, `npm run typecheck`, `sync:functions` et `expo export -p web` : OK. `deno check` et `npm run test:db` **non relancés** (Deno et PostgreSQL absents de ce poste) ; les résultats ci-dessous pour la base et les edge functions datent de l'exécution précédente.

- `packages/core` : **66/66 tests passent** (vitest, dont heures de nourrissage solunaires, photos d'espèces sous licence libre, langues en/dar : clés connues, paramètres conservés, repli en→fr / dar→ar, écran d'accueil traduit à 100 %) + `tsc --noEmit` OK.
- `apps/mobile` : **20/20 tests** (photos d'espèces intégrées à l'app et créditées ; backend démo : confidentialité, publication différée, blocage, messagerie, consentement, dédoublonnage, suppression de compte ; échappement HTML de la carte).
- Base de données : **28 groupes d'assertions passent** (dont politique de conservation) sur PostgreSQL 16 (`supabase/tests/run-local.sh`), dont :
  coordonnées exactes privées, position approximative déterministe, publication différée, compte privé + demandes d'abonnement,
  blocage, carnet/spots/alertes privés, 3 signalements → masquage auto, outils modérateur audités, suspension, groupes,
  messagerie (préférences `allow_dm`), règles « vérifiées » impossibles sans source, espèces protégées / tailles légales (uniquement si vérifiées), export et suppression du compte.
- Edge functions : `deno check` OK (4 fonctions).
- App : `tsc --noEmit` OK ; `expo export --platform web` OK ; test Chromium : accueil, pêche, assistant, espèces, carte, RTL (`dir=rtl` en arabe).

## Mesayed — spots de pêche communautaires (20/11/2026)

- ✅ Base : migration `20261120000001_mesayed.sql` (villes, spots, position exacte privée, photos, poissons/saisons/appâts déclarés par l'auteur, appâts de référence vérifiés, RLS, validation serveur, modération auditée, signalements, recherche paginée par curseur et par zone visible, export RGPD). Annulation : `supabase/rollbacks/20261120000001_mesayed.down.sql`.
  Tests `supabase/tests/mesayed_tests.sql` (14 groupes) + annulation/réapplication : **passent sur PGlite** (PostgreSQL en WebAssembly, migrations PostGIS/storage exclues) ; **non relancés** avec `npm run test:db` (pas de PostgreSQL sur ce poste).
- 🟡 Lecture des photos (`20261120000002_mesayed_storage.sql`, schéma storage Supabase) : non testée hors Supabase.
- ✅ `@bhar/core/spots.ts` : saisons (calendrier météorologique, heure du Maroc), validation identique au serveur, filtres, lien d'itinéraire — 9 tests. Textes fr + ar (parité testée) ; en/dar en repli.
- ✅ Backend démo : 5 tests (en attente à la création, confidentialité, modération, filtres, zone, pagination, aucun appât inventé).
- 🟡 Backend Supabase (`saveFishingSpot`, `searchFishingSpots`…) : typé, **non exécuté contre un vrai projet Supabase**.
- 🟡 Écrans `app/mesayed/*` (villes + saison actuelle, ville en liste/carte avec filtres, fiche + itinéraire, formulaire avec carte/GPS/photos, poissons par saison, onglet admin « Spots ») : parcours complet testé sur Web (Edge headless, mode démo). Android/iOS non testés.
- Données : aucune saison ni aucun appât « officiel » saisi (règle « ne jamais inventer »). Le bloc saison affiche les données vérifiées (vides pour l'instant) et, séparément, les signalements des spots publiés, étiquetés « communauté ».
- Corrigé au passage : `ChipRow` ne s'étire plus en hauteur (bug des filtres géants de la Carte, audit UX n° 2).
- ✅ « Ghtis » = plongée en apnée (confirmé par l'équipe projet) : libellés fr/ar mis à jour ; un spot « ghtis » renvoie vers le mode plongée & apnée.
- ✅ Relecture `bhar-reviewer` (20/11/2026) : corrections faites et testées — date de création imposée par le serveur (limite 10/24 h non contournable), approbation refusée si le spot a changé depuis l'affichage (`review_fishing_spot(..., seen)`), coordonnées publiques effacées si la position est supprimée, `reviewed_by` non lisible par les clients (droits par colonne), appâts « vérifiés » avec date obligatoire, messages de carte validés, Leaflet chargé avec contrôle d'intégrité (SRI).
- 🟡 Photos réencodées en JPEG avant envoi (`expo-image-manipulator`) pour retirer les métadonnées GPS : typé, non testé avec une vraie photo (sélecteur de fichiers non pilotable en test automatique).
- ✅ `npm run test:db:lite` : migrations + seed + tests Mesayed + annulation/réapplication sur PGlite, sans PostgreSQL installé.
- ⏳ Annulation : les fichiers photo du bucket ne sont pas supprimés par le script SQL (procédure en tête du fichier de rollback).
- ✅ (08/12/2026) Ville d'un nouveau spot choisie **automatiquement** d'après le point placé (carte ou GPS) : la ville Mesayed la plus proche (`citiesByDistance`), modifiable, avec une ligne qui l'indique.
- ✅ (08/12/2026) Recherche Mesayed : trouve aussi les **spots des membres par leur nom** (publiés seulement). Migration `20261208000001_spot_name_search.sql` (paramètre `p_q` de `search_fishing_spots`, sans jokers) + annulation ; tests SQL (PGlite) et test core `matchesSpot({ q })`. ⏳ Migration **à déployer** sur le projet Supabase (en attendant, la recherche par nom ne renvoie rien, le reste fonctionne).

## Itération 27 (07/12/2026) — photos en grand, schémas arabes sur téléphone, titres non coupés
- Communauté : toucher une photo l'ouvre en plein écran (`ImageViewer`) sans recharger la publication : pincer / double-tap pour zoomer (1×–4×), glisser pour se déplacer, glisser vers le bas ou ✕ pour fermer, photo suivante en glissant. Calculs purs dans `lib/zoom.ts`. En bas de la photo, comme Facebook : auteur, texte, nombre de j'aime / commentaires, boutons J'aime (affiché tout de suite), Commenter, Partager ; un tap cache/montre ces infos, cachées pendant le zoom.
- Schémas des montages (`RigDiagram`) : les textes ne sont plus dessinés par react-native-svg (lettres arabes séparées sur téléphone) mais posés au-dessus du dessin en texte natif (`lib/svgText.ts`, `collectTexts`).
- `Txt` / `Muted` : une taille de police changée sans hauteur de ligne reçoit une hauteur adaptée (`lib/textMetrics.ts`) → « موجة » n'est plus coupé en haut (écran de connexion, noms d'espèces…). Connexion : logo et titre plus petits sur petit écran.
- Écran « Partagez votre expérience » essayé puis retiré à la demande du propriétaire (07/12/2026) : la page Communauté reste telle quelle (fil, filtres, photo en grand avec j'aime / commentaires).
- Nom de l'app : **Mouja** (et non plus « MOUJA ») partout où il s'affiche : textes fr/ar/darija/en, app.json (nom seulement : slug et scheme inchangés), contenu de lancement (`seed.sql` régénéré), documents. Les noms des comptes équipe déjà en base en ligne ne changent pas tant que le contenu n'est pas republié.
- Spots près de vous : fond **dessiné par l'app** selon le type de lieu (`PlaceScene` : plage avec parasols, port avec phare et barques, cap avec remparts, jetée, digue, rochers), ciel/soleil/nuages différents pour chaque lieu ; plus de photos réelles ni de crédit 📷. `core/place_photos.ts` et `assets/places/*.jpg` ne sont plus utilisés par l'écran.
- Chargement : logo Mouja animé (`LogoLoader` : les traits du logo se dessinent, le logo flotte) dans `Loading` et sur un écran de démarrage animé (`StartupScreen`, même fond que l'écran natif, affiché au moins un dessin complet). Vérifié sur le Web.
- Play Store : 8 captures par langue refaites avec « Mouja » (dont n°2 avec les nouveaux fonds dessinés, n°7 Mesayed, n°8 « Toute la mer dans une seule app »), image de présentation refaite ; `store/playstore` et le dossier du bureau `MOUJA_PlayStore` identiques.
- Tests : `apps/mobile/test/zoom.test.ts` (zoom, position des textes, hauteur de ligne). Gestes et rendu arabe à vérifier sur un vrai téléphone Android/iOS.

## Itération 27 (07/12/2026) — accueil plus simple, appâts marocains, fiches poissons en photo

- 🟡 « Meilleur moment pour pêcher » (accueil, `BestTimeCard`) : version simple des heures de nourrissage solunaires — une grande info (« Les poissons mangent maintenant » ou « Prochaine période 15:31–16:31, dans 2 h 52 »), les heures qui restent en grosses tuiles (forte / moyenne), 3 jours au choix. Logique `feedingNow` (core, testée). **Aucune note ni pourcentage** : seulement les périodes calculées, toujours avec la mention méthode traditionnelle (« Plus d'infos »).
- 🟡 « Spots près de vous » (accueil, `NearbySpots`) : lieux publics OpenStreetMap à moins de 30 km, en grandes cartes avec illustration selon le type de lieu (port, plage, cap, jetée…, pas une photo du lieu), distance et prochaine période ; appui → page de la ville (Mesayed).
- 🟡 Appâts (`/baits`, core `baits.ts`, testé) : 23 appâts relevés le 07/12/2026 dans des sources marocaines (pecheaumaroc.ma, seamar.ma, mesloisirs.ma, blogs de pêcheurs, boutiques, YouTube) avec extraits mot pour mot ; noms darija gardés seulement en confiance moyenne/haute (ex. بوزروك, الفاسخة / عكريش, القمرون, البوخو, بيلوطا, الحنيش, السيبيا) ; noms ambigus exclus (البيوضة, بوشوك). Grandes icônes illustrées (SVG), recherche fr / ar / darija, filtres Naturels / Vivants / Leurres, poissons liés (vers les fiches). Statut « à vérifier » partout. Accès : onglet Pêche, « Que voulez-vous faire ? », fiche espèce (icônes des appâts cités). Texte sur les appâts toxiques (dahir 1-73-255, art. 17) trouvé mais **non affiché** (à vérifier au BO).
- 🟡 Liste des poissons : la photo remplit toute la carte, nom en blanc sur un dégradé sombre (lisible), nom darija en jaune ; fond « mer » pour les espèces sans photo.
- 🟡 Spots près de vous : vraies photos en fond selon le type de lieu (port d'Essaouira, plage de Taghazout, Cap Spartel, Plage des Nations, port de Tanger), Wikimedia Commons, licences libres, auteur + licence affichés sur chaque carte (`core/place_photos.ts`, testé), dégradé sombre pour un texte lisible ; mention « photo d'illustration selon le type de lieu, pas la photo du lieu ». Plongée : illustration conservée.
- Ordre des poissons : sar (chergho) et loup (der3i) en tête (choix de la propriétaire, 07/12/2026).
- Images Play Store (`store/playstore/`) : 6 captures × fr / ar, image de présentation 1024×500, icône 512, guide.
- Tests : 210 (core) + 50 (app) ; typecheck OK. Vérifié sur le Web (fr + ar).

## Itération 26 (07/12/2026) — photos de poissons en fond, carnet de pêche hors ligne

- 🟡 Calendrier annuel et carnet de pêche : chaque carte d'espèce a la photo du poisson en fond (photos livrées avec l'app, donc aussi hors ligne), sous un voile sombre pour garder le texte lisible (`components/FishBgCard.tsx`). Sans photo connue : carte normale. Vérifié sur le Web (calendrier).
- 🟡 Carnet de pêche hors ligne (`lib/catchQueue.ts`, testé) : la dernière liste est gardée sur le téléphone et affichée sans réseau (« 📴 Hors ligne ») ; une prise ajoutée sans réseau est gardée dans une file locale (badge « ⏳ En attente de réseau ») puis envoyée automatiquement au prochain chargement avec réseau. L'id est créé sur le téléphone : un renvoi ne crée pas de doublon (`createCatch` ignore le doublon 23505). Les conditions du modèle demandent le réseau : sans réseau, la prise est gardée sans elles. Données rangées par compte. Espèces : liste livrée avec l'app si le réseau manque. Non testé sur téléphone en mode avion.
- Tests : 199 (core) + 43 (app) ; typecheck OK.

## Itération 25 (04/12/2026) — barre de navigation flottante (v1.4.0)

- 🟡 Barre du bas remplacée par une « pilule » flottante (bouts arrondis, icônes seules, point sous l'onglet actif, nom lu par les lecteurs d'écran) montée à la racine (`components/FloatingNav.tsx`) : visible sur **tous** les écrans, y compris les pages ouvertes depuis un onglet (espèces, guides, messages…), jamais cachée. Onglet actif aussi sur les écrans enfants (`lib/navTabs.ts`, testé). Les écrans réservent l'espace en bas (`Screen`). Appui sur Accueil : retour, rechargement, haut de page. Vérifié sur le Web ; Android/iOS non testés.
- 🟡 v1.4.1 : style Instagram — pilule sombre plus haute, icônes SVG dessinées (contour / pleines quand actives, `components/NavIcons.tsx`, aucune dépendance ajoutée), onglet actif dans une capsule ; ordre fixe Accueil à gauche → Profil à droite même en arabe / darija ; **glisser à gauche / à droite** pour changer d'onglet (pas sur la carte ; seulement si le geste est nettement horizontal), logique `swipeTarget` testée. Glissement vérifié par tests seulement (pas encore sur téléphone).
- Tests : 194 (core) + 28 (app) ; typecheck OK.

## Itération 24 (04/12/2026) — l'information d'abord, les conseils ensuite (v1.3.1)

- 🟡 Choix de la propriétaire : les écrans montrent d'abord l'information ; les conseils sont en bas, repliés sur une ligne (composant `AdviceBox`, « 💡 Conseils »). Appliqué à : guide Apnée & chasse (conditions en premier, règles de sécurité repliées), fiches discipline / style (compétences, risques, précautions repliés), Plongée, Loisirs (nage, apnée, surf), fiche spot. Les niveaux de risque (information calculée par `safety.ts`) restent visibles en haut. Accueil, Pêche, Météo, Semaine, fiches espèces : déjà dans cet ordre. Vérifié sur le Web (Chrome headless).

## Itération 23 (04/12/2026) — guide « Apnée & chasse sous-marine » (v1.3.0)

- ✅ Moteur `core/apnea_conditions.ts` : conditions du moment pour l'apnée (seuils `diving`) et la chasse (seuils `spearfishing`) — niveau repris de `safety.ts` (seuils **inchangés**), forcé à « inconnu » si vagues ou vent manquent, courant sous l'eau toujours « indisponible », météo calme ne masque jamais une houle forte. 6 tests.
- ✅ Contenu `core/apnea_guide_*.ts` : 9 disciplines (STA, DYN, DNF, FIM, CWT, CWTB, CNF, VWT, NLT), 8 styles de chasse (bord, fonds rocheux, eau peu profonde, profonde, pleine eau, trou, récif, bateau), 7 espèces liées (sar, loup, mérou, sériole, liche, pagre, mulet), 14 règles de sécurité, explication des conditions. Chaque point : « documenté » (source + extrait mot pour mot : règlement AIDA v17.4, 14 articles DAN, manuels FFESSM N2/N3 — portée France —, FishBase) ou « conseil général ». fr / ar / darija (darija à faire relire). VWT, NLT, chasse profonde et pleine eau marqués « réservé aux experts ». Aucun objectif de profondeur ni de durée. 9 tests d'intégrité.
- ⏳ Réglementation marocaine : décret n° 2-61-227 (1962, modifié 1979) et loi n° 15-12 trouvés mais **non confirmés en vigueur** → non affichés (gardés dans `MOROCCO_TEXTS_TO_VERIFY`). Arrêté 212-61 (aptitude physique) introuvable. Statut du mérou au Maroc non confirmé. CMAS : aucune définition exploitable ; site AIDA bloqué (règlement lu via PDF tiers, à revérifier).
- 🟡 Écrans `/apnea` (sécurité, conditions + clarté estimée, disciplines, styles, espèces) et `/apnea/[id]` ; accès depuis Plongée et l'onglet Pêche. Vérifié sur le Web (Chrome headless). Android/iOS non testés. Pas de nouvelles photos sous-marines (seulement les photos d'espèces déjà sous licence) : illustrations par icônes.
- ✅ Relecture `bhar-reviewer` : rien de bloquant ; corrigés — température sans pastille verte, dégradation prochaine affichée, chaque point « documenté » a son extrait mot pour mot (test), textes ramenés à ce que disent les sources, mérou sans mention « sensible » non sourcée, flèche RTL.
- Tests : 194 (core) + 24 (app) ; typecheck OK.

## Itération 22 (04/12/2026) — accueil complet, liste des poissons, notifications sociales (v1.2.0)

- 🟡 Accueil : ordre demandé par la propriétaire — tableau de la semaine, marée, « Que voulez-vous faire ? », « Quand les poissons mangent », prévisions sur 6 jours (vagues et vent seulement : pas de couleur de risque à l'accueil, décision du 04/12/2026). Vérifié : build Web OK ; écran non contrôlé visuellement.
- 🟡 Poissons : filtre « Tout » en premier et sélectionné par défaut (avant « Populaires »).
- ✅ Notifications sociales (migration `20261204000001_social_notifications.sql`, annulation dans `supabase/rollbacks/`) : commentaire sur ma publication, réponse à mon commentaire, réaction (une fois par personne et publication), nouvel abonné / demande d'abonnement, demande acceptée, publication dans un de mes groupes, demande pour rejoindre un groupe que je gère. Jamais à soi-même ni entre membres bloqués ; texte dans la langue du destinataire (fr, ar, en, dar) ; push Expo via le déclencheur existant `notifications_push_social`. Toucher la notification ouvre la publication, le profil, le groupe ou la conversation (`lib/notifRoute.ts`). Tests `social_notifications_tests.sql` + annulation/réapplication (`test:db:lite` OK). **Migration pas encore appliquée en ligne.**
- Tests : 174 (core) + 24 (app) ; typecheck OK ; `test:db:lite` OK. `deno check` non relancé (Deno absent).

## Itération 21 (03/12/2026) — Guide malin V2 + fiches espèces « manuel de pêche » (branche `guide-malin-v2`)

- ✅ Moteur `core/smart_guide.ts` (+ données `smart_guide_data.ts`) : poisson + technique (13) + lieu (7) + heure réelle de la prévision 7 jours → montage, matériel, présentation, raisons, conditions à éviter, données manquantes, confiance. Ordre : sécurité `safety.ts` d'abord (seuils **inchangés** ; risque élevé ⇒ aucun montage ; roches exposées + vagues au-delà du repère « modéré » ⇒ non recommandé), classes calme / modérée / forte = seuils de sécurité de l'activité (« repère MOUJA », propre à cette pêche), houle puissante prise en compte comme dans `safety.ts`. Vent par rapport à la côte seulement si l'orientation est connue (sinon non interprété) ; vent de terre jamais présenté comme sûr (avertissement officiel G24/G25 en bateau). Aucune interpolation : créneaux = heures de la prévision ; comparaison de créneaux. Courant en profondeur toujours « indisponible ». 43 tests (`smart_guide.test.ts`) dont intégrité : chaque règle cite une source connue. Vagues ou vent indisponibles ⇒ statut « sécurité inconnue », aucun montage.
- ✅ Règles sourcées : sources S1–S19 existantes + 23 nouvelles (G1–G30 : seamar.ma, pecheurmaroc.ma, NOJO 2025, peche.com, Decathlon, guides officiels nautiques…) avec zone géographique affichée (un repère français n'est pas présenté comme règle marocaine). 6 nouveaux montages avec schémas : poulie, empile haute, flotteur (et pelote), turlutte (egi), plomb cassant, traîne. Statut « à valider ».
- 🟡 Écran `/smart-guide` (assistant 5 étapes : poisson avec photos, technique, lieu + côté de la mer + fond + profondeur, jour/heure, niveau) et carte « Votre montage recommandé » ; tuile « Guide malin » activée dans l'onglet Pêche. Vérifié sur le Web (Chromium, prévisions réelles Mohammedia). Android/iOS non testés.
- ✅ Fiches pêche `fishing_profiles_data.ts` (GÉNÉRÉ par `npm run profiles:generate` depuis `docs/sources/guide-malin/*.json`, qui gardent la citation mot pour mot de chaque fait) pour 22 espèces : 289 faits relevés le 03/12/2026 dans 50 sources (FAO/INRH 1998, GFCM/INRH 2010, FishBase/SeaLifeBase, études INRH, arrêtés, seamar.ma…), chacun avec source, zone, confiance, date, statut `to_verify`. Méthodes de pêche commerciale exclues. Mois de calendrier seulement s'ils sont explicitement donnés ; donnée sans région = « indicatif ».
- 🟡 Fiche espèce refaite (A identification + noms locaux relevés · B habitat · C conditions par technique · D régime naturel ≠ appâts · E techniques et montages · F calendrier Atlantique / Méditerranée sur 4 lignes · Réglementation repliable, vérifiée seulement · sources). Liste des espèces : ordre éditorial P1/P2/P3 + céphalopodes à part, filtres technique / côte (sur données sourcées). Vérifié sur le Web.
- ✅ Espèces ajoutées : bogue, barracuda européen, liche (photos Wikimedia Commons créditées ; nom arabe standard non trouvé pour bogue et liche → nom scientifique affiché). Seed régénéré (`test:db:lite` OK) — **pas appliqué en ligne**.
- ⏳ Données encore grises : aucune source ne donne hameçon / fil / bas de ligne par espèce au Maroc ; mois de pêche documentés pour très peu d'espèces ; textes réglementaires trouvés (mérou : arrêté 1534-95 ; zone Oued Amtter–Tamrabet : arrêté 336-14) **non affichés** tant qu'ils ne sont pas vérifiés (en vigueur ? applicables à la pêche de loisir ?).
- ✅ Relecture `bhar-reviewer` (03/12/2026) : 2 bloquants et 10 importants corrigés et testés — risque inconnu ⇒ aucun montage ; orientation de la côte demandée aussi en bateau (avertissement officiel G24) ; sources de la fiche toutes listées ; notes et réserves des calendriers affichées ; pêche artisanale 1934 retirée de la « saison canne » ; source secondaire ⇒ « possible », jamais « favorable » ; graphies arabes non sourcées retirées (noms locaux, barracuda) ; clarté étiquetée « estimation calculée par MOUJA, à vérifier sur place » + raisons ; céphalopodes visibles dans la liste ; étape « niveau » retirée (sans effet) ; montage général signalé comme tel ; traduction de l’avertissement « roches exposées » ; mise en page RTL.
- ⏳ Préférences « appâts / matériel disponibles, niveau, distance de lancer » : pas demandées tant qu’aucune règle sourcée ne les utilise.
- Tests : 174 (core) + 24 (app) ; typecheck OK ; `test:db:lite` OK ; build Web OK ; écrans vérifiés sur le Web (fr et ar).

## Itération 20 (03/12/2026) — retours des testeurs + semaine en mer (7 jours)

- ✅ Profil en anglais : ~100 textes qui retombaient sur le français traduits (profil, réglages, alertes, carnet, messages, connexion, niveaux, rôles, crédits). Test i18n mis à jour.
- ✅ Connexion par code e-mail : bouton « Renvoyer le code » avec compte à rebours 60 s (limite Supabase) ; messages clairs pour « trop tôt », « mot de passe incorrect », « e-mail non confirmé ». 🔑 Si les codes n'arrivent pas : SMTP (Brevo) non configuré → l'e-mail par défaut de Supabase n'envoie qu'aux membres de l'équipe du projet (`docs/AUTH_PROVIDERS.md` § 3).
- ✅ Notifications de messages : migration `20261203000001_message_notifications.sql` (notification in-app par message reçu, dédoublonnée, sauf blocage) + test SQL + annulation/réapplication (PGlite). 🟡 Push Expo via `pg_net` : non testable hors Supabase ; **migration non appliquée en ligne** (`npx supabase db push` à faire). 🔑 Android : vérifier les identifiants FCM V1 dans EAS, sinon aucun push n'arrive. Appui sur la notification → conversation.
- ✅ Langues : liste déroulante au lieu de 4 boutons (accueil, profil, réglages). Vérifié sur le Web (360 px).
- ✅ Carte marée : horaires et amplitude sous la courbe retirés ; courbe, prochaine pleine/basse mer et mention « calculé, non officiel » gardées.
- 🟡 Communauté : bouton « Prendre une photo » (appareil photo, même réencodage sans GPS) ; permission caméra ajoutée dans `app.json` → **nécessite un nouvel APK**. Non testé sur appareil.
- ✅ Communauté : la puce « Plongée » n'est plus cochable en même temps que Tous / Abonnés / Enregistrés, « Tous » la désélectionne.
- ✅ Recherche de membres (🔎 dans l'en-tête Communauté, écran `/user/search`) : nom ou @utilisateur, comptes suspendus exclus, saisie nettoyée (`core/search.ts`, testé) ; tests backend démo.
- ✅ Semaine en mer (`core/week.ts`, écran `/week`, 6 tests) : pour chaque heure des 7 jours — énergie des vagues, longueur d'onde et cambrure (calculées), clarté / fond remué (indice existant, estimation), courant de surface (modèle), courant en profondeur **indisponible** (aucune source), difficulté nage / plongée / rochers / bateau = niveau du moteur `safety.ts` (vagues ou vent manquants → « inconnu », sauf danger déjà élevé), surf = données seulement, confiance selon l'échéance. Résumé par jour, comparaison de la semaine (« moins difficile » ≠ sûr), périodes sans données. Tableau : option « Indicateurs avancés », toucher une heure → détail. Vérifié sur le Web avec données réelles (Salé). Aucun seuil ajouté.
- Tests : 131 (core) + 24 (app) ; typecheck OK ; PGlite OK ; build Web OK.

## Itération 19 (02/12/2026) — campagne vidéo et annonce « guide malin »

- ✅ Onglet Pêche, section « تعلم » : tuile **« الدليل الذكي » annoncée « فكرة جاية — قريبا »** (fr « Idée à venir — bientôt »). Non cliquable, grisée, bordure pointillée : la fonction (espèce + technique + matériel → appât, hameçon, fil) **n'existe pas encore**. Clés i18n fr, ar, darija, en ; typecheck et tests OK ; écran vérifié (Web).
- ✅ Campagne vidéo 2026 (7 épisodes 9:16 + compilation, nouveau logo, vraies captures du 2/12) : `marketing/videos/`, sources dans `marketing/campagne-2026/`. Non publiée.
- ⏳ Voix off darija : textes prêts (`marketing/campagne-2026/VOIX.md`, 81 répliques), enregistrement par de vraies voix à organiser.

## Itération 18 (30/11/2026) — indice de clarté de l'eau (estimation)

- ✅ `packages/core/src/clarity.ts` : indice Bonne / Moyenne / Trouble calculé depuis la vitesse de l'eau au fond (théorie linéaire des vagues), le maximum pondéré des 72 dernières heures, le vent de mer ou de terre, les rafales, la pluie près d'un oued et le type de fond. Il donne aussi une confiance et la liste des raisons. Jamais de mètres de visibilité. Tests unitaires dans `clarity.test.ts`.
- ✅ Données : `wave_peak_period` est maintenant demandé à Open-Meteo. `past_days` (0 à 3) est accepté par l'app et par `marine-forecast`. La migration `20261130000001_spot_clarity_fields.sql` ajoute `depth_m`, `shore_facing_deg` et `near_river` aux spots (nullables), et le backend lit et écrit ces champs.
- 🟡 Interface : bloc « Clarté de l'eau (estimation) » (`components/Clarity.tsx`) dans l'écran Plongée et sur la fiche spot. Il montre un badge par jour, 2 à 3 raisons, les limites des données, la confiance, un choix de profondeur (5, 10 ou 15 m) et l'avertissement « estimation calculée ». Les observations des plongeurs sont affichées à côté, séparément, avec un bouton « Signaler la visibilité réelle ». Typecheck OK, mais pas encore vérifié dans un navigateur ni sur un appareil.
- ✅ Textes fr, ar, en et dar (test de parité au vert). `dive.visibility_unknown` a été réécrit.
- ⏳ Pas encore de champs de saisie de la profondeur et de l'orientation dans le formulaire de spot. Pas d'indice sur l'accueil. Calibration avec la communauté (étape 2 de la spec) : pas faite.
- Vérifications : `npm test` (124 tests core et 23 tests mobile), `npm run typecheck` et `deno check supabase/functions/*/index.ts` OK. `npm run test:db` non relancé : le test de la migration n'a pas été exécuté.

## Itération 17 (26/11/2026) — pêche en bateau : spinning et jigging

- ✅ Nouveau guide **« Pêche en bateau : spinning et jigging »** (`guides.ts`, id `boat`) : 4 montages (jig vertical + assist hook, slow jig, casting jig depuis le bateau, spinning depuis le bateau), conseils et **sécurité en bateau** (gilet porté, prévisions, prévenir un proche, téléphone étanche ou VHF, matériel connu de tout l'équipage, hypothermie). Chaque élément cite une page lue le 26/11/2026 (S14–S19 : peche.com ×3, Decathlon ×2, Garmin) ; 4 pages trouvées n'ont pas pu être lues (404 / 403 / refus) et n'ont pas été utilisées. Statut « à valider ». Aucune règle juridique.
- ✅ 3 nouveaux schémas (jig vertical, slow jig, casting jig depuis le bateau) ; repères uniquement tirés des sources.
- ✅ Fiche poisson : la technique « bateau » renvoie au guide bateau (`guidesForSpeciesTechniques`, test mis à jour).
- ✅ Onglet Pêche : section **« 🌊 En mer »** avec la tuile 🚤 Pêche en bateau mise en avant et 🤿 Plongée ; tuiles Surf et Natation retirées de cet onglet (toujours dans Loisirs). Écran Plongée : section « Créneaux de la semaine » retirée (à la demande).
- Tests : 112 (core) + 23 (app) ; typecheck OK. Vérifié en capture.

## Itération 16 (26/11/2026) — lieux publics sur toute la côte (pêche et plongée)

- ✅ Lieux publics : **51 → 178**, dans **21 villes sur 22** (Oualidia : aucun lieu nommé dans OSM). Extraction Overpass sur tout le Maroc (zones MA + EH) le 26/11/2026, fusionnée avec l'extraction Nominatim : plages, ports et marinas, jetées, digues, **caps / pointes rocheuses** (nouveau), **clubs et sites de plongée** (nouveau). Rattachement à la ville la plus proche jusqu'à 60 km (règle Mesayed).
- Filtres : uniquement en mer (pas de lac, barrage, piscine, oued) ; clubs de plongée à moins de 10 km d'un lieu côtier ; Ceuta et Melilla exclues ; ports industriels (terminaux à conteneurs, Tanger Med, Nador West Med, ports de commerce, Jorf Lasfar) et libellés génériques retirés ; doublons fusionnés.
- Plongée : OSM ne référence qu'**1 club** au Maroc (Al Hoceima) et aucun site de plongée — rien n'a été ajouté à la main. Écran Plongée : « Clubs et sites de plongée proches » (≤ 60 km). Mesayed en mode apnée : sites, clubs puis caps en premier.
- `publicPlacesNear()` ; test des lieux mis à jour (types, 60 km). Tests : 112 (core) + 23 (app) ; typecheck OK. Vérifié en capture (Tanger, Al Hoceima).

## Itération 15 (26/11/2026) — plongeurs partout, marée simplifiée

- ✅ `core/diving.ts` : `diveDays()` — pour chaque jour, les créneaux de jour (lever → coucher du soleil) où le risque plongée du moteur de sécurité est **faible**, le risque le plus haut de la journée, la température de l'eau et les changements de marée. Aucune estimation en plus (ni visibilité, ni note de qualité) ; une heure sans données n'est jamais « sûre ». 2 tests.
- ✅ Écran Plongée refait : feu « Puis-je plonger ? » + raison + rappel binôme, eau (avec repère de combinaison existant), houle, courant, vent, lever / coucher du soleil ; **changements de marée du jour** (souvent moins de courant) ; **créneaux de la semaine** ; **visibilité = observations des membres seulement** + bouton « Partager la visibilité » ; spots d'apnée, groupes ; sécurité apnée et rappel réglementation chasse (sans règle inventée).
- ✅ Communauté : raccourci « 🤿 Plongée » (filtre chasse sous-marine). (Bandeau « Plongée maintenant » de l'accueil retiré le 26/11 à la demande ; à la place, tuiles Plongée / Surf / Natation dans l'onglet Pêche, après « Où pêcher ».)
- ✅ Carte marée de l'accueil **simplifiée** : 2 lignes (la mer monte / descend + prochain changement avec compte à rebours ; heures du jour ▲ ▼) ; courbe et explications dans « Plus d'infos ».
- ✅ Textes fr / ar / en / dar ; 2 anciens textes plongée manquants en en / dar ajoutés (trouvés par le test de couverture étendu à `dive.`).
- ⏳ Réseau des plongeurs complet (fiche spot plongée, observations 48 h, profils apnée / surf / nage) : migration de la base à valider (`docs/PROPOSITION_MESAYED_PLONGEURS.md`).
- Tests : 112 (core) + 23 (app) ; typecheck OK. Vérifié en capture.

## Itération 14 (26/11/2026) — marée du jour, semaine, 15 jours, tuiles Pêche

- ✅ Accueil : carte **« Marée aujourd'hui — المد والجزر »** (`components/TideCard.tsx`) : la mer monte / descend, prochain changement avec compte à rebours, pleines et basses mers du jour (passées grisées), courbe avec repère « maintenant », amplitude ; mention « calculé, pas un annuaire officiel ».
- ✅ Accueil : tableau de prévisions sur **toute la semaine** (pas de 3 h).
- ✅ « Voir tout » : **15 jours** (`useForecast(lat, lon, 16)`, appel direct Open-Meteo ; la fonction serveur reste à 7 jours). Vérifié le 26/11 : vent et météo sur 16 jours, mais vagues / niveau de la mer / courant seulement ≈ 9 jours → « — » ensuite, jamais complétés ; note affichée. Mode « chaque heure » limité à 3 jours (72 colonnes) pour la fluidité.
- ✅ Onglet Pêche : la liste devient des **tuiles** groupées (Où pêcher / Apprendre / Outils) avec une phrase de valeur et des chiffres réels (28 poissons, 51 lieux publics, 5 montages par guide).
- Textes fr / ar / en / dar (test de couverture étendu à `tidec.` et `fishtile.`). Vérifié en capture.
- Tests : 110 (core) + 23 (app) ; typecheck OK.

## Itération 13 (26/11/2026) — accueil et onglet Pêche allégés

- ✅ Accueil : le grand bloc « Puis-je sortir ? » devient une **barre de risque d'une ligne** (pastille de couleur + niveau + activité ▾ + ⓘ) ; raison, échelle et aide s'ouvrent sur ⓘ ; l'avertissement « ça change » reste visible (⏱). La sécurité reste en tête de page (règle CLAUDE.md).
- ✅ Les 4 tuiles (vagues, vent, eau, marée) viennent juste après, puis une ligne météo (→ écran Météo). Lieu + 🔎 + 🎯 sur une ligne ; langues derrière 🌐. Section « prochaine fenêtre » retirée de l'accueil (elle est dans Pêche). Mention « pas un avertissement officiel » une seule fois, en bas.
- ✅ Onglet Pêche : score + risque + recommandation + prochaine fenêtre sur une ligne ; facteurs, autres fenêtres et avertissements dans « Pourquoi ? ».
- Le bouton ⚙️ flottant vu sur iPhone est celui des outils de développement d'Expo Go : absent de l'APK et de l'app publiée.
- Vérifié en capture (fr, ar). Tests : 110 + 23 ; typecheck OK.

## Itération 12 (26/11/2026) — schémas des montages

- ✅ 10 schémas de montage dessinés par l'app (SVG, `components/RigDiagram.tsx`) dans les guides spinning et surfcasting : tresse + fluoro, tête plombée, texan / Carolina, poisson nageur et surface, casting jig, coulissant, paternoster, clipots, autoferrant, arraché conique. Style « schéma annoté » (repères, flèches, cotes). Aucune image copiée.
- Étiquettes et cotes **uniquement** tirées du texte sourcé de chaque montage (`parts` / `what` de `core/guides.ts`, champ `diagram` ajouté) — aucune mesure ajoutée ; mention « schéma indicatif, pas à l'échelle ». Diamètres en /100 (fr, en) ou en mm (ar, dar), plages numériques protégées en écriture arabe.
- Étiquettes fr / ar / en / dar (test de couverture étendu à `rigd.`). Vérifié en capture (fr et darija).
- Tests : 110 (core) + 23 (app) ; typecheck OK.

## Itération 11 (25/11/2026) — écran Météo

- ✅ `packages/core/src/weather.ts` : Open-Meteo Forecast (maintenant, 24 h, 7 jours : température, ressenti, humidité, pluie et probabilité, vent, rafales, UV, lever/coucher du soleil). Valeur absente → null → « indisponible ». Tests `weather.test.ts` (fixture) ; requête réelle vérifiée le 25/11/2026.
- ✅ Écran `/weather` (bouton « Météo détaillée » sur l'accueil) : conseils du jour (orage, rafales, pluie, UV), lien vers les vigilances officielles DGM, rappel que le feu de risque de l'accueil prime pour la mer. Textes fr/ar/darija/en. Vérifié visuellement sur le Web ; non vérifié sur appareil.
- 🟡 Seuils des conseils (rafales ≥ 60 km/h, pluie ≥ 60 %) provisoires, « à valider » ; UV ≥ 8 = échelle OMS.
- ✅ (26/11/2026) Météo simplifiée, moins de texte : écran `/weather` en icônes (tuiles icône + valeur, pastilles d'alerte, 7 jours sur une ligne, phrases complètes repliées dans « Plus d'infos ») ; accueil : ligne météo cliquable sans libellé, tuiles mer compactes ; tableau des prévisions : colonne de libellés en icônes + unité. Les libellés complets restent lus par les lecteurs d'écran. Nouvel élément `IconTile`, clés `weather.official_short` / `weather.sea_short` (fr/ar/darija/en). Typecheck + tests OK, vérifié sur le Web ; non vérifié sur appareil.

### Revue avant publication Android (26/11/2026)
- ✅ Tests core 112 + mobile 23, typecheck, tests base PGlite (dont rollback) OK ; build Web OK. Aucun secret commité (seule la clé publique `anon` dans `eas.json`). Build de production = Supabase (pas le mode démo).
- ✅ Corrigé : le fil Communauté ne plante plus si `profiles.is_team` manque (migration du 25/11 **non appliquée en ligne**, constaté le 26/11) ; suppression de compte : les photos des sous-dossiers (`<uid>/spots/…`) sont aussi supprimées ; liens externes (`Linking.openURL`) protégés ; Plongée : garde si l'heure courante est introuvable ; Météo : alignement RTL.
- 🔑 Avant soumission : `npx supabase db push` ; SMTP (Brevo) + modèle e-mail avec `{{ .Token }}` (sinon la connexion par code e-mail échoue) ; Google activé ; supprimer les comptes/spots d'exemple s'ils ont été créés (`seed-example-spots.mjs --delete`).
- 🟡 À décider : légendes des 16 posts d'équipe (récits de sorties à la 1re personne sur photos IA) et noms darija non sourcés — à reformuler avant `seed-community.mjs`.
- 🟡 `npm audit` : 3 vulnérabilités modérées dans l'outillage Expo (`@expo/fingerprint`, build uniquement). `deno check` non lancé (deno absent du poste).

## Itération 10 (25/11/2026) — contenu de lancement de l'équipe MOUJA

- ✅ Migration `20261125000001_team_profiles.sql` : `profiles.is_team` (modifiable seulement par le staff ou le serveur) ; les appels serveur peuvent publier dans un groupe. Annulation testée. Tests `team_tests.sql` (PGlite) OK.
- ✅ App : badge « Équipe MOUJA » sur les posts des comptes équipe, mention « Image d'illustration » sous leurs photos, puce espèce cliquable (fr/ar/darija/en).
- 🟡 🔑 Contenu (`supabase/seed-content/community/`) : 5 comptes équipe, 4 groupes (Surfcasting, Rochers, Bateau, Chasse sous-marine), 16 posts avec photos générées par IA (textes incrustés retirés par recadrage), légendes darija sans poids ni lieu. Contenu validé par test ; script `supabase/scripts/seed-community.mjs` non exécuté (clé `service_role` requise, migration à appliquer avant).

- ✅ Connexion : bouton et plugin Apple retirés (choix du projet). Téléphone : choix du pays (Maroc, Algérie, Tunisie, Libye, Égypte, Mauritanie) avec validation des numéros mobiles par pays (tests). Écran vérifié visuellement (Web).
- 🔑 Diagnostic du projet en ligne (25/11/2026) : seul l'e-mail est activé ; Google et téléphone désactivés dans Supabase. Procédure pas à pas dans `docs/AUTH_PROVIDERS.md` (Google gratuit, numéros de test SMS gratuits).
- ✅ Google activé en ligne et testé par l’équipe (25/11/2026).
- ✅ Connexion par **code e-mail sans mot de passe** (création de compte automatique) ; l’écran n’affiche que les modes activés dans Supabase (`/auth/v1/settings`), téléphone masqué tant que Twilio n’est pas configuré. Tests core + démo, écran vérifié (Web).
- 🔑 À faire : SMTP Brevo + modèles d’e-mail avec `{{ .Token }}` (`docs/AUTH_PROVIDERS.md` § 3), sinon les e-mails n’arrivent qu’à l’équipe Supabase.

## Itération 9 (24/11/2026) — nouveau nom MOUJA / موجة, logo, spots d'exemple

- ✅ Nom affiché : **MOUJA** (fr/en) / **موجة** (ar/darija) dans tous les textes `t()`, `app.json` (nom, description, permissions), accueil, connexion, profil, partage. Identifiants techniques inchangés (`slug` `bhar`, schéma `bhar://`, paquet `ma.bhar.app`, projet EAS) pour ne pas casser le build ni les redirections. Tests i18n OK.
- ✅ Logo (M-vagues, soleil) : icône iOS, icône adaptative Android (avant-plan dans la zone sûre, fond dégradé, monochrome), splash, favicon, `assets/images/logo.png` sur l'accueil et l'écran de connexion. Vérifié visuellement ; non vérifié sur appareil.
- 🟡 🔑 Comptes et spots **d'exemple** pour la base en ligne (`supabase/examples/`, choix de l'utilisateur) : 4 comptes, 10 spots publiés avec images illustratives, poissons, saisons, appâts — tout signalé « exemple », positions approximatives, script `--delete` pour tout retirer **avant le lancement**. Données validées par test ; script non exécuté (clé `service_role` requise).

## Itération 6 (23/11/2026) — photos et connexion Android

- ✅ Photos des **28 espèces** (11 ajoutées : poulpe, calamar, seiche, courbine, ombrine, tassergal, marbré, dorade grise, mulet, saupe, bonite), Wikimedia Commons sous licence libre, auteur + licence + source dans `core/species_photos.ts`, intégrées à l'app. Test : chaque espèce a une photo créditée et embarquée.
- 🟡 Écran « poissons de saison » : utilise les photos embarquées (n'affichait rien sur Android). Typecheck OK, non vérifié sur appareil.
- 🟡 Carte native : `baseUrl` sur la WebView pour que les tuiles OpenStreetMap ne soient plus bloquées sur Android. Non vérifié sur appareil.
- 🟡 🔑 Connexion : voir ligne 4b. Google ✅ ; SMTP Brevo à configurer ; SMS (payant) reporté (`docs/AUTH_PROVIDERS.md`).

## Itération 9 (24/11/2026) — loisirs (nage, surf, apnée), montages, Mesayed apnée

- ✅ Écran **Loisirs** (`app/leisure.tsx`, tuile 🌴 sur l'accueil) : 🏊 nage et 🤿 apnée avec feu de risque calculé par `safety.ts` (seuils « plongée », les plus prudents — dit à l'écran), eau / vagues / courant / vent, rappel binôme et consignes générales ; 🏄 surf : **données seulement** (houle, période, direction, vent, marée, prochaines heures), aucune note de qualité des vagues inventée. Lien mode plongée et spots d'apnée.
- ✅ **Montages adaptés** sur la fiche poisson et la fiche spot Mesayed (`components/Rigs.tsx`) : correspondance directe technique → guide sourcé (`guidesForSpeciesTechniques`, `guidesForSpotTechniques`, testés) ; badge « à valider ».
- ✅ Mesayed : sélecteur **Pêche | Apnée (ghtis)** ; en mode apnée, chaque ville s'ouvre filtrée sur la technique ghtis.
- ⏳ Réseau des plongeurs (fiche spot plongée détaillée, observations de visibilité 48 h, profils « apnée / surf / nage ») : voir `docs/PROPOSITION_MESAYED_PLONGEURS.md` — demande une migration de la base de production (accord nécessaire).
- Tests : 96 (core) + 22 (app) ; typecheck OK.

## Itération 8 (24/11/2026) — backend en ligne, lieux publics Mesayed, APK

- ✅ **Projet Supabase en production configuré** (avec l'accord de l'utilisatrice) : 8 migrations + seed appliqués (`db push --remote --include-seed`), 4 edge functions déployées, secret `CRON_SECRET` défini. Vérifié : 28 espèces, 22 villes, 6 régions lisibles avec la clé anon ; `marine-forecast` répond (HTTP 200).
- ✅ Application connectée (URL + clé **anon** publique dans `eas.json` et `apps/mobile/.env`, ignoré par git) : plus de mode démonstration, donc plus de bandeau ni de faux comptes/publications.
- ⏳ 🔑 Cron horaire des alertes : il reste à créer les secrets du coffre (`vault.create_secret` de `project_url` et `cron_secret`, même valeur que `CRON_SECRET`) — non fait ici (action refusée par le garde-fou de l'agent).
- ✅ Mesayed — **lieux publics** : 51 lieux réels nommés (plages, ports, marinas) dans 16 villes, issus d'OpenStreetMap via Nominatim (ODbL, récupérés le 24/11/2026), `core/public_places.ts` + `public_places_data.ts` (généré). Aucune donnée de pêche ajoutée (test). Liste et carte de chaque ville (marqueurs turquoise), boutons « Voir la mer ici » (risque, météo, heures de nourrissage à cet endroit) et « Itinéraire », lien OSM. 6 villes sans lieu nommé dans OSM (Nador, Larache, Tan-Tan, Tarfaya, Boujdour, Rabat rattachée à Salé).
- Tests : 95 (core) + 20 (app) passent ; typecheck OK.

## Itération 7 (24/11/2026) — lieu libre, météo, échelle de risque à 4 couleurs

- ✅ Recherche de lieu (tout lieu du Maroc, API Geocoding Open-Meteo) + « Ma position » (GPS) : `core/geocode.ts` (URL, analyse, lieu personnalisé rattaché à la région du point de référence le plus proche), testé. Lieu choisi gardé uniquement sur l'appareil ; les formulaires (carnet, observation, publication, Mesayed, assistant) utilisent le point de référence le plus proche (`refPlaceId`).
- ✅ Feu de sécurité basé sur le niveau de risque : 🟢 faible, 🟡 modéré, 🟠 élevé (sortie déconseillée), 🔴 très élevé (ne sortez pas). Même échelle dans le tableau, les jours et les badges. Seuils de `safety.ts` **inchangés**.
- ✅ Carte « Puis-je sortir ? » : raison principale visible, météo actuelle (ciel, air, vent, pluie), choix de l'activité directement sur la carte (le risque en dépend), explication de l'échelle et de la houle longue dans « Pourquoi ? ».
- Vérifié en direct (Mohammédia, 24/11 12:00, vagues 1,36 m / 8,5 s) : bord, surfcasting, général = faible ; rochers, bateau = élevé (2 facteurs modérés : vagues ≥ 1,0 m + énergie de houle ≥ 5 kW/m) ; chasse sous-marine = très élevé.

## Itération 5 (20/11/2026) — préparation au déploiement

- ✅ Photos d'espèces intégrées à l'application (`apps/mobile/assets/species`, 17 JPEG ≈ 2,2 Mo) : corrige l'absence de photos sur Android (Wikimedia refuse les user-agents génériques) et fonctionne hors connexion. Crédits inchangés (`core/species_photos.ts`). Testé.
- ✅ Dépôt git unique (le dépôt imbriqué `apps/mobile/.git` a été déplacé hors du projet) : nécessaire au build EAS du monorepo.
- ✅ `eas.json` (profils `preview` = APK, `production` = AAB) ; projet EAS lié.
- ⏳ Avant publication : voir « Ce qui reste / limites connues ».

## Itération 4 (19/11/2026) — tableau de prévisions, heures de nourrissage, photos, communauté

- ✅ Tableau de prévisions coloré (style tableaux vent/vagues) : une colonne par heure (pas 3 h ou 1 h), lignes ciel, vent, rafales, direction, vagues, période, houle, eau, air, marée, poissons, risque (`components/ForecastTable.tsx`). Les couleurs vent/vagues sont une aide à la lecture, PAS des seuils de sécurité ; la ligne risque vient de `safety.ts`. Version courte (24 h) sur l'accueil, complète dans « Heure par heure ».
- ✅ « Heures où les poissons mangent » chaque jour : `core/feeding.ts` (périodes solunaires majeures/mineures + lever/coucher du soleil), affichées avec l'avertissement « méthode traditionnelle, sans garantie scientifique ». Testé.
- ✅ Photos des 17 espèces : Wikimedia Commons uniquement (CC BY, CC BY-SA, domaine public), auteur + licence + lien source affichés (`core/species_photos.ts`, récupéré le 19/11/2026). Testé (licence et source obligatoires). Grille photo dans « Poissons », grande photo dans la fiche, photo d'espèce dans une prise sans photo.
- ✅ Communauté façon réseau social : grands onglets (Fil / Groupes / Mer en direct), zone « Quoi de neuf ? » + raccourcis (Ma prise / Question / État de la mer), cartes de publication avec avatar, « il y a 2 h », grande photo, étiquettes (espèce, taille, poids, technique), barre J'aime / Commenter / Partager, menu ⋯ (signaler, supprimer, sauvegarder), filtres repliés.
- ✅ Traductions en/dar étendues (communauté, tableau, nourrissage, observations) ; test de couverture élargi.

## Itération 3 (19/11/2026) — design accessible, étape 1/3
- ✅ Langues d'interface : français, anglais, arabe, **darija** (écriture arabe, RTL). Sélecteur à 4 boutons (accueil, profil, réglages). Migration `20261119000001_languages.sql` (contrainte `profiles.language`).
  Traduction en/dar faite écran par écran ; texte manquant → repli fr (anglais) ou ar (darija). Faits : onglets, accueil, sécurité, marée, météo. Darija **à relire par des locuteurs natifs**.
  Les noms de lieux/espèces/régions n'existent qu'en fr/ar (`baseLang`) ; l'assistant répond en français (en) ou en arabe (dar).
- ✅ Accueil redessiné pour un public peu lettré : feu de sécurité (vert/orange/rouge/gris) issu de `assessActivity` (la sécurité prime), avertissement si le risque augmente dans les 24 h, 4 tuiles imagées (vagues, vent, eau, marée), grandes tuiles d'action, jours colorés, boutons « ℹ️ Plus d'infos » (explications simples) ; les données détaillées restent accessibles.
- ✅ Textes et zones tactiles agrandis (≥ 44–48 px), barre d'onglets plus grande.
- ⏳ Étape 2 : écrans pêche, plongée, carte (espèces et communauté faits en itération 4). ⏳ Étape 3 : profil et autres écrans + traduction en/dar restante.

## Itération 2 (17/11/2026)

- ✅ Traduction arabe de tous les écrans utilisateur (états de mer, niveaux, types de groupes, préférences de messages, niveaux d'expérience, formulaires). L'écran d'administration reste en français (outil interne).
- ✅ Politique de conservation des données : `purge_expired_data()` + cron quotidien (cache, notifications, jetons push, signalements clos) — testée.
- ✅ Tests de l'application (backend démo, sécurité HTML de la carte).
- ✅ Carte : message clair si le fond de carte est inaccessible.

## Ce qui reste / limites connues

1. 🔑 **Projet Supabase** à créer (gratuit) puis `supabase db push` + `supabase functions deploy` — voir `docs/DEPLOYMENT.md`.
2. 🔑 **EAS** (`eas init`) pour le `projectId` → nécessaire aux notifications push Android/iOS et aux builds stores.
3. ⏳ Tests sur appareils Android/iOS réels (Expo Go / development build).
4. ⏳ **Données vérifiées** : tailles légales, espèces protégées, fermetures, calendrier par région → à saisir par un éditeur avec la source officielle (outil admin prêt). Aucune valeur n'a été inventée.
5. ⏳ **Darija** : 26 appellations collectées avec leurs sources (usage local, confiance faible/moyenne) — à confirmer (INRH, pêcheurs, marchés).
6. ⏳ Copernicus Marine (courants IBI à meilleure résolution) : compte gratuit requis + extraction côté serveur.
7. 🟡 Visibilité sous-marine : aucune source fiable gratuite en mètres. On affiche un indice calculé Bonne / Moyenne / Trouble (itération 18) et les observations des plongeurs. Les seuils restent à calibrer avec ces observations.
8. ⏳ Photos d'espèces : à ajouter avec licence (ex. Wikimedia Commons).
9. ⏳ Open-Meteo gratuit = **usage non commercial** ; pour un usage commercial, abonnement (clé `OPEN_METEO_API_KEY` côté serveur).
10. ⏳ Tuiles OpenStreetMap : convenir pour démarrer ; à fort trafic, passer à un fournisseur avec quota gratuit (MapTiler/Stadia).

## Décisions techniques

- **Monorepo** : `packages/core` (logique métier pure TypeScript, zéro dépendance) partagé par l'app (Android/iOS/Web) **et** les edge functions Deno (copie synchronisée vérifiée en CI).
- **Expo SDK 58 + Expo Router**, une seule base de code pour les 3 plateformes ; RTL instantané via le style `direction` (pas de redémarrage).
- **Supabase** (Postgres 15 + PostGIS, Auth, Storage, Realtime, Edge Functions, pg_cron) = backend unique.
- **Confidentialité par construction** : coordonnées exactes dans des tables séparées lisibles uniquement par l'auteur ; coordonnées publiques **calculées par trigger** (le client ne peut pas les écrire).
- **Sécurité ≠ pêche** : moteur de risque indépendant ; la recommandation finale est toujours plafonnée par le risque.
- **Aucune donnée inventée** : valeurs absentes = `null` affichées « indisponible » ; marées calculées étiquetées comme telles ; règles/calendrier affichés seulement si « vérifiés » (contrainte SQL).
- **Mode démo** (sans backend) clairement signalé par un bandeau ; les données marines restent réelles.
- **Assistant** à règles (gratuit, sans LLM payant), réponses étiquetées fait / prévision / observation / conseil.

## Problèmes rencontrés

- Le bac à sable de développement n'a pas accès à Open-Meteo (proxy) : les tests utilisent des réponses **synthétiques au format Open-Meteo**, clairement identifiées comme fixtures de test. L'app appelle la vraie API.
- PostGIS indisponible localement : la migration PostGIS est appliquée uniquement sur Supabase (sautée par le script de test local).
- Garde-fous de triggers qui annulaient la modération automatique → ajout d'un contexte système (`bhar.system`).
