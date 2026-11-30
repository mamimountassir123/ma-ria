/**
 * Publie le contenu de lancement de l'équipe Lmaria (comptes « équipe », groupes, posts + photos).
 * Contenu : supabase/seed-content/community/content.json et images/.
 *
 * Les comptes sont marqués is_team = true : l'app affiche le badge « Équipe Lmaria » et signale
 * les photos comme images d'illustration. Aucune coordonnée, aucun poids, aucune taille.
 *
 * Usage (la clé service reste sur votre machine, ne jamais la committer) :
 *   SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... node supabase/scripts/seed-community.mjs
 *   node supabase/scripts/seed-community.mjs --dry-run      (vérifie le contenu sans rien envoyer)
 * Relançable : les comptes, groupes et posts déjà présents sont ignorés.
 * Prérequis : migration 20261125000001_team_profiles.sql appliquée (supabase db push).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'seed-content', 'community');
const content = JSON.parse(fs.readFileSync(path.join(DIR, 'content.json'), 'utf8'));
const dry = process.argv.includes('--dry-run');

// ---------- validation (aussi exécutée par les tests) ----------
const keys = new Set(content.accounts.map((a) => a.key));
const slugs = new Set(content.groups.map((g) => g.slug));
for (const g of content.groups) if (!keys.has(g.owner)) throw new Error(`groupe ${g.slug} : propriétaire inconnu`);
for (const p of content.posts) {
  if (!keys.has(p.author)) throw new Error(`${p.image} : auteur inconnu`);
  if (p.group && !slugs.has(p.group)) throw new Error(`${p.image} : groupe inconnu`);
  if (!fs.existsSync(path.join(DIR, 'images', p.image))) throw new Error(`${p.image} : image absente`);
}
console.log(`Contenu OK : ${content.accounts.length} comptes, ${content.groups.length} groupes, ${content.posts.length} posts.`);
if (dry) process.exit(0);

const url = process.env.SUPABASE_URL ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('Définir SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API).');
  process.exit(1);
}
const { createClient } = await import('@supabase/supabase-js');
const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const must = ({ data, error }, what) => { if (error) throw new Error(`${what} : ${error.message}`); return data; };

// ---------- comptes équipe ----------
const ids = {};
for (const a of content.accounts) {
  let prof = must(await sb.from('profiles').select('id').eq('username', a.username).maybeSingle(), `profil ${a.username}`);
  if (!prof) {
    const res = await sb.auth.admin.createUser({
      email: `${a.username}@equipe.lmaria.invalid`,
      password: crypto.randomBytes(32).toString('base64url'), // jamais stocké : compte sans connexion
      email_confirm: true,
      user_metadata: { username: a.username },
    });
    if (res.error) throw new Error(`compte ${a.username} : ${res.error.message}`);
    prof = { id: res.data.user.id };
    console.log('compte créé   ', a.username);
  } else console.log('compte présent', a.username);
  ids[a.key] = prof.id;
  must(await sb.from('profiles').update({
    username: a.username, display_name: a.display_name, bio: content.bio, language: a.language,
    techniques: a.techniques, is_team: true, is_private: false, allow_dm: 'nobody',
  }).eq('id', prof.id), `profil ${a.username}`);
}

// ---------- groupes ----------
const groupIds = {};
for (const g of content.groups) {
  let row = must(await sb.from('groups').select('id').eq('slug', g.slug).maybeSingle(), `groupe ${g.slug}`);
  if (!row) {
    row = must(await sb.from('groups').insert({
      slug: g.slug, name: g.name, description: g.description, kind: 'technique', technique: g.technique,
      is_private: false, created_by: ids[g.owner],
    }).select('id').single(), `groupe ${g.slug}`);
    console.log('groupe créé   ', g.slug);
  } else console.log('groupe présent', g.slug);
  groupIds[g.slug] = row.id;
}

// ---------- posts (du dernier au premier : le post 01 apparaît en haut du fil) ----------
const teamIds = Object.values(ids);
for (const p of [...content.posts].reverse()) {
  const exists = must(await sb.from('posts').select('id').in('author_id', teamIds).eq('body', p.body).limit(1), 'recherche post');
  if (exists.length) { console.log('post présent  ', p.image); continue; }
  const author = ids[p.author];
  const id = crypto.randomUUID();
  must(await sb.from('posts').insert({
    id, author_id: author, type: p.type, body: p.body, species_id: p.species, technique: p.technique,
    group_id: p.group ? groupIds[p.group] : null, location_visibility: 'none',
  }), `post ${p.image}`);
  const file = fs.readFileSync(path.join(DIR, 'images', p.image));
  const objectPath = `${author}/${crypto.randomUUID()}.jpg`;
  must(await sb.storage.from('media').upload(objectPath, file, { contentType: 'image/jpeg' }), `photo ${p.image}`);
  must(await sb.from('post_media').insert({ post_id: id, path: objectPath, kind: 'image', position: 0 }), `média ${p.image}`);
  console.log('post publié   ', p.image);
}
console.log('Terminé.');
