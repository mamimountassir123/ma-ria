# Lmaria / لمارية — vidéo de lancement : script voix off et textes de publication

> Les vidéos finales sont regroupées dans [`../videos/`](../videos/).

**À publier seulement le jour où l'app est en ligne** sur Google Play et l'App Store : la vidéo se termine par
« حمّلها دابا » et « متوفرة على Google Play / App Store ». Avant cette date, utiliser la version « قريبا »
(`marketing/explainer-video/`).

| Fichier | Format | Où le publier |
| --- | --- | --- |
| `lmaria-lancement-60s-4x5.mp4` | 1080 × 1350 | Fil Facebook, fil Instagram, groupes Facebook, pub Meta (fil) |
| `lmaria-lancement-60s-9x16.mp4` | 1080 × 1920 | Reels, Stories, YouTube Shorts, TikTok, statut WhatsApp, pub Meta (Reels/Stories) |
| `lmaria-lancement-60s-16x9.mp4` | 1920 × 1080 | YouTube (vidéo classique), écran en magasin ou en salon |

Chaque vidéo existe **sans son** et **avec voix off** (`*-voix.mp4`). La voix off est une voix de synthèse
gratuite (Microsoft Edge, voix marocaine ar-MA « Jamal »), avec un léger fond de vagues ; elle suit le tableau
ci-dessous. Pour une voix humaine, enregistrer le même texte par-dessus la version sans son (CapCut, InShot).
Régénérer : `source/tts.js` puis `source/mix.js` (Node, paquet `msedge-tts@2`).

---

## 1. Script voix off (darija, 60 s)

Voix posée, rythme de conversation. Chaque ligne tombe sur l'écran indiqué.

| Temps | À l'écran | Voix off (darija) | Sens en français |
| --- | --- | --- | --- |
| 0–3 s | « واش البحر مزيان اليوم؟ » | واش البحر مزيان اليوم؟ | La mer est bonne aujourd'hui ? |
| 3–9 s | 1 · le feu de sécurité | الضو كيقولك واش تخرج للبحر. حساب ديال التطبيق، ماشي تحذير رسمي. | Le feu te dit si tu peux sortir. Calcul de l'app, pas un avertissement officiel. |
| 9–15 s | 2 · vagues, vent, eau, marée | الموج، الريح، حرارة الما والمد، ساعة بساعة. | Vagues, vent, température de l'eau et marée, heure par heure. |
| 15–20 s | 3 · heures où le poisson mange | وعارف إمتى كياكل الحوت، حسب القمر والشمس. | Et quand le poisson mange, selon la lune et le soleil. |
| 20–24 s | 4 · carte | الخريطة ديال البحر ديال المغرب كاملة. | La carte de la mer de tout le Maroc. |
| 24–29 s | 5 · conseils par type de pêche | نصايح على حساب الصيد ديالك: من الصخر، من الشط ولا بالفلوكة. | Des conseils selon ta pêche : rochers, plage ou bateau. |
| 29–33 s | 6 · 28 espèces | ثمنية وعشرين نوع ديال الحوت، بالتصاور. | 28 espèces de poissons, avec photos. |
| 33–40 s | 7 · Mesayed par ville | المصايد ديال كل مدينة، من السعيدية حتى للداخلة. | Les spots de chaque ville, de Saïdia à Dakhla. |
| 40–45 s | 8 · fiche d'un spot | كل مصيد بالوصف ديالو، الطريقة والتصاور. | Chaque spot avec sa description, la technique et des photos. |
| 45–51 s | 9 · saison et appâts | شنو كيتصاد هاد الموسم، والطعم اللي كيبغي. | Ce qui se pêche cette saison, et l'appât qu'il aime. |
| 51–55 s | 10 · ajouter un spot | وزيد المصايد ديالك وشاركهم مع الصيادة. | Et ajoute tes spots pour les partager avec les pêcheurs. |
| 55–60 s | Logo, « حمّلها دابا » | لمارية، البحر ساهل. حمّلها دابا! | Lmaria, la mer en toute simplicité. Télécharge-la maintenant ! |

**Phrase obligatoire** (écrite à l'écran sur le feu, à dire aussi si la voix off parle de sécurité) :
« هادا حساب ديال التطبيق، ماشي تحذير رسمي. تبّع ديما التحذيرات الرسمية. »

---

## 2. Facebook

### Post Page / groupes (darija)
> لمارية خرجات! 🎉🎣
> التطبيق المغربي اللي كيقولك واش البحر مزيان قبل ما تخرج:
> 🟢🟡🟠🔴 ضو ديال الأمان (حساب ديال التطبيق، ماشي تحذير رسمي)
> 🌊 الموج، الريح، الما والمد، ساعة بساعة
> 🐟 إمتى كياكل الحوت
> 📍 المصايد ديال كل مدينة، والحوت ديال الموسم والطعم ديالو
> ➕ زيد المصايد ديالك وشاركهم
>
> 📲 حمّلها دابا: قلّب على «لمارية» ف Google Play ولا App Store
> 👉 [lien Play Store] · [lien App Store]
>
> جربوها وقولو لينا رأيكم فالكومنتير 👇

Dans les groupes : accord de l'admin d'abord, vidéo téléversée directement (4:5), lien store en **premier
commentaire** si le groupe bloque les liens dans les posts, réponse à chaque commentaire dans l'heure.

### Version française
> Lmaria (لمارية) est disponible ! 🎣
> L'appli marocaine pour savoir si la mer est bonne avant de sortir : feu de sécurité (calcul de l'app, pas un
> avertissement officiel), vagues, vent, eau et marées heure par heure, heures où le poisson mange, spots de chaque
> ville, poissons de saison et appâts.
> 📲 Téléchargez-la sur Google Play ou l'App Store : [liens]

---

## 3. Publicité Meta (Facebook + Instagram)

Objectif **Promotion de l'application**, bouton **Installer**, lien Play Store (et App Store en ensemble séparé).
Placements : fil (vidéo 4:5) + Reels et Stories (vidéo 9:16) dans la même publicité.

| Variante | Texte principal | Titre |
| --- | --- | --- |
| A · sécurité | واش البحر مزيان اليوم؟ 🌊 لمارية كتقولك بالضو واش تخرج، وكتوريك الموج، الريح والمد ساعة بساعة. حمّلها دابا. | لمارية — البحر، ساهل. |
| B · spots | فين تصيد هاد الوقت؟ 🎣 المصايد ديال كل مدينة، الحوت ديال الموسم والطعم اللي كيبغي. حمّلها وزيد المصايد ديالك. | المصايد ديال كل مدينة |
| C · français | Avant de sortir pêcher : risque en mer, vagues, vent, marées et heures où le poisson mange. Téléchargez Lmaria. | Lmaria — La mer, en toute simplicité. |

Ciblage, budget et règles : voir la roadmap de commercialisation et `marketing/explainer-video/ADS_FACEBOOK.md`.

---

## 4. Instagram

**Reel (vidéo 9:16)** — légende :
> واش البحر مزيان اليوم؟ 🌊🎣
> لمارية كتقولك قبل ما تخرج: الضو ديال الأمان، الموج، الريح، المد، والمصايد ديال كل مدينة.
> 📲 حمّلها دابا — الرابط فالبيو
>
> #لمارية #Lmaria #صيد #صيد_السمك #المغرب #pêche #pecheur #surfcasting #spinning #pechemaroc #maroc #casablanca #agadir #dakhla #essaouira

- Mettre le lien store dans la bio (ou un lien unique qui détecte Android / iPhone).
- Story le même jour avec le sticker **Lien** vers le store.
- Post fil (vidéo 4:5) en plus du Reel, avec la même légende.

---

## 5. YouTube

### Vidéo classique (16:9)
- **Titre** : لمارية | واش البحر مزيان اليوم؟ التطبيق المغربي للصيادة 🎣 (Lmaria)
- **Description** :
  > لمارية (Lmaria) هو تطبيق مغربي للصيادة: ضو ديال الأمان (حساب ديال التطبيق، ماشي تحذير رسمي)، الموج، الريح،
  > حرارة الما والمد ساعة بساعة، إمتى كياكل الحوت، خريطة البحر، 28 نوع ديال الحوت، المصايد ديال كل مدينة،
  > والحوت ديال الموسم والطعم ديالو.
  >
  > 📲 Google Play : [lien]
  > 📲 App Store : [lien]
  >
  > 0:00 واش البحر مزيان اليوم؟
  > 0:03 الضو ديال الأمان
  > 0:09 الموج، الريح، الما والمد
  > 0:15 إمتى كياكل الحوت
  > 0:20 خريطة البحر
  > 0:24 نصايح على حساب نوع الصيد
  > 0:29 28 نوع ديال الحوت
  > 0:33 المصايد ديال كل مدينة
  > 0:45 الحوت ديال الموسم والطعم
  > 0:51 زيد المصايد ديالك
  >
  > Lmaria : application marocaine de pêche — météo marine, vagues, vent, marées, spots.
- **Tags** : لمارية, Lmaria, صيد, صيد السمك, المغرب, pêche Maroc, pêche, surfcasting, spinning, météo marine, marée
- **Miniature** : capture de l'écran de fin (logo + « حمّلها دابا ») ou du feu de sécurité avec « واش البحر مزيان؟ » en gros.
- Lien store en **commentaire épinglé**.

### YouTube Short (vidéo 9:16)
- **Titre** : واش البحر مزيان اليوم؟ 🌊 #لمارية #صيد #Shorts
- Lien store dans la description et en commentaire épinglé (les liens des Shorts ne sont pas cliquables partout).

---

## Avant de publier
- [ ] L'app est **en ligne** sur Google Play (et l'App Store si annoncé) ; les liens marchent sur un téléphone.
- [ ] Les écrans 7 à 10 de la vidéo montrent des spots **illustratifs** (« صور توضيحية » à l'écran). Dès que de vrais
      spots publiés existent, refaire les captures avec eux (procédure : `source/README.md`).
- [ ] Pas de « مجاني » tant que le modèle de prix n'est pas décidé ; pas de promesse de prises.
- [ ] Accord des admins de groupes ; mention « partenariat » pour les créateurs payés.
