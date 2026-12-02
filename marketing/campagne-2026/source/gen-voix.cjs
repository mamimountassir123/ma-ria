// Génère VOIX.md : le texte de chaque réplique à enregistrer, avec personnage, minutage et nom de fichier.
// Les textes viennent directement des épisodes (ep1.js … ep7.js), donc toujours synchronisés avec les vidéos.
// Usage : node gen-voix.cjs
const fs = require('fs');
const path = require('path');

const load = (n) => { const window = {}; new Function('window', fs.readFileSync(path.join(__dirname, `ep${n}.js`), 'utf8'))(window); return window.EP; };
// Qui parle, réplique par réplique (dans l'ordre des sous-titres). N = narrateur (voix off).
const SPK = {
  1: ['Simo', 'Si Hamid', 'Simo', 'Si Hamid', 'N', 'N', 'N', 'N', 'N', 'N', 'Si Hamid', 'N'],
  2: ['Poisson loup', 'Poisson dorade', 'Si Hamid', 'N', 'N', 'N', 'N', 'N', 'Poisson loup', 'N'],
  3: ['Simo', 'Poisson dorade', 'Si Hamid', 'N', 'N', 'N', 'N', 'N', 'N', 'Poisson dorade', 'N'],
  4: ['Simo', 'Si Hamid', 'Simo', 'Si Hamid', 'N', 'N', 'N', 'N', 'N', 'N', 'Si Hamid', 'N'],
  5: ['Simo', 'Karim', 'N', 'N', 'N', 'N', 'N', 'N', 'Karim', 'N'],
  6: ['Yassine', 'Simo', 'Simo', 'Yassine', 'N', 'N', 'N', 'N', 'N', 'N', 'Simo', 'N'],
  7: ['N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N', 'N'],
};
const FILE = { 'Simo': 'simo', 'Si Hamid': 'hamid', 'Karim': 'karim', 'Yassine': 'yassine', 'Poisson loup': 'loup', 'Poisson dorade': 'dorade', 'N': 'narrateur' };
const TITLES = { 1: 'Surfcasting ou spinning ?', 2: 'Pourquoi ça ne mord pas ?', 3: 'Mauvais appât, mauvais montage', 4: 'La mer est trop forte', 5: 'Apnée et chasse sous-marine', 6: 'Surf ou baignade ?', 7: 'Découvrir Lmaria' };
const ts = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

let md = `# Voix off — textes à enregistrer (darija)

Généré par \`source/gen-voix.cjs\` à partir des épisodes : les textes et minutages sont ceux des vidéos actuelles.

- **Personnage N = narrateur** (voix off qui explique l'app pendant que l'écran du téléphone est montré).
- **Durée max** = temps pendant lequel la bulle ou la légende est à l'écran. Si une réplique dure plus longtemps,
  ce n'est pas grave : j'allonge la scène au montage.
- Les comédiens peuvent **adapter la formulation** pour qu'elle sonne naturelle en darija de leur région,
  à une condition : **ne jamais changer le sens des messages de sécurité** (« ما تخرجش », « ماشي ضمانة »,
  « ماشي بوحدك », « ماشي تحذير رسمي », « تقدير، ماشي قياس »…).
- Une réplique = un fichier, nommé comme dans la colonne « Fichier ».

## Les voix (casting)

| Personnage | Voix |
|---|---|
| **Si Hamid** | homme, 50–60 ans, voix posée et chaleureuse, un peu taquin, accent populaire (Casablanca / côte atlantique) |
| **Simo** | homme, 20–25 ans, rapide, enthousiaste, un peu tête brûlée, rit facilement |
| **Karim** | homme, 30 ans, calme et sérieux, voix de moniteur rassurant |
| **Yassine** | homme, 20–25 ans, surfeur détendu, très souriant |
| **Poisson loup / poisson dorade** | voix comiques (une plus grave, une plus aiguë), peuvent être faites par les mêmes comédiens |
| **Narrateur (N)** | homme ou voix neutre, clair, rythme moyen, ton de conseil d'ami (pas publicitaire) |

`;
let total = 0;
for (let n = 1; n <= 7; n++) {
  const ep = load(n), spk = SPK[n];
  if (spk.length !== ep.subs.length) throw new Error(`ep${n} : ${ep.subs.length} répliques, ${spk.length} personnages`);
  md += `## Épisode ${n} — ${TITLES[n]}\n\n| # | Temps | Personnage | Darija | Traduction | Durée max | Fichier |\n|---|---|---|---|---|---|---|\n`;
  ep.subs.forEach(([a, b, ar, fr], i) => {
    const who = spk[i] === 'N' ? 'Narrateur' : spk[i];
    md += `| ${i + 1} | ${ts(a)} | ${who} | ${ar.replace(/\|/g, '/')} | ${fr.replace(/\|/g, '/')} | ${(b - a).toFixed(1)} s | \`ep${n}_${String(i + 1).padStart(2, '0')}_${FILE[spk[i]]}.wav\` |\n`;
    total++;
  });
  md += '\n';
}
md += `**Total : ${total} répliques.**\n`;
fs.writeFileSync(path.join(__dirname, '..', 'VOIX.md'), md, 'utf8');
console.log('VOIX.md', total, 'répliques');

// Version par personnage : une personne = un personnage = un fichier audio, répliques lues dans l'ordre.
const VOICE = {
  'Si Hamid': 'homme, 50–60 ans, posé, chaleureux, un peu taquin',
  'Simo': 'homme, 20–25 ans, rapide, enthousiaste, rit facilement',
  'Karim': 'homme, 30 ans, calme, sérieux, rassurant',
  'Yassine': 'homme, 20–25 ans, détendu, très souriant',
  'Poisson loup': 'voix comique plutôt grave',
  'Poisson dorade': 'voix comique plutôt aiguë, moqueuse',
  'N': 'voix claire, rythme moyen, ton de conseil d’ami (pas publicitaire)',
};
const by = {};
for (let n = 1; n <= 7; n++) {
  load(n).subs.forEach(([a, b, ar, fr], i) => { const k = SPK[n][i]; (by[k] = by[k] || []).push({ n, i: i + 1, ar, fr, d: b - a }); });
}
let pm = `# Voix off — script par personnage

Une personne = un personnage = **un fichier audio**. Lisez vos répliques **dans l'ordre de la liste**.

**Règles d'enregistrement (importantes pour le découpage automatique) :**
1. Dites seulement le texte en darija (pas le numéro ; le français sert juste à comprendre le sens).
2. **2 secondes de silence** entre deux répliques. Pas de longue pause au milieu d'une réplique.
3. Erreur ? Attendez 2 secondes et **refaites toute la réplique**, puis notez son numéro (ex. « Simo n°5 refaite »).
4. Pièce calme (pas de télé, ventilateur, discussion). Téléphone à 15–20 cm de la bouche, mode avion.
5. Vous pouvez dire la phrase avec vos mots de darija, **sans changer le sens**. Les phrases de sécurité restent telles quelles.
6. Envoyez le fichier avec le nom indiqué (m4a, mp3 ou wav ; évitez les vocaux WhatsApp, trop compressés).

`;
for (const k of ['Si Hamid', 'Simo', 'Karim', 'Yassine', 'Poisson loup', 'Poisson dorade', 'N']) {
  const list = by[k] || [];
  const name = k === 'N' ? 'Narrateur (voix off)' : k;
  pm += `## ${name} — ${list.length} répliques — fichier : \`${FILE[k]}.m4a\`\n\nVoix : ${VOICE[k]}.\n\n`;
  pm += '| # | Épisode | Darija (à dire) | Sens en français | Durée max |\n|---|---|---|---|---|\n';
  list.forEach((x, j) => {
    const spoken = x.ar.replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim(); // les emojis ne se lisent pas
    pm += `| ${j + 1} | ép. ${x.n} n°${x.i} | **${spoken.replace(/\|/g, '/')}** | ${x.fr.replace(/\|/g, '/')} | ${x.d.toFixed(1)} s |\n`;
  });
  pm += '\n';
}
pm += 'Les deux poissons peuvent être faits par la même personne, mais en deux fichiers séparés (`loup.m4a` et `dorade.m4a`).\n';
fs.writeFileSync(path.join(__dirname, '..', 'VOIX-PAR-PERSONNAGE.md'), pm, 'utf8');
console.log('VOIX-PAR-PERSONNAGE.md', Object.entries(by).map(([k, v]) => `${k} ${v.length}`).join(', '));
