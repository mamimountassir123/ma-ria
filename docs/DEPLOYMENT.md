# Installation & déploiement

## Prérequis
- Node.js 22, npm 10+ ; Git
- (backend) compte Supabase gratuit + `npx supabase` CLI
- (mobile) compte Expo (`npx eas-cli login`) pour les builds et les notifications push
- (tests DB locaux) PostgreSQL 15+ (`initdb`, `pg_ctl`, `psql`)

## 1. Installer et tester
```bash
npm install
npm test && npm run typecheck
npm run test:db            # Linux/macOS/WSL avec PostgreSQL
```

## 2. Backend Supabase
```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push                          # migrations (core, PostGIS, storage + cron)
psql "$DATABASE_URL" -f supabase/seed.sql     # régions, espèces, darija sourcée, sources, groupes
npm run sync:functions                        # copie @bhar/core dans les edge functions
npx supabase functions deploy marine-forecast alerts-dispatch assistant catch-conditions
npx supabase secrets set CRON_SECRET=$(openssl rand -hex 24)
# optionnel : OPEN_METEO_API_KEY (usage commercial), EXPO_ACCESS_TOKEN (push sécurisé)
```
Dans le SQL editor (pour le cron horaire) :
```sql
select vault.create_secret('https://<ref>.supabase.co', 'project_url');
select vault.create_secret('<la valeur de CRON_SECRET>', 'cron_secret');
```
Donner le rôle admin à votre compte :
```sql
insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = 'vous@exemple.ma';
```
Auth → URL Configuration : ajouter `bhar://`, l'URL Web de production et `http://localhost:8081`.

## 3. Application
```bash
cp apps/mobile/.env.example apps/mobile/.env   # URL + clé anon Supabase, EAS projectId
cd apps/mobile
npx expo start                 # Expo Go / web
npx eas-cli init               # crée le projectId (push)
npx eas-cli build -p android   # / -p ios
npx expo export -p web         # dossier dist/ → Netlify, Vercel, Cloudflare Pages, Supabase Storage…
```
Le Web est une SPA (`web.output = single`) : configurer la réécriture de toutes les routes vers `index.html`.

## 4. Conservation & suppression des données
- Suppression de compte : bouton dans Profil → `delete_my_account()` (cascade sur toutes les données personnelles et médias référencés).
- Export : `export_my_data()` (JSON).
- `forecast_cache` : purge recommandée (cron) des entrées expirées depuis > 7 jours.
- Notifications : purge recommandée après 90 jours.
