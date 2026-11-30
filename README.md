# BHAR — La mer, en toute simplicité

Plateforme marine pour le Maroc (extensible à l'international) : conditions de mer, marées, courants,
assistant de pêche, mode plongée, base d'espèces (français / darija / scientifique), carnet de pêche,
alertes personnalisées et **BHAR Community**. Android, iOS et Web avec **un seul backend**.

## Démarrage rapide

```bash
npm install                 # Node 20+ (22 recommandé)
npm test                    # tests du moteur métier (@bhar/core)
npm run web                 # lance l'app Web (Expo) — mode démo si pas de backend
cd apps/mobile && npx expo start   # Android / iOS via Expo Go ou development build
```

Sans variables d'environnement, l'app démarre en **mode démonstration** (bandeau violet) :
données marines réelles (Open-Meteo), comptes et communauté simulés en mémoire.

### Brancher le backend (Supabase)

1. Créer un projet sur https://supabase.com (offre gratuite).
2. `npx supabase link --project-ref <ref>` puis `npx supabase db push` (migrations) et `psql … -f supabase/seed.sql`.
3. `npx supabase functions deploy marine-forecast alerts-dispatch assistant catch-conditions`
4. Secrets : `npx supabase secrets set CRON_SECRET=… [OPEN_METEO_API_KEY=…] [EXPO_ACCESS_TOKEN=…]`
5. Copier `apps/mobile/.env.example` en `apps/mobile/.env` et renseigner l'URL + clé anon.

Détails : [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Structure

```
packages/core/        Logique métier partagée (TS pur) + 62 tests
supabase/migrations/  Schéma, RLS, PostGIS, Storage, cron
supabase/functions/   Edge functions (Deno) : prévisions en cache, alertes, assistant, conditions historiques
supabase/tests/       Tests SQL (RLS, confidentialité, modération)
apps/mobile/          Application Expo (Android, iOS, Web)
docs/                 Architecture, sources de données, déploiement
PROJECT_PROGRESS.md   État d'avancement détaillé
```

## Tests

| Commande | Contenu |
|---|---|
| `npm test` | moteur marine, marées, astro, sécurité, pêche, alertes, assistant, confidentialité, modération |
| `npm run test:db` | migrations + 27 scénarios RLS sur PostgreSQL local |
| `npm run typecheck` | TypeScript core + app |
| `deno check supabase/functions/*/index.ts` | edge functions |
| `cd apps/mobile && npx expo export -p web` | build Web |

## Principes non négociables

- Jamais de prévision, règle, taille légale ou nom darija inventés : `null` → « indisponible » ; règles affichées seulement si vérifiées avec source et date.
- La sécurité prime toujours sur l'activité des poissons.
- Les coordonnées exactes d'un spot ne sont jamais publiées automatiquement.
- Les observations communautaires ne sont jamais présentées comme des prévisions officielles.

Données marines : Open-Meteo (CC BY 4.0, gratuit pour usage non commercial). Fond de carte © OpenStreetMap.
