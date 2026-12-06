# BHAR — instructions pour Claude

Projet : plateforme marine / pêche / plongée / communauté (Maroc d'abord). Android + iOS + Web, **backend unique Supabase**.
Lire d'abord `PROJECT_PROGRESS.md` (état réel) puis `docs/ARCHITECTURE.md`.

## Règles non négociables
- Ne jamais inventer : prévision, observation, règle juridique, taille légale, période de reproduction, distribution, nom darija.
  Donnée absente → `null` → « indisponible ». Règles/calendrier affichés seulement si `verification = 'verified'` avec source + date.
- Clarté de l'eau (décision du propriétaire, 29/11/2026) : elle peut être affichée seulement comme **indice calculé** (Bonne / Moyenne / Trouble), à partir des vagues et du vent (`clarity.ts`), et **jamais comme une mesure en mètres**. Elle est toujours étiquetée « estimation calculée par MOUJA, à vérifier sur place », avec les raisons. Elle ne change jamais le niveau de sécurité. Les observations des plongeurs sont affichées séparément.
- Sécurité ≠ pêche : le moteur `safety.ts` prime toujours (`recommendation = not_recommended` dès risque élevé).
- Affichage (décisions du propriétaire, 06/12/2026) : **l'information d'abord, jamais de refus**. Les verdicts (« غير مستحسن », « خطر … مرتفع جداً ») ne s'affichent qu'en petite ligne de rappel en bas (`Reminders`), jamais en gros en haut ; le Guide malin donne toujours montage, matériel et conditions, même quand le risque est élevé ou inconnu (le risque reste calculé et rappelé). Les sources ne s'affichent pas sur les écrans : un seul petit lien « 📚 Sources » (`SourcesLink`) ouvre la page `/sources`. Mode clair/sombre : changement sur place, sans recharger l'app (`setThemePref`, styles via `themed()`).
- Coordonnées exactes jamais publiques automatiquement (tables `*_private_locations`, triggers).
- Observation communautaire ≠ prévision officielle. Prévision calculée ≠ avertissement officiel (DGM).
- Données simulées : uniquement en tests (fixtures) ou en mode démo signalé par le bandeau.
- Ne jamais marquer une fonctionnalité « terminée » dans PROJECT_PROGRESS.md sans implémentation + test.

## Structure
- `packages/core` : logique métier TS pur (aucune dépendance), importée avec extensions `.ts`. Toute logique partagée va ici.
- `supabase/functions/_shared/core` : COPIE de `packages/core/src` → `npm run sync:functions` après toute modif du core.
- `supabase/seed.sql` est GÉNÉRÉ : `npm run seed:generate`.
- `apps/mobile` : Expo SDK 58, Expo Router (`src/app`), UI dans `src/components`, accès données via `src/lib/backend` (interface `Backend`, implémentations Supabase et Démo).
- Textes : toujours via `t()` ; ajouter chaque clé en **fr ET ar** dans `packages/core/src/i18n.ts` (un test vérifie la parité).

## Commandes
- `npm test` · `npm run typecheck` · `npm run test:db` · `deno check supabase/functions/*/index.ts`
- `cd apps/mobile && npx expo export -p web` (build Web) · `npx expo start`
- Expo : utiliser `npx expo install <pkg>` (versions compatibles SDK). Voir `docs/EXPO_AGENTS.md`.

## Méthode
Après chaque phase : tests → mise à jour de `PROJECT_PROGRESS.md` → commit + push (voir `/push`).
