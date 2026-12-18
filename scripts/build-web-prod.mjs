// Build Web de production (Cloudflare) avec les mêmes valeurs publiques Supabase que le build Android
// (profil "production" de apps/mobile/eas.json). Une variable déjà définie (ex. dans Cloudflare) garde la priorité.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const eas = JSON.parse(readFileSync(new URL('../apps/mobile/eas.json', import.meta.url), 'utf8'));
const env = { ...process.env };
for (const [k, v] of Object.entries(eas.build?.production?.env ?? {})) {
  if (k.startsWith('EXPO_PUBLIC_') && !env[k]) env[k] = v;
}
if (!env.EXPO_PUBLIC_SUPABASE_URL || !env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
  throw new Error('EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY manquants : le site partirait en mode démo.');
}
execSync('npx expo export --platform web', { cwd: new URL('../apps/mobile/', import.meta.url), stdio: 'inherit', env });
