# Lmaria — Audit de pré-production (étape 1 : audit seul, aucun code modifié)

_Date : 02/12/2026 · Branche `contenu-especes` · commit `3304998`_

## 0. Ce qui a réellement été exécuté (et ce qui ne l'a pas été)

| Catégorie | Exécuté | Réussi | Échoué | Bloqué |
|---|---|---|---|---|
| Tests unitaires `@bhar/core` (vitest) | 112 | 112 | 0 | – |
| Tests app mobile (vitest) | 23 | 23 | 0 | – |
| Typecheck (core + mobile) | 2 | 2 | 0 | – |
| Base de données PGlite (migrations, seed, Mesayed, équipe, rollbacks) | 18 étapes | 15 | 0 | 3 migrations sautées (PostGIS / storage, non simulables) |
| `npm run test:db` (PostgreSQL réel) | 0 | – | – | 1 (PostgreSQL absent du poste) |
| `deno check` edge functions | 0 | – | – | 1 (Deno absent) |
| Build Web (`expo export -p web`) | 1 | 1 | 0 | – |
| Sondes en direct sur la production (lecture seule, clé `anon`) | 17 | 17 | 0 | – |
| Appels en direct Open-Meteo (format, fuseau) | 3 | 2 | **1** (fuseau, voir DATA-2) | – |
| Pages légales en ligne | 3 | 3 (confidentialité, suppression) | **1** (pas de CGU) | – |
| Tests sur appareil Android / iOS | 0 | – | – | **tous** (pas d'appareil ni d'émulateur ici) |
| 12 profils utilisateurs en conditions réelles | 0 | – | – | **12** (pas de comptes de test créés, pas d'appareil) |
| Charge / utilisateurs simultanés | 0 | – | – | **tous** (pas d'outil de charge, ne pas charger la prod sans accord) |
| UI multi-écrans (petit mobile, tablette, desktop) | 0 en rendu | – | – | analyse du code seulement |

**Total : 177 vérifications exécutées, 172 réussies, 2 échouées, 3 sautées ; les tests sur appareil, les 12 profils, la charge et le rendu UI sont BLOQUÉS.**
Tout le reste du rapport vient d'une **revue de code ligne par ligne** (3 revues indépendantes : sécurité, données marines, front-end). Les constats critiques ont été revérifiés à la main dans le code. Aucun test n'est marqué « réussi » sans avoir été exécuté.

**Conclusion : l'application n'est PAS prête pour la production.** 4 problèmes critiques sont ouverts (sécurité maritime, confidentialité, heures fausses).

---

## 1. Analyse du projet (phase 1)

- **Architecture** : monorepo npm. `packages/core` (logique métier TypeScript pur, copiée dans les edge functions), `apps/mobile` (Expo SDK 58, Expo Router, Android / iOS / Web), `supabase` (Postgres + PostGIS, RLS, Storage, 4 edge functions Deno, pg_cron).
- **Production** : projet Supabase `naevgnyvydljttfvivmx` en ligne : 7 profils, 1 post, `marine-forecast` répond en 1,3 s, `alerts-dispatch` refuse sans secret (403). Auth en ligne : e-mail + Google activés, téléphone désactivé, inscription ouverte, confirmation e-mail activée.
- **Données marines** : Open-Meteo Marine + Forecast (gratuit, **non commercial**), marées calculées à partir du niveau de la mer modélisé, cache serveur 60 min + cache HTTP 10 min + cache mémoire client 20 min.
- **État** : React context (`app-context.tsx`) + hooks locaux ; aucun cache disque des prévisions.
- **Rôles existants dans le code** : `admin`, `moderator`, `editor` (cumulables) ; drapeaux `is_private`, `is_suspended`, `is_team` ; groupes owner / moderator / member, statuts active / pending / banned. Le code ne définit pas « 12 profils ». Les 12 scénarios reconstruits pour les testeurs : 1. visiteur non connecté, 2. utilisateur standard, 3. compte privé, 4. suspendu, 5. équipe, 6. modérateur, 7. éditeur, 8. admin, 9. propriétaire / modérateur de groupe, 10. membre en attente d'un groupe privé, 11. membre banni, 12. abonné d'un compte privé. **À confirmer avec votre liste de 12 profils.**
- **Dette technique** : aucune `ErrorBoundary`, aucun outil de suivi des erreurs (Sentry…), messages d'erreur serveur affichés bruts, fil Communauté en `ScrollView` (pas `FlatList`), `expo-image` installé mais inutilisé, écran admin en français non traduit, aucun retry / timeout réseau, `deno check` et tests PostgreSQL non relancés depuis le 19/11.
- **Dépendances** (`npm audit --omit=dev`) : 6 vulnérabilités (1 critique `cross-spawn`, 4 modérées, 1 faible), **toutes dans l'outillage de build Expo**, pas dans l'app livrée. Risque faible ; `npm audit fix` à tester (sans `--force`).

---

## 2. Bugs critiques

### CRIT-1 — Feu vert « risque faible » alors que le vent est inconnu
- **Où** : `packages/core/src/safety.ts:85-87,119-121`. Conséquences dans `diving.ts:346`, accueil `(tabs)/index.tsx:111`, `ForecastTable.tsx:34`.
- **Reproduire** : l'API Forecast (vent) échoue, par exemple sur un 429, et l'API Marine répond. Ou bien une heure a des vagues calmes et `windSpeed = null`.
- **Attendu** : risque « inconnu » (gris), aucune heure de plongée « sûre ».
- **Réel** : `wind_missing` a un impact 0, donc **risque faible (vert)**. Rafales et orage manquants sont ignorés. `diveDays` propose des créneaux « sûrs ».
- **Solution** : renvoyer `unknown` dès que les vagues **ou** le vent manquent (sauf si un autre facteur donne déjà ≥ élevé) et signaler les rafales manquantes. Ajouter un test. Aucun seuil n'est modifié.

### CRIT-2 — Toutes les heures affichées ont 1 h de retard sur l'heure légale marocaine
- **Où** : `packages/core/src/openMeteo.ts:62,79,192` (décalage repris de `utc_offset_seconds`), `tides.ts:209`, `alerts.ts:51-66`, `TideCard.tsx:22`. Incohérent avec `solunar.tsx:10` (heure de l'appareil) et `catch-conditions/index.ts:14` (+1 en dur).
- **Vérifié en direct le 02/12/2026** : Open-Meteo avec `timezone=Africa/Casablanca` renvoie `utc_offset_seconds: 0` (« GMT »), lever du soleil 07:17. L'heure légale actuelle (ICU / Node) est **GMT+01:00**, donc lever ≈ 08:17.
- **Attendu** : pleine mer, basse mer, fenêtres de pêche, lever / coucher et heures silencieuses à l'heure du téléphone du pêcheur.
- **Réel** : 1 h d'avance affichée (ex. « pleine mer 14:00 » pour 15:00 réel), et 1 h d'écart entre l'écran Solunaire et l'accueil.
- **Solution** : demander l'API en GMT et convertir avec le fuseau `Africa/Casablanca` de l'appareil (Intl, à vérifier sous Hermes) ; tests aux dates de bascule du Ramadan. **À valider ensuite sur un vrai téléphone.**

### CRIT-3 — Un modérateur de groupe peut rendre publiques les coordonnées exactes d'un autre membre
- **Où** : `supabase/migrations/20261117000001_core.sql:912` (policy `edit own post` ouverte à `is_group_mod`) + `20261125000001_team_profiles.sql:52-58` (le garde ne fige que les champs de modération et l'auteur).
- **Reproduire** : A crée un groupe (il en devient modérateur). B publie dans ce groupe avec position « aucune ». A envoie `PATCH /rest/v1/posts?id=eq.<post> {"location_visibility":"exact"}`.
- **Attendu** : refus.
- **Réel** : le trigger recalcule `public_lat/lon` depuis la table privée, et **la position exacte de B devient publique**. A peut aussi réécrire le texte de B. Contraire à la règle non négociable n° 3.
- **Solution** : retirer `is_group_mod` de la policy UPDATE (garder DELETE). Dans `posts_guard`, si l'appelant n'est pas l'auteur, figer `body`, `location_visibility`, `group_id`, `type`, `species_id`… Nouvelle migration + test SQL + rollback.

### CRIT-4 — Conditions d'utilisation (CGU) absentes
- **Où** : aucune page CGU (`lmaria.expo.app/terms` renvoie l'app, pas une page) ; aucune acceptation à l'inscription (`auth.tsx`).
- **Pourquoi c'est bloquant** : une app avec contenu publié par les utilisateurs doit avoir des conditions acceptées qui interdisent les contenus abusifs (politique Google Play « contenu généré par les utilisateurs », Apple 1.2).
- **Solution** : rédiger les CGU (à faire valider juridiquement, pas par moi), les publier à côté de `confidentialite.html` et ajouter une case ou mention à la connexion.

---

## 3. Bugs de priorité haute

| ID | Module | Problème | Reproduire → attendu / réel | Solution |
|---|---|---|---|---|
| HIGH-1 | `apps/mobile/src/lib/marine.ts:36-46` | Course entre requêtes : le risque d'un autre lieu s'affiche | Lieu A (réseau lent), puis lieu B (en cache) → la réponse A arrive en dernier et s'affiche sous le nom de B | Ignorer les réponses périmées (drapeau `cancelled` ou clé de requête) |
| HIGH-2 | Accueil, Pêche | Données potentiellement anciennes sans date visible ; aucun rechargement au retour au premier plan ni à minuit | App ouverte la veille → prévision et « aujourd'hui » figés | « Mis à jour il y a X min » sous la barre de risque, avertissement au-delà de 2 h, rechargement sur `AppState` + tick par minute |
| HIGH-3 | `supabase/functions/_shared/deps.ts:37` | Prévision **partielle** (une API en échec) mise en cache 60 min pour tous | 429 sur Forecast → tout le monde reçoit le vent manquant pendant 1 h (aggrave CRIT-1) | TTL de 5 min si une source manque |
| HIGH-4 | `lib/backend/supabase.ts:44,174`, `auth.tsx` | « Mot de passe oublié » cassé sur Android / iOS | Ouvrir le lien e-mail sur le téléphone → « Auth session missing! » | Lire le lien entrant (`Linking`) et appeler `sessionFromRedirect` |
| HIGH-5 | Communauté (`supabase.ts:288-301`) | Post publié avant l'envoi des photos ; un échec puis une nouvelle tentative crée un doublon | Couper le réseau pendant l'envoi | Envoyer les photos d'abord, ou RPC transactionnelle + clé d'idempotence |
| HIGH-6 | Toute l'app | Aucune `ErrorBoundary` : une exception de rendu fait planter l'app | Ex. `post.public_lon!.toFixed` sur une valeur absente | `ErrorBoundary` dans `_layout` + suivi des erreurs |
| HIGH-7 | Comptes privés / groupes privés | Les demandes d'abonnement et d'adhésion ne peuvent être ni acceptées ni refusées (aucune interface ni méthode) | Suivre un compte privé → demande bloquée pour toujours | Écran « demandes » + méthodes backend |
| HIGH-8 | `post_media` (`core.sql:446`, storage) | On peut référencer le fichier privé d'un autre, qui devient lisible publiquement | Abonné d'un compte privé → recopie le chemin dans son post public | Trigger : chemin = dossier de l'auteur, `unique(path)` |
| HIGH-9 | Badge d'activité (`fishing.tsx:55`, `index.tsx:205`) | « Favorable 80/100 » vert affiché à côté de « risque très élevé » | Journée à forte houle | Griser ou masquer le score si risque ≥ élevé (la recommandation est déjà plafonnée) |

## 4. Bugs de priorité moyenne

- **DATA** : l'assistant dit « mer plutôt calme » si le vent est inconnu (`assistant.ts:151`, `?? 0`). Le risque d'une journée ignore les heures inconnues (`index.tsx:88,98`). Aucun timeout réseau (`marine.ts:27`). Aucun retry, aucune déduplication des appels. Un rafraîchissement hors ligne efface la prévision affichée (`marine.ts:43`).
- **SÉCURITÉ** :
  - greffe sur une conversation privée : `conversation_members` UPDATE sans `WITH CHECK` (`core.sql:957`), il faut connaître l'UUID ;
  - risque de déni de service sur les alertes de sécurité : `alert_rules` illimitées, `alerts-dispatch` `limit(5000)` séquentiel ;
  - quota Open-Meteo épuisable : `marine-forecast` sans auth, coordonnées non bornées ; `catch-conditions` sans cache ;
  - masquage automatique par 3 comptes jetables, sans captcha ;
  - `exp://**` + `https://bhar.app` dans les URL de redirection (`config.toml:28`), à vérifier dans le tableau de bord de production.
- **AUTH / RÔLES** :
  - erreurs de connexion brutes en anglais (`auth.tsx:34-44`) ;
  - option « mot de passe » inutilisable pour les comptes créés par code ;
  - jeton non relancé au retour au premier plan (`startAutoRefresh` / `AppState`) ;
  - utilisateur suspendu jamais informé ;
  - onglets admin non filtrés par rôle (erreurs RLS brutes pour éditeur / modérateur) ;
  - pas de « réactiver », pas d'aperçu du contenu signalé.
- **COMMUNAUTÉ** :
  - doubles envois (commentaires, observations, groupes, messages : bouton non désactivé) ;
  - J'aime / suppression : échec silencieux ; suppression sans confirmation ; le fil revient en haut ;
  - pagination : doublons, bouton « voir plus » permanent, curseur qui saute des posts ;
  - images sans cache, URL signées d'1 h, donc images cassées après 1 h ;
  - écrans post / groupe / profil bloqués sur le spinner en cas d'erreur.
- **CARTE** :
  - rechargement complet à chaque filtre ;
  - pas de « Réessayer » ;
  - pas de `onError` en natif ;
  - GPS refusé ou coupé dans `post/new` : aucun retour, exception non gérée.
- **ERREURS** : environ 15 promesses sans `catch` (admin, alertes, carnet, réglages : la suppression de compte qui échoue ne dit rien). Messages serveur affichés bruts partout.

## 5. Bugs de priorité basse

- Flèche de direction « nord » quand la direction est inconnue (`map.tsx:44`).
- Dates pré-remplies en UTC (`logbook.tsx:23`, `post/new.tsx:33`).
- Mention « marée calculée » seulement dans « Plus d'infos ».
- Faux abonnés (`accept follow`).
- Contournement du bannissement de groupe.
- Déplacement de son post dans un groupe privé.
- `is_blocked_between` exécutable par `anon`.
- Comparaison du secret cron non constante.
- `e.message` renvoyé par les edge functions.
- `avatar_url` libre.
- Export RGPD incomplet (et seulement 1 500 caractères sur mobile).
- Suppression impossible pour un compte staff ayant modéré.
- Quotas contournables.
- UUID en `Math.random`.
- Polices de 9 à 11 px.
- Textes en dur (admin, pied de profil, attribution carte).
- Chevrons non inversés en RTL.
- N+1 sur les conversations.
- Polling des messages toutes les 8 s.

## 6. Données marines (phase 3)

- **Validation** : solide. `num()` transforme NaN / null en `null`, fusion par horodatage, erreurs HTTP et JSON gérées. Si Open-Meteo est en panne, un message d'erreur s'affiche, **jamais de donnée inventée ni de vieille donnée affichée comme actuelle** (`setData(null)`).
- **Fraîcheur** : âge réel jusqu'à environ 90 min ; date visible seulement dans « Plus de détails » (voir HIGH-2).
- **Fuseau / minuit** : voir CRIT-2 et HIGH-2.
- **Aucune règle propre à une ville** : les seuils dépendent seulement de l'activité, donc la logique est cohérente partout.
- **Seuils de sécurité** : **aucun n'a de source citée dans le code**, sauf UV ≥ 8 (OMS). Je ne propose pas de nouvelles valeurs : ils doivent être validés par un expert maritime (DGM, Marine royale, INRH, moniteurs de plongée) avant le lancement.

| Activité | Vagues (m) mod./élevé/très élevé | Vent (km/h) | Rafales (km/h) | Courant (km/h) | Source |
|---|---|---|---|---|---|
| Pêche sur rochers | 1,0 / 1,5 / 2,5 | 25 / 38 / 50 | 40 / 55 / 70 | 2 / 3,5 / 5 | à valider |
| Pêche du bord | 1,5 / 2,0 / 3,0 | 28 / 40 / 55 | 40 / 55 / 70 | 2 / 3,5 / 5 | à valider |
| Surfcasting | 1,8 / 2,5 / 3,5 | 30 / 42 / 55 | 40 / 55 / 70 | 2 / 3,5 / 5 | à valider |
| Bateau | 1,0 / 1,8 / 2,5 | 20 / 30 / 40 | 35 / 45 / 60 | 2,5 / 4 / 6 | à valider |
| Chasse sous-marine | 0,6 / 1,0 / 1,5 | 20 / 30 / 40 | 40 / 55 / 70 | 1,0 / 1,8 / 2,8 | à valider |
| Plongée | 0,8 / 1,2 / 2,0 | 20 / 30 / 40 | 40 / 55 / 70 | 1,0 / 1,8 / 2,8 | à valider |
| Général | 1,5 / 2,5 / 3,5 | 28 / 40 / 55 | 40 / 55 / 70 | 2 / 3,5 / 5 | à valider |

Autres règles à valider :
- puissance de houle (0,49·H²·T) avec ses paliers ;
- houle longue (≥ 12 s) ;
- dégradation rapide (+0,5 m ou +15 km/h en 3 h) ;
- orage (codes WMO 95 / 96 / 99) → élevé ou très élevé ;
- 2 facteurs modérés → élevé ; 2 facteurs élevés → très élevé ;
- confiance des alertes (≤ 24 h haute, ≤ 72 h moyenne) ;
- météo terrestre (rafales ≥ 60, pluie ≥ 60 %, déjà marquées « provisoires ») ;
- combinaison de plongée par température de l'eau.

## 7. Sécurité (phase 4) — vérifié correct

- RLS sur les 38 tables.
- Pas d'auto-promotion de rôle.
- `is_suspended` et `is_team` figés.
- Toutes les fonctions SECURITY DEFINER ont un `search_path`.
- Tables de positions exactes lisibles par l'auteur seul (vérifié en direct : `anon` lit `[]`).
- `forecast_cache` refusé à `anon`.
- Aucun e-mail ni téléphone dans `profiles` (vérifié en direct).
- Vues en `security_invoker`.
- Buckets : écriture limitée à `uid/`, `media` privé avec types et taille limités.
- **Seule la clé publique `anon` est commitée**. Aucun `service_role`, aucun `.env` dans l'historique, rien dans le build Web.
- Photos réencodées (EXIF / GPS retirés).
- Carte Leaflet : échappement, SRI, iframe en bac à sable.
- `alerts-dispatch` protégé (403 vérifié en direct).

## 8. Performance (phase 5)

Rien n'a été **mesuré** (aucun appareil, aucun outil de charge). Risques identifiés dans le code :
- fil en `ScrollView` qui grossit en mémoire ;
- images sans cache ;
- carte rechargée à chaque filtre ;
- N+1 sur les messages ;
- polling toutes les 8 s ;
- pas de timeout réseau en mer ;
- quota Open-Meteo partagé (environ 10 000 appels par jour en gratuit), c'est le principal risque de montée en charge.

Démarrage léger (AsyncStorage + `getSession`). **14 tests individuels réussis ne prouvent pas la tenue en charge** : faire un test k6 ou Artillery contre un projet Supabase **de test**, pas la production.

## 9. UI / UX (phase 6), d'après le code

- Pas de débordement évident à 320 px.
- Libellés arabes possiblement tronqués dans les grands onglets.
- Polices de 9 à 11 px à agrandir.
- États vides affichés avant la fin du chargement (Groupes, Observations).
- Erreurs brutes en anglais.
- L'identité (océan, grandes tuiles, feu coloré) est cohérente : **aucune refonte nécessaire**.

À faire tester sur appareil : petit Android (360 px), iPhone SE, tablette, desktop, en arabe et en français.

## 10. Fonctionnalités manquantes

1. Modifier un post ou un commentaire.
2. Supprimer son commentaire.
3. Accepter ou refuser les demandes (abonnement, groupe).
4. Débloquer un utilisateur.
5. Réactiver un compte suspendu dans l'interface admin.
6. Mot de passe oublié sur mobile.
7. Lier téléphone et e-mail.
8. Mode hors ligne (cache disque).
9. Indicateur de dernière mise à jour.
10. Suivi des erreurs.
11. Export de données complet sur mobile.
12. Messages en temps réel et compteur de non-lus.
13. Motifs de signalement.
14. CGU.

## 11. Améliorations proposées (phase 7) — rien n'est implémenté

| # | Fonction | Valeur | Complexité | Priorité |
|---|---|---|---|---|
| 1 | Indicateur « mis à jour il y a X min » + alerte si ancien | Sécurité : le pêcheur sait si la donnée est fraîche | Faible | **Obligatoire avant lancement** (HIGH-2) |
| 2 | Explications des alertes de sécurité (facteur principal en clair, « données incomplètes ») | Compréhension pour un public peu lettré | Faible (les facteurs existent déjà) | Haute |
| 3 | États hors ligne / données indisponibles clairs, dernière prévision gardée et datée | Usage en mer avec mauvais réseau | Moyenne | Haute |
| 4 | Résumé des conditions de pêche (une phrase) | Confort | Faible | Moyenne |
| 5 | Signalements communautaires de l'état de la mer | Déjà présent en partie (« Mer en direct », observations) ; à mettre en avant | Faible | Moyenne |
| 6 | Suivi des erreurs (Sentry, offre gratuite) | Indispensable pour voir les plantages des 14 testeurs | Faible | **Obligatoire avant lancement** |
| 7 | Tableau de bord admin (signalements, inscriptions, échecs API) | Pilotage | Moyenne à élevée | Après lancement |

## 12. Checklist de production (phase 9)

### Obligatoire avant lancement
| Point | État |
|---|---|
| Corriger CRIT-1 à CRIT-4 et HIGH-1 à HIGH-9 | ❌ |
| Seuils de sécurité validés par un expert et sourcés | ❌ |
| **Licence Open-Meteo** : usage commercial = abonnement payant (le gratuit est non commercial) | ❌ à décider |
| Migration `team_profiles` appliquée en ligne | ✅ vérifié (`is_team` lisible en prod) |
| Cron des alertes : secrets du coffre (`project_url`, `cron_secret`) | ❌ non fait (PROJECT_PROGRESS) → **aucune alerte push ne part** |
| SMTP (Brevo) + modèle avec `{{ .Token }}` | ❌ non vérifiable ici → sinon la connexion par code e-mail échoue au-delà du quota Supabase |
| URL de redirection de prod sans `exp://**`, `site_url` = domaine réel | ❓ à vérifier dans le tableau de bord |
| Captcha à l'inscription + limites de débit auth | ❌ |
| Sauvegardes : offre Supabase gratuite = **aucune sauvegarde restaurable par vous** → passer en Pro (sauvegardes quotidiennes) ou faire un `pg_dump` programmé | ❌ |
| Suivi des erreurs (Sentry) + `ErrorBoundary` | ❌ |
| Politique de confidentialité en ligne | ✅ `lmaria.expo.app/confidentialite.html` |
| Page de suppression de compte en ligne + suppression dans l'app | ✅ page en ligne ; suppression in-app présente (cas staff à corriger) |
| CGU | ❌ (CRIT-4) |
| HTTPS / domaine | ✅ `lmaria.expo.app` en HTTPS ; domaine propre optionnel |
| Comptes et spots d'exemple supprimés (`seed-example-spots.mjs --delete`) | ❓ à vérifier |
| `deno check` + `npm run test:db` (PostgreSQL) relancés | ❌ outils absents de ce poste |
| Tests des 12 profils sur appareils Android et iOS réels | ❌ |
| Procédure de rollback : rollbacks SQL présents pour 3 migrations sur 9 ; app = build EAS précédent ; pas de procédure écrite | 🟡 à écrire |

### Optionnel (après lancement)
- Tableau de bord admin.
- Mode hors ligne complet.
- Modification des posts.
- Messages en temps réel.
- Copernicus Marine.
- Fournisseur de tuiles de carte (MapTiler / Stadia) à fort trafic.
- `npm audit fix` (outillage).
- Domaine propre.

---

## 13. Ordre de correction proposé (étape 2, avec votre accord)
1. CRIT-1 (risque avec vent inconnu) + HIGH-3 (cache partiel) + HIGH-9 (badge) + assistant `?? 0`. Logique `core` + tests.
2. CRIT-3 + HIGH-8 + conversation `WITH CHECK`. **Nouvelle migration à appliquer en production** (votre accord explicite sera demandé avant `db push`).
3. CRIT-2 (fuseau). Core + tests de bascule, puis vérification sur téléphone.
4. HIGH-1, HIGH-2, HIGH-4, HIGH-5, HIGH-6 (app).
5. Priorités moyennes.

CRIT-4 (CGU), la validation des seuils, la licence Open-Meteo et les sauvegardes sont **des décisions à prendre de votre côté**, pas du code.
