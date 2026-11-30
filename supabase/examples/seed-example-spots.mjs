// Comptes et spots d'EXEMPLE pour présenter l'application (Lmaria / لمارية).
//
// ⚠️ Tout ce que ce script crée est FICTIF et signalé comme tel :
//    - noms d'utilisateur « exemple_… », nom affiché « … (exemple) », bio explicite ;
//    - nom de chaque spot préfixé « [Exemple] », description « Spot d'exemple — ne pas utiliser pour pêcher » ;
//    - images = illustrations marquées « Exemple · صورة توضيحية » (aucune photo réelle d'un lieu) ;
//    - poissons, saisons et appâts = déclarations d'exemple (comme le ferait un auteur), PAS des données vérifiées ;
//    - positions approximatives uniquement (grille ~5,5 km), jamais exactes.
//    À SUPPRIMER AVANT LE LANCEMENT PUBLIC : `node supabase/examples/seed-example-spots.mjs --delete`.
//
// Usage (depuis la racine du dépôt, clé de service = Supabase → Project Settings → API → service_role) :
//   PowerShell : $env:SUPABASE_URL="https://xxx.supabase.co"; $env:SUPABASE_SERVICE_ROLE_KEY="..."; node supabase/examples/seed-example-spots.mjs
//   Supprimer  : même chose avec --delete
// La clé de service contourne la sécurité (RLS) : ne jamais la mettre dans l'app ni la committer.
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let sb; // client créé seulement à l'exécution (le fichier est importé par un test sans clé)
const DIR = path.dirname(fileURLToPath(import.meta.url));
const EMAIL_DOMAIN = 'exemple.lmaria.invalid'; // domaine réservé : aucun e-mail réel n'est envoyé
const NOTE_FR = "Spot d'exemple créé pour présenter l'application — informations fictives, ne pas utiliser pour pêcher.";
const NOTE_AR = 'مثال لتقديم التطبيق — معلومات غير حقيقية، لا تعتمد عليها للصيد.';

export const ACCOUNTS = [
  { key: 'yassine', username: 'exemple_yassine', display_name: 'Yassine (exemple)', city: 'Mohammedia', techniques: ['rock_fishing', 'shore'] },
  { key: 'karim', username: 'exemple_karim', display_name: 'Karim (exemple)', city: 'Casablanca', techniques: ['surfcasting'] },
  { key: 'said', username: 'exemple_said', display_name: 'Saïd (exemple)', city: 'Essaouira', techniques: ['rock_fishing', 'boat'] },
  { key: 'amine', username: 'exemple_amine', display_name: 'Amine (exemple)', city: 'Agadir', techniques: ['surfcasting', 'shore'] },
];

const sp = (species_id, seasons, baits = null) => ({ species_id, seasons, baits });

// lat/lon : proches du point de référence de la ville (< 60 km, contrôlé par la base). Visibilité « approximate ».
export const SPOTS = [
  { by: 'yassine', city: 'mohammedia', name: 'Rochers nord', place: 'rocks', tech: ['rod', 'spinning'], lat: 33.725, lon: -7.375, img: [2, 1],
    species: [sp('loup', ['autumn', 'winter'], 'sardine, crevette / سردين، كروفيت'), sp('sar', ['spring', 'autumn'], 'ver, crevette / دود، كروفيت'), sp('dorade-royale', ['autumn'], 'moule, crevette / بوزروك، كروفيت')] },
  { by: 'karim', city: 'casablanca', name: 'Corniche ouest', place: 'rocks', tech: ['rod', 'surfcasting'], lat: 33.6, lon: -7.68, img: [1, 3],
    species: [sp('sar', ['autumn', 'winter'], 'ver / دود'), sp('marbre', ['summer', 'autumn'], 'ver, couteau / دود، الموس'), sp('mulet', ['spring', 'summer'], 'pain / خبز')] },
  { by: 'karim', city: 'sale', name: 'Grande plage', place: 'beach', tech: ['surfcasting'], lat: 34.06, lon: -6.82, img: [3, 2],
    species: [sp('ombrine', ['summer', 'autumn'], 'ver, crevette / دود، كروفيت'), sp('marbre', ['summer'], 'ver / دود'), sp('courbine', ['spring', 'summer'], 'sardine, seiche / سردين، سيبيا')] },
  { by: 'yassine', city: 'rabat', name: 'Digue de l\'embouchure', place: 'jetty', tech: ['rod', 'spinning'], lat: 34.03, lon: -6.84, img: [2],
    species: [sp('loup', ['winter'], 'leurre, sardine / لورا، سردين'), sp('mulet', ['spring', 'summer'], 'pain / خبز'), sp('tassergal', ['autumn'], 'leurre / لورا')] },
  { by: 'karim', city: 'el-jadida', name: 'Plage sud', place: 'beach', tech: ['surfcasting'], lat: 33.24, lon: -8.49, img: [3],
    species: [sp('courbine', ['spring', 'summer'], 'sardine / سردين'), sp('ombrine', ['summer'], 'ver / دود'), sp('sole', ['winter'], 'ver / دود')] },
  { by: 'said', city: 'oualidia', name: 'Passe de la lagune', place: 'estuary', tech: ['rod', 'spinning'], lat: 32.74, lon: -9.03, img: [1, 2],
    species: [sp('loup', ['autumn', 'winter'], 'crevette vivante / كروفيت حي'), sp('dorade-royale', ['summer', 'autumn'], 'crabe / قبقوب'), sp('seiche', ['spring'], 'turlutte / بلانطا')] },
  { by: 'said', city: 'safi', name: 'Falaises', place: 'cliff', tech: ['rod'], lat: 32.33, lon: -9.26, img: [2],
    species: [sp('sar', ['autumn', 'winter'], 'moule / بوزروك'), sp('dorade-grise', ['summer'], 'ver / دود'), sp('congre', ['winter'], 'sardine / سردين')] },
  { by: 'said', city: 'essaouira', name: 'Rochers du port', place: 'rocks', tech: ['rod', 'spinning'], lat: 31.5, lon: -9.77, img: [1, 2, 3],
    species: [sp('sar', ['autumn', 'winter'], 'ver, moule / دود، بوزروك'), sp('saupe', ['summer'], 'algue, pain / الطحالب، خبز'), sp('poulpe', ['winter', 'spring'], null)] },
  { by: 'amine', city: 'agadir', name: 'Plage nord', place: 'beach', tech: ['surfcasting', 'spinning'], lat: 30.45, lon: -9.64, img: [3, 1],
    species: [sp('courbine', ['spring', 'summer'], 'sardine / سردين'), sp('tassergal', ['autumn'], 'leurre / لورا'), sp('bonite', ['summer'], 'leurre / لورا')] },
  { by: 'amine', city: 'dakhla', name: 'Pointe de la baie', place: 'beach', tech: ['surfcasting'], lat: 23.72, lon: -15.93, img: [3],
    species: [sp('courbine', ['spring', 'summer', 'autumn'], 'mulet vif / بوري حي'), sp('ombrine', ['autumn'], 'ver / دود'), sp('calamar', ['winter'], 'turlutte / بلانطا')] },
];

const must = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); return r.data; };

async function listExampleUsers() {
  const out = [];
  for (let page = 1; ; page++) {
    const d = must(await sb.auth.admin.listUsers({ page, perPage: 200 }), 'listUsers');
    out.push(...d.users.filter((u) => u.email?.endsWith('@' + EMAIL_DOMAIN)));
    if (d.users.length < 200) return out;
  }
}

async function remove() {
  const users = await listExampleUsers();
  for (const u of users) {
    const files = must(await sb.storage.from('media').list(`${u.id}/spots`, { limit: 100 }), 'list files');
    if (files.length) must(await sb.storage.from('media').remove(files.map((f) => `${u.id}/spots/${f.name}`)), 'remove files');
    must(await sb.auth.admin.deleteUser(u.id), 'deleteUser'); // profil, spots, photos, espèces : supprimés en cascade
    console.log('supprimé', u.email);
  }
  console.log(`${users.length} compte(s) d'exemple supprimé(s).`);
}

async function create() {
  const existing = await listExampleUsers();
  if (existing.length) {
    console.error(`Des comptes d'exemple existent déjà (${existing.length}). Lancez d'abord --delete.`);
    process.exit(1);
  }
  const ids = {};
  for (const a of ACCOUNTS) {
    const u = must(await sb.auth.admin.createUser({
      email: `${a.username}@${EMAIL_DOMAIN}`, email_confirm: true, password: randomUUID() + 'Aa1!',
      user_metadata: { username: a.username, display_name: a.display_name, language: 'fr' },
    }), 'createUser').user;
    ids[a.key] = u.id;
    must(await sb.from('profiles').update({ city: a.city, techniques: a.techniques, bio: `Compte d'exemple — sera supprimé avant le lancement. · ${NOTE_AR}` }).eq('id', u.id), 'profile');
    console.log('compte', a.username);
  }
  const images = [1, 2, 3].map((i) => readFileSync(path.join(DIR, 'images', `exemple-${i}.jpg`)));
  for (const s of SPOTS) {
    const author = ids[s.by];
    const spot = must(await sb.from('fishing_spots').insert({
      author_id: author, city_id: s.city, name: `[Exemple] ${s.name}`, place_type: s.place, techniques: s.tech,
      description: `${NOTE_FR}\n${NOTE_AR}`, dangers: 'Exemple : rochers glissants, vérifiez toujours l’état de la mer. · مثال: الحجر كيزلق، شوف حالة البحر ديما.',
      location_visibility: 'approximate',
    }).select('id').single(), 'spot');
    must(await sb.from('fishing_spot_locations').insert({ spot_id: spot.id, lat: s.lat, lon: s.lon }), 'location');
    for (const [pos, n] of s.img.entries()) {
      const p = `${author}/spots/${randomUUID()}.jpg`;
      must(await sb.storage.from('media').upload(p, images[n - 1], { contentType: 'image/jpeg', upsert: false }), 'upload');
      must(await sb.from('fishing_spot_media').insert({ spot_id: spot.id, path: p, position: pos }), 'media');
    }
    must(await sb.from('fishing_spot_species').insert(s.species.map((x) => ({ spot_id: spot.id, ...x, bait_note: 'Exemple · مثال' }))), 'species');
    // Les insertions passent en « pending » ; la clé de service publie (pas d'utilisateur connecté = contexte serveur).
    must(await sb.from('fishing_spots').update({ status: 'published' }).eq('id', spot.id), 'publish');
    console.log('spot', s.city, s.name);
  }
  console.log(`${ACCOUNTS.length} comptes et ${SPOTS.length} spots d'exemple publiés. Suppression : --delete`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis (voir l’en-tête du fichier).');
    process.exit(1);
  }
  sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  (process.argv.includes('--delete') ? remove() : create()).catch((e) => { console.error(e.message); process.exit(1); });
}
