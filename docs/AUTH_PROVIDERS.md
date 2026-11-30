# Connexion / création de compte : Google et téléphone

L'écran `apps/mobile/src/app/auth.tsx` propose, dans cet ordre :

1. **Continuer avec Google** (Android, iOS, Web)
2. **Code par e-mail** (par défaut) : l'utilisateur saisit son e-mail et reçoit un code, sans mot de passe.
   Lien secondaire « Se connecter avec un mot de passe » pour les comptes existants.
3. **Numéro de téléphone** : choix du pays (Maroc, Algérie, Tunisie, Libye, Égypte, Mauritanie), code SMS à 6 chiffres

L'app lit `/auth/v1/settings` au démarrage de l'écran et **n'affiche que les modes activés dans Supabase**.
Le téléphone réapparaît donc tout seul le jour où un fournisseur SMS est configuré, sans nouvelle version.

Pas de connexion Apple (choix du projet, 25/11/2026). WhatsApp : possible via Twilio (champ « Content SID »),
mais payant (Meta facture les messages d'authentification) ; non activé.

Il n'y a pas d'écran « inscription » séparé pour 1 et 2 : le compte est **créé automatiquement à la première connexion**
(trigger `handle_new_user`, migration `20261120000003_auth_providers.sql`). Le numéro de téléphone n'est jamais
utilisé comme nom d'utilisateur (nom neutre `pecheur…`).

## État du projet en ligne (vérifié le 25/11/2026 via `/auth/v1/settings`)

| Fournisseur | État |
|---|---|
| E-mail | ✅ activé, mais **pas de SMTP personnalisé** : le service d'e-mail par défaut de Supabase n'envoie qu'aux membres de l'équipe du projet → configurer Brevo (§ 3) |
| Google | ✅ activé et testé le 25/11/2026 (client OAuth « Lmaria Supabase », écran de consentement en mode Test) |
| Téléphone | ❌ désactivé (Twilio payant) : le bouton est masqué dans l'app |

## 1. Activer Google (gratuit, environ 15 min)

1. https://console.cloud.google.com → créer un projet « Lmaria ».
2. *APIs & Services → OAuth consent screen* : type **External**, nom « Lmaria », e-mail de support, domaine si vous en avez un.
   Laisser en mode **Testing** et ajouter vos adresses Gmail de test, ou **Publish** pour tout le monde (les scopes de base email/profile ne demandent pas de vérification Google).
3. *APIs & Services → Credentials → Create credentials → OAuth client ID* :
   - Type : **Web application**
   - *Authorized redirect URIs* : `https://naevgnyvydljttfvivmx.supabase.co/auth/v1/callback`
   - Copier le **Client ID** et le **Client secret**.
4. Supabase → *Authentication → Sign In / Providers → Google* : activer, coller Client ID et Client secret, enregistrer.
5. Supabase → *Authentication → URL Configuration* → *Redirect URLs*, ajouter :
   - `bhar://auth` et `bhar://**` (APK / build EAS)
   - `exp://**` (tests dans Expo Go)
   - l'URL de la version Web, si elle est en ligne
   L'app calcule le retour avec `Linking.createURL('auth')` : `bhar://auth` dans un build, `exp://…/--/auth` dans Expo Go.

Vérification : `curl -H "apikey: <clé anon>" https://naevgnyvydljttfvivmx.supabase.co/auth/v1/settings` doit afficher `"google":true`.

## 2. Activer le téléphone

Supabase ne fournit pas les SMS : il faut un fournisseur (Twilio, MessageBird, Vonage, Textlocal). **Chaque SMS réel est payant.**

Pour démarrer sans payer :
- **Numéros de test** : *Authentication → Providers → Phone → Test Phone Numbers and OTPs*. Exemple : `212612345678=123456`.
  Aucun SMS n'est envoyé et le code est fixe. Idéal pour tester l'app et pour les vérificateurs Google Play.
- **Essai Twilio** : le compte d'essai donne un petit crédit gratuit, mais n'envoie qu'aux numéros que vous avez vérifiés vous-même.
  Renseigner *Account SID*, *Auth Token* et *Message Service SID* dans *Providers → Phone → Twilio*.

Avant d'ouvrir le SMS au public : vérifier chez le fournisseur le prix et les règles d'expéditeur (sender ID) pour
chaque pays proposé (+212, +213, +216, +218, +20, +222). Certains pays exigent un enregistrement préalable.

## 3. E-mail avec code, gratuit grâce à Brevo

Le service d'e-mail intégré à Supabase n'envoie qu'aux adresses des membres de l'équipe du projet, avec une limite
très basse. Pour le public il faut un SMTP : **Brevo** (offre gratuite d'environ 300 e-mails par jour).

1. Brevo → *Senders, Domains & Dedicated IPs* → *Senders* : ajouter et vérifier l'adresse d'expédition.
2. Brevo → *SMTP & API* → onglet *SMTP* : noter le serveur (`smtp-relay.brevo.com`), le port (`587`),
   l'identifiant (login SMTP) et **générer une clé SMTP** (c'est le mot de passe).
3. Supabase → *Authentication → Emails → SMTP Settings* → *Enable Custom SMTP* : coller ces valeurs,
   *Sender email* = l'adresse vérifiée à l'étape 1, *Sender name* = `Lmaria`.
4. Supabase → *Authentication → Emails → Templates* : les modèles **Magic Link** et **Confirm signup**
   doivent contenir le code `{{ .Token }}` (sinon l'e-mail ne contient qu'un lien). Exemple :

   ```html
   <h2>Lmaria</h2>
   <p>Votre code de connexion : <strong style="font-size:24px">{{ .Token }}</strong></p>
   <p dir="rtl">رمز الدخول الخاص بك: <strong>{{ .Token }}</strong></p>
   <p>Si vous n'avez rien demandé, ignorez cet e-mail.</p>
   ```

Ne jamais mettre la clé SMTP dans le dépôt ni dans l'app : elle reste uniquement dans Supabase.

## Messages d'erreur

Si un fournisseur n'est pas activé, l'écran affiche un message clair (« Ce mode de connexion n'est pas encore activé »,
« L'envoi de SMS n'est pas encore disponible ») au lieu de l'erreur brute de Supabase.

## Local

Variables `SUPABASE_AUTH_EXTERNAL_GOOGLE_*`, `SUPABASE_AUTH_SMS_TWILIO_*`, puis `enabled = true` dans `supabase/config.toml`.

## Mode démo

Sans Supabase configuré, Google connecte directement le compte démo et n'importe quel code à 6 chiffres est
accepté pour le téléphone (aucun SMS envoyé). Le bandeau DÉMO l'indique.
