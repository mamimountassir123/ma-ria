/**
 * Tests base de données SANS PostgreSQL installé : PGlite (PostgreSQL compilé en WebAssembly).
 * Applique auth_stub + migrations (PostGIS et storage exclus, comme run-local.sh) + seed,
 * exécute mesayed_tests.sql, puis vérifie l'annulation et la réapplication de la migration Mesayed.
 * rls_tests.sql utilise des méta-commandes psql (\gset) : il reste couvert par `npm run test:db`.
 * Usage : npm run test:db:lite
 */
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
  // gen_random_uuid() est natif depuis PostgreSQL 13 ; l'extension pgcrypto n'existe pas dans PGlite
  .replace('create extension if not exists pgcrypto;', '-- pgcrypto (non disponible dans PGlite)');

const db = new PGlite();
async function run(label, file) {
  try { await db.exec(read(file)); console.log('OK   ', label); }
  catch (e) { console.error('FAIL ', label, '\n     ', e.message, e.where ?? ''); process.exit(1); }
}

await run('auth_stub', 'tests/auth_stub.sql');
for (const f of fs.readdirSync(path.join(ROOT, 'migrations')).sort()) {
  const sql = read(`migrations/${f}`);
  if (sql.includes('create extension if not exists postgis') || sql.includes('storage.')) { console.log('SKIP ', f, '(PostGIS / storage Supabase)'); continue; }
  await run(f, `migrations/${f}`);
}
await run('seed.sql', 'seed.sql');
await run('mesayed_tests.sql', 'tests/mesayed_tests.sql');
await run('team_tests.sql', 'tests/team_tests.sql');
await run('message_notifications_tests.sql', 'tests/message_notifications_tests.sql');
await run('social_notifications_tests.sql', 'tests/social_notifications_tests.sql');
await run('rollback notifications sociales', 'rollbacks/20261204000001_social_notifications.down.sql');
await run('réapplication notifications sociales', 'migrations/20261204000001_social_notifications.sql');
await run('rollback notifications messages', 'rollbacks/20261203000001_message_notifications.down.sql');
await run('réapplication notifications messages', 'migrations/20261203000001_message_notifications.sql');
await run('rollback équipe', 'rollbacks/20261125000001_team_profiles.down.sql');
await run('réapplication équipe', 'migrations/20261125000001_team_profiles.sql');
await run('rollback recherche par nom', 'rollbacks/20261208000001_spot_name_search.down.sql');
await run('rollback Mesayed', 'rollbacks/20261120000001_mesayed.down.sql');
const left = (await db.query("select count(*)::int n from pg_tables where schemaname = 'public' and tablename in ('cities','fishing_spots','fishing_spot_locations','fishing_spot_media','fishing_spot_species','species_baits')")).rows[0].n;
const moderate = (await db.query("select pg_get_functiondef('public.moderate'::regproc) d")).rows[0].d;
if (left !== 0 || moderate.includes('fishing_spot')) { console.error('FAIL  rollback incomplet'); process.exit(1); }
console.log('OK    rollback : tables supprimées, fonctions d\'origine restaurées');
await run('réapplication Mesayed', 'migrations/20261120000001_mesayed.sql');
await run('réapplication recherche par nom', 'migrations/20261208000001_spot_name_search.sql');
console.log('ALL PGLITE DATABASE TESTS PASSED');
