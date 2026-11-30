---
description: Lance toute la batterie de tests BHAR et résume les résultats
---
Exécute dans l'ordre et rapporte succès/échecs (sans masquer d'erreur) :
1. `npm test`
2. `npm run typecheck`
3. `npm run sync:functions` puis `deno check supabase/functions/*/index.ts` (si Deno est installé)
4. `npm run test:db` (si PostgreSQL est disponible)
5. `cd apps/mobile && npx expo export -p web`
Corrige les erreurs trouvées, relance, puis mets à jour la section « Résultats des tests » de PROJECT_PROGRESS.md.
