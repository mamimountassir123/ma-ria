# Pipeline CI/CD de Mouja — référence

> **À quoi sert ce document :** comprendre et utiliser la chaîne qui mène le code de Mouja jusqu'aux utilisateurs (Android, Web, Supabase).
> **Mise à jour :** 21/12/2026
> **Astuce VS Code :** `Ctrl + Shift + V` pour afficher ce fichier en mode lecture.

## Sommaire

1. [Aide-mémoire](#1-aide-mémoire)
2. [Le flux en un coup d'œil](#2-le-flux-en-un-coup-dœil)
3. [CI, CD, pipeline : les trois notions clés](#3-ci-cd-pipeline--les-trois-notions-clés)
4. [Les fichiers et outils du projet](#4-les-fichiers-et-outils-du-projet)
5. [Procédure : publier une version Android](#5-procédure--publier-une-version-android)
6. [Dépannage : erreurs déjà rencontrées](#6-dépannage--erreurs-déjà-rencontrées)
7. [Glossaire](#7-glossaire)
8. [État actuel et reste à faire](#8-état-actuel-et-reste-à-faire)

---

## 1. Aide-mémoire

| Je veux… | Je fais… |
|---|---|
| Mettre mon poste à jour | `git pull` |
| Vérifier le code avant d'envoyer | `npm test` puis `npm run typecheck` |
| Lancer un build Android (piste alpha) | `git tag android-vX.Y.Z` puis `git push maria android-vX.Y.Z` |
| Suivre un build | GitHub → dépôt `ma-ria` → **Actions** → **Android build (.aab)** |
| Récupérer le fichier `.aab` | Ouvrir le run → section **Artifacts** → `mouja-aab` |
| Publier en production | Play Console → **Tests fermés → Alpha** → **Promouvoir la version** → Production |
| Mettre à jour la base Supabase | `npx supabase db push` (manuel, avant de publier l'app) |
| Déployer les edge functions | `npx supabase functions deploy <nom>` (manuel) |

**Règles à retenir**

- Un nom de tag ne sert **qu'une seule fois** (ex. `android-v1.4.3-test1` existe déjà).
- On pousse sur le remote **`maria`** (dépôt `ma-ria`). Le remote `origin` (dépôt `bhar`) est l'ancien dépôt.
- On ne publie en production **qu'un build déjà testé** sur une piste de test. On le **promeut**, on ne le reconstruit pas.

---

## 2. Le flux en un coup d'œil

| # | Étape | Qui | Type |
|---|---|---|---|
| 1 | Coder sur une branche (ex. `guide-malin-v2`) | Développeur | — |
| 2 | `git push maria <branche>` | Développeur | — |
| 3 | Ouvrir une **PR** vers `main` : la CI vérifie le code | Robot | **CI** |
| 4 | Fusionner dans `main` : Cloudflare Pages reconstruit le site | Robot | **CD Web** |
| 5 | `supabase db push` et `functions deploy` si la base a changé | Développeur | Manuel |
| 6 | Pousser un tag `android-v*` | Développeur | — |
| 7 | Build `.aab` signé, puis envoi sur la piste alpha | Robot | **CD Android** |
| 8 | Tester sur téléphone depuis la piste alpha | Développeur | Manuel |
| 9 | Promouvoir en production (déploiement progressif) | Développeur | Manuel, **volontairement** |

- **CI** = étape 3
- **CD** = étapes 4 et 7
- **Pipeline** = tout, de 1 à 9

---

## 3. CI, CD, pipeline : les trois notions clés

### Pipeline
La **chaîne complète** qui transforme du code en application publiée. Un geste simple (push, tag) déclenche un robot qui enchaîne les étapes. Si une étape échoue, il s'arrête et rien de cassé n'est livré.

### CI — Continuous Integration (intégration continue)
Le **contrôle qualité automatique**. À chaque envoi de code, le robot vérifie que rien n'est cassé. **Il ne livre rien.**

Pour Mouja, la CI vérifie :
- que les tests passent ;
- que les types TypeScript sont corrects ;
- que la copie du core dans `supabase/functions` est à jour ;
- que `seed.sql` est à jour ;
- que la base de données passe ses tests SQL ;
- que les edge functions compilent ;
- que le site Web se construit.

### CD — Continuous Delivery / Deployment (livraison / déploiement continu)
La **livraison automatique** une fois le code validé.

| Variante | Fonctionnement | Mouja |
|---|---|---|
| **Continuous Delivery** | Le robot livre jusqu'à une piste de test ; un humain décide du passage en production | ✅ C'est notre choix |
| **Continuous Deployment** | Le robot va jusqu'en production tout seul | ❌ Non |

---

## 4. Les fichiers et outils du projet

| Élément | Rôle | Déclenché par |
|---|---|---|
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | CI : 3 jobs (`core-and-app`, `database`, `functions`) | push sur `main`, PR |
| [`.github/workflows/android-build.yml`](../.github/workflows/android-build.yml) | CD Android : build `.aab` et envoi sur Google Play | tag `android-v*`, bouton **Run workflow** |
| [`apps/mobile/eas.json`](../apps/mobile/eas.json) | Profils de build : `preview` (APK) et `production` (AAB) | — |
| [`apps/mobile/app.json`](../apps/mobile/app.json) | Numéro de version visible (`version`) | — |
| Cloudflare Pages, projet `mouja` | Hébergement du site Web (`mouja-83i.pages.dev`) | push sur la branche suivie |
| Play Console, `ma.lmaria.app` | Distribution Android | — |

**Secrets GitHub** (dépôt `ma-ria` → Settings → Secrets and variables → Actions) :

| Secret | Sert à | Où le créer |
|---|---|---|
| `EXPO_TOKEN` | Se connecter à Expo et récupérer la clé de signature | expo.dev → Account settings → Access tokens |
| `PLAY_SERVICE_ACCOUNT_JSON` | Envoyer le `.aab` sur Google Play | Google Cloud → compte de service `github-play-upload` → clé JSON |

---

## 5. Procédure : publier une version Android

### Étape A — Préparer
1. `git pull` : le poste est à jour.
2. `npm test` et `npm run typecheck` : tout est vert.
3. Si la base a changé : `npx supabase db push` et le déploiement des fonctions concernées.
4. Si c'est une nouvelle version publique : changer `version` dans `apps/mobile/app.json` (ex. `1.4.4`).

### Étape B — Construire
```bash
git tag android-v1.4.4
git push maria android-v1.4.4
```
GitHub lance **Android build (.aab)**, qui dure environ 25 min. Succès = pastille verte.

### Étape C — Tester
1. Play Console → **Tester et publier → Tests → Tests fermés → Alpha** : la version apparaît.
2. Onglet **Testeurs** : copier le **lien d'inscription**, l'ouvrir sur le téléphone, accepter, puis installer depuis le Play Store.
3. Vérifier les écrans principaux sur un vrai appareil.

### Étape D — Publier en production
1. Piste Alpha → **Promouvoir la version → Production**.
2. Écrire les **notes de version** (FR et AR).
3. Choisir un **déploiement progressif** (ex. 20 %), puis passer à 100 % si aucun crash.
4. Google examine la version (de quelques heures à quelques jours).

---

## 6. Dépannage : erreurs déjà rencontrées

| Symptôme | Cause | Solution |
|---|---|---|
| `Error: Release in track targeting no countries` (step **Upload to Google Play**) | La piste n'a aucun pays sélectionné | Play Console → la piste → **Pays/régions** → ajouter le Maroc, etc. |
| Pas de bouton **Run workflow** dans Actions | Le workflow n'existe pas sur la branche par défaut (`main`) | Lancer avec un tag, ou fusionner le workflow dans `main` |
| Avertissement `'track' is deprecated… migrate to 'tracks'` | Ancien paramètre de l'action d'upload | Non bloquant ; remplacer `track:` par `tracks:` |
| Le tag est refusé ou ne déclenche rien | Nom déjà utilisé, ou ne commence pas par `android-v` | Choisir un nouveau nom `android-v…` |

**Lire une erreur :** Actions → le run ❌ → le job → le **step ❌** → les dernières lignes du log.

---

## 7. Glossaire

### GitHub Actions
| Terme | Définition |
|---|---|
| **Workflow** | Fichier `.yml` qui décrit une suite de tâches automatiques |
| **Trigger** (déclencheur) | Événement qui démarre un workflow : push, PR, tag, bouton manuel (`workflow_dispatch`) |
| **Run** | Une exécution d'un workflow (une ligne de l'onglet Actions) |
| **Job** | Groupe de tâches exécuté sur une même machine |
| **Step** | Une commande à l'intérieur d'un job |
| **Runner** | Machine temporaire de GitHub qui exécute un job, détruite après |
| **Action** | Brique réutilisable (ex. `actions/checkout` récupère le code) |
| **Secret** | Clé chiffrée, lue par le workflow, invisible dans les logs |
| **Artifact** | Fichier produit par un run et conservé (ex. `mouja.aab`, 30 jours) |
| **Log** | Journal de ce que chaque step a affiché |

### Git
| Terme | Définition |
|---|---|
| **Remote** | Copie du dépôt sur GitHub (`maria`, `origin`) |
| **Branche** | Ligne de travail parallèle (`main`, `guide-malin-v2`) |
| **Branche par défaut** | Branche principale aux yeux de GitHub (`main`) |
| **Commit** | Enregistrement de modifications |
| **Push / Pull** | Envoyer vers / récupérer depuis GitHub |
| **Fast-forward** | Pull sans conflit : la branche avance simplement |
| **Tag** | Étiquette fixe sur un commit, souvent un numéro de version |
| **Pull Request (PR)** | Demande de fusion d'une branche, avec relecture et CI |
| **Merge** | Fusion de deux branches |

### Android et Google Play
| Terme | Définition |
|---|---|
| **Build** | Transformation du code en application installable |
| **EAS** | Outil d'Expo qui construit les apps ; `--local` = build sur le runner GitHub (gratuit) |
| **.aab** | Android App Bundle, format exigé par Google Play |
| **.apk** | Fichier Android installable directement, pour les tests |
| **Keystore** | Clé de signature de l'app, stockée chez Expo. **Perdue = plus de mises à jour possibles** |
| **version** | Numéro visible par l'utilisateur (ex. `1.4.3`) |
| **versionCode** | Numéro interne toujours croissant, géré automatiquement par EAS |
| **Profil de build** | Configuration de build dans `eas.json` |
| **Service account** | Compte robot Google autorisé à publier |
| **Track** (piste) | Canal de distribution : `internal`, `alpha`, `beta`, `production` |
| **Edit** | Transaction de l'API Google Play : ouvrir, déposer, valider (*commit*) |
| **Promotion** | Passage d'une version testée vers une autre piste, sans reconstruire |
| **Staged rollout** | Publication progressive à un pourcentage des utilisateurs |

**Les pistes Google Play, de la plus restreinte à la plus large :**

| Piste | Qui peut installer | Pays requis |
|---|---|---|
| `internal` (test interne) | Jusqu'à 100 testeurs choisis | Non |
| `alpha` (test fermé) | Liste de testeurs | Oui |
| `beta` (test ouvert) | Toute personne qui s'inscrit | Oui |
| `production` | Tout le monde | Oui |

### Environnements et backend
| Terme | Définition |
|---|---|
| **Environnement** | Version complète du système (app + base) |
| **Production (prod)** | Ce qu'utilisent les vrais utilisateurs |
| **Staging (préprod)** | Copie de la prod pour tester sans risque |
| **Migration** | Script qui modifie la structure de la base (`supabase/migrations`) |
| **Edge functions** | Code serveur hébergé chez Supabase (`marine-forecast`, `assistant`…) |

---

## 8. État actuel et reste à faire

| Élément | État | Remarque |
|---|---|---|
| CD Android | ✅ Fonctionne | Build #5 (`android-v1.4.3-test2`) réussi jusqu'à la piste alpha |
| CI | ⚠️ Rouge sur GitHub | Les mêmes contrôles passent en local : à diagnostiquer |
| CD Web | ⚠️ Partiel | Cloudflare Pages via Git ; `wrangler.jsonc` pointe encore vers l'ancien Worker `ma-ria` |
| CD Backend (Supabase) | ❌ Manuel | `db push` et `functions deploy` à la main |
| Staging | ❌ Absent | `preview` et `production` utilisent la même base |
| iOS | ❌ Absent | Pas de build ni de TestFlight |
| Validation production dans GitHub | ❌ Absent | Environnement `production` avec approbation |

**Prochaines actions**
1. Tester le build #5 sur téléphone, puis le promouvoir en production.
2. Diagnostiquer la CI rouge.
3. PR `guide-malin-v2` → `main` (les branches ont divergé : fusion avec résolution de conflits).
4. Petits correctifs : `track` → `tracks`, nettoyer `wrangler.jsonc`, retirer le remote `origin`.
5. Automatiser Supabase, créer un staging, ajouter iOS.
