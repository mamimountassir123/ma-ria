# Publier Lmaria sur Google Play — tout ce qu'il faut

Dossier préparé le 26/11/2026. Identifiant de l'application : **`ma.lmaria.app`** (définitif après le premier envoi).

Contenu du dossier :
- `legal/confidentialite.html` — politique de confidentialité (fr + ar).
- `legal/supprimer-compte.html` — page de suppression du compte (fr + ar), exigée par Google.
- `images/` — icône 512×512, bannière 1024×500, captures d'écran.
- Ce fichier : textes de la fiche et réponses aux formulaires.

Éditeur : **Lmaria**, Sidi Moussa, Salé. Contact : **bharlmaria@gmail.com**.

---

## 1. Pages légales — en ligne ✅

Hébergées gratuitement sur EAS Hosting (Expo), publiées le 26/11/2026 :
- Accueil : https://lmaria.expo.app
- **Politique de confidentialité** (à coller dans la Play Console) : https://lmaria.expo.app/confidentialite.html
- **Suppression du compte** (à coller dans « Sécurité des données ») : https://lmaria.expo.app/supprimer-compte.html

Pour les mettre à jour : copier `docs/play-store/legal/*.html` (et une `index.html`) dans un dossier `apps/mobile/legal-dist`, puis lancer
`npx eas-cli deploy --export-dir legal-dist --prod` depuis `apps/mobile`, et supprimer le dossier `legal-dist`.

---

## 2. Fiche du Play Store

| Champ | Français | العربية |
|---|---|---|
| **Nom** (30 caractères max) | Lmaria : mer, pêche, plongée | لمارية: البحر والصيد والغوص |
| **Description courte** (80 max) | Météo marine, risque en mer, heures des poissons et communauté de pêcheurs. | حالة البحر، الخطر في البحر، أوقات أكل الأسماك ومجتمع الصيادين. |
| **Catégorie** | Météo | |
| **E-mail de contact** | bharlmaria@gmail.com | |

### Description complète — français

Lmaria vous dit en un coup d'œil si la mer est praticable, sur toute la côte marocaine.

🟢🟡🟠🔴 **Le risque en mer, tout de suite**
Une couleur simple selon votre activité : pêche du bord, depuis les rochers, surfcasting, bateau, chasse sous-marine, plongée, nage. Touchez ⓘ pour savoir pourquoi (vagues, houle, vent, courant, orage).

🌊 **Les vraies conditions de la mer**
Hauteur des vagues, houle et période, vent et rafales, température de l'eau, marées, météo. Un tableau coloré heure par heure, comme les tableaux des surfeurs et des pêcheurs.

🐟 **Les heures où les poissons mangent**
Les périodes solunaires de chaque jour (méthode traditionnelle, indicative).

🎣 **Poissons et montages**
Fiches de 28 espèces avec photos, noms en arabe et en darija, techniques adaptées et schémas de montages (spinning, surfcasting).

📍 **Mesayed : les coins de pêche**
Plages, ports et digues de toute la côte, et les spots partagés par la communauté. Votre position exacte n'est jamais publiée sans votre choix.

👥 **Communauté**
Partagez vos prises, posez vos questions, signalez l'état de la mer.

🌐 Français, العربية, الدارجة, English.

⚠️ Lmaria calcule le risque à partir de modèles météo : ce n'est pas un avertissement officiel. Consultez aussi les bulletins de la Direction Générale de la Météorologie et les autorités portuaires.

### الوصف الكامل — العربية

يخبرك لمارية بنظرة واحدة هل البحر صالح للخروج، على طول الساحل المغربي.

🟢🟡🟠🔴 **الخطر في البحر، فوراً**
لون بسيط حسب نشاطك: الصيد من الشاطئ، من الصخور، السيرفكاستينغ، بالقارب، الصيد تحت الماء، الغوص، السباحة. المس ⓘ لتعرف السبب (الأمواج، الهولة، الريح، التيار، العاصفة).

🌊 **حالة البحر الحقيقية**
ارتفاع الأمواج، الهولة ودورتها، الريح والهبات، حرارة الماء، المد والجزر، الطقس. جدول ملون ساعة بساعة.

🐟 **أوقات أكل الأسماك**
الفترات الشمسية-القمرية لكل يوم (طريقة تقليدية وتقريبية).

🎣 **الأسماك والتركيبات**
بطاقات 28 نوعاً مع الصور، الأسماء بالعربية والدارجة، التقنيات المناسبة ورسوم التركيبات.

📍 **المصايد: أماكن الصيد**
الشواطئ والموانئ والحواجز على طول الساحل، والأماكن التي يشاركها المجتمع. موقعك الدقيق لا يُنشر أبداً دون اختيارك.

👥 **المجتمع**
شارك صيدك، اطرح أسئلتك، وأخبر عن حالة البحر.

⚠️ يحسب لمارية الخطر انطلاقاً من نماذج الطقس: ليس تحذيراً رسمياً. راجع أيضاً نشرات المديرية العامة للأرصاد الجوية والسلطات المينائية.

---

## 3. Réponses aux formulaires de la Play Console

### Accès à l'application
« Certaines fonctionnalités nécessitent un compte » → **fournir un compte de test** :
- créez un compte dans l'application avec un e-mail dédié (ex. `test.playstore@...`) et donnez l'e-mail et le mot de passe ;
- ou, si le numéro de test Supabase est activé (`docs/AUTH_PROVIDERS.md`, section 2) : numéro `+212612345678`, code `123456`.
Instructions pour Google : « Les prévisions fonctionnent sans compte. Le compte sert à la communauté, à Mesayed et aux alertes. »

### Publicités
**Non**, l'application ne contient pas de publicité.

### Classification du contenu (questionnaire IARC)
- Catégorie : « Toutes les autres applications » (utilitaire, météo).
- Violence, sexualité, langage grossier, drogues, jeux d'argent : **Non**.
- Les utilisateurs peuvent-ils interagir ou échanger du contenu ? **Oui** (communauté, messages privés).
- L'application partage-t-elle la position de l'utilisateur avec d'autres utilisateurs ? **Oui, seulement si l'utilisateur le choisit** (publication ou spot).
- Achats numériques : **Non**.

### Public cible
**18 ans et plus**. L'application n'est pas conçue pour les enfants.

### Sécurité des données
- Collecte de données : **Oui**. Partage avec des tiers : **Non** (les prestataires techniques ne comptent pas comme « partage »).
- Données chiffrées en transit : **Oui**.
- Les utilisateurs peuvent demander la suppression : **Oui** → https://lmaria.expo.app/supprimer-compte.html

| Type de données | Collecté | Facultatif | Finalité |
|---|---|---|---|
| Position approximative | Oui | Oui | Fonctionnement de l'app |
| Position précise | Oui | Oui (publication ou spot, au choix) | Fonctionnement de l'app |
| Nom (nom d'utilisateur, nom affiché) | Oui | Non (si compte) | Gestion du compte |
| Adresse e-mail | Oui | Oui (e-mail, téléphone ou Google) | Gestion du compte |
| Numéro de téléphone | Oui | Oui | Gestion du compte |
| Identifiants utilisateur | Oui | Non (si compte) | Gestion du compte |
| Photos | Oui | Oui | Fonctionnement de l'app |
| Autres messages dans l'app (messages privés) | Oui | Oui | Fonctionnement de l'app |
| Autre contenu généré par l'utilisateur (publications, commentaires, spots) | Oui | Oui | Fonctionnement de l'app |
| ID de l'appareil ou autres (jeton de notification) | Oui | Oui | Fonctionnement de l'app (notifications) |

Non collectés : données financières, santé, contacts, agenda, fichiers audio, vidéos, historique web, données de diagnostic ou d'analyse.

### Autres déclarations
- Application gouvernementale : **Non**. Fonctionnalités financières : **Non**. Santé : **Non**. Application d'actualités : **Non**.
- Politique de confidentialité : https://lmaria.expo.app/confidentialite.html

---

## 4. Avant d'ouvrir l'application au public

- [ ] Publier l'écran de consentement Google (Google Cloud → « OAuth consent screen » → **Publish app**), sinon seuls les comptes Gmail de test peuvent se connecter avec Google.
- [ ] Activer les alertes horaires (secrets `project_url` et `cron_secret` du coffre Supabase).
- [ ] Remplacer le fond de carte OpenStreetMap par un fournisseur qui autorise les applications publiques.
- [ ] Faire relire la darija par un locuteur natif.
- [ ] Compte personnel créé après novembre 2023 : **test fermé avec au moins 12 testeurs pendant 14 jours** avant de demander la production.
