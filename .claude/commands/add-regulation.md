---
description: Ajoute une règle de pêche vérifiée (avec source officielle) à BHAR
argument-hint: <espèce / règle / URL source>
---
Demande : $ARGUMENTS
- N'ajoute la règle que si une source OFFICIELLE (Bulletin officiel, DPM) est fournie et lisible ; sinon statut `to_verify` sans valeur.
- Mets à jour `REGULATION_SEED` (packages/core/src/species.ts) ou le champ `legalMinSize`/`protectionStatus`/`closures` de l'espèce avec `verification: 'verified'`, `sources`, `verifiedAt`.
- `npm run seed:generate`, `npm test`, `npm run test:db`.
