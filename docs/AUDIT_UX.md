# BHAR — Audit UI/UX

_19/11/2026_

## Résumé exécutif

BHAR a une base solide (feu de sécurité clair, RTL arabe correct, honnêteté sur les données), mais 25 défauts constatés, dont 3 critiques, l'empêchent d'être prête pour des utilisateurs réels. Note UX globale estimée : **6/10**.

Les 5 problèmes à traiter en premier :

1. **Messages de sécurité contradictoires.** L'accueil affiche « Danger ! Sortie déconseillée » (vagues 3,2 m) ; pour des vagues de 2,7–3,2 m, l'assistant répond « mer agitée : prudence » ; l'écran Pêche affiche « Activité modérée 51/100 » à côté de « Risque très élevé ».
2. **La carte est presque inutilisable.** Les filtres s'affichent en bulles de 100 px de haut qui prennent un tiers de l'écran, et les étiquettes « Très élevé » se superposent sur la côte.
3. **Impasses de contenu.** Calendrier, Réglementation et fiches espèces sont vides ou répètent « Information non encore vérifiée » six fois, alors qu'ils sont mis en avant sur l'accueil.
4. **Formulaires inadaptés au public cible.** La date se saisit en texte « AAAA-MM-JJTHH:MM », les choix « ? » et « — » sont incompréhensibles, et le lieu se limite à 10 villes.
5. **Finitions incohérentes.** États vides erronés (« Aucune notification » dans Messages), titres en double, identifiants bruts (« atlantique_nord »), unités non traduites en arabe.

## Méthode

Les 22 écrans de l'application ont été ouverts dans le build Web (`expo export -p web`, mode démo) avec Edge headless en émulation téléphone 412 × 915 px, puis relus dans le code source (`apps/mobile/src`). Captures dans [audit-ux/](audit-ux/).

- Écrans testés : Accueil, Carte, Pêche, Communauté, Profil, Plongée, Heure par heure, Espèces, Calendrier, Réglementation, Lune & soleil, Assistant, Alertes, Notifications, Carnet, Connexion, Réglages, Nouveau post, Nouvelle observation, Nouveau groupe, Messages, Administration.
- Grille d'analyse : heuristiques de Nielsen, lisibilité pour un public peu lettré (objectif de l'itération 3), accessibilité (WCAG 2.2 AA), RTL arabe/darija, cohérence visuelle.
- Hors périmètre : Android et iOS réels (aucun émulateur sur ce poste), backend Supabase réel (mode démo uniquement).

## Défauts constatés

25 défauts : 3 critiques, 13 majeurs, 9 mineurs. Critique = risque de mauvaise décision en mer ou écran inutilisable ; majeure = gêne réelle ou abandon probable ; mineure = finition.

| # | Écran | Défaut constaté | Gravité | Correction proposée |
| --- | --- | --- | --- | --- |
| 1 | Accueil, Assistant, Pêche | Trois messages différents pour la même mer : « Danger ! Sortie déconseillée » (accueil), « mer agitée : prudence » (assistant, vagues 2,7–3,2 m), « Activité modérée 51/100 » à côté de « Risque très élevé » (Pêche). L'assistant juge la mer sur la hauteur de vagues, pas sur le moteur de sécurité (`packages/core/src/assistant.ts:91`). | Critique | L'assistant reprend le verdict de `safety.ts`. Masquer le score d'activité quand la sortie est déconseillée. |
| 2 | Carte | Les filtres (Vagues, Vent… / Aujourd'hui, +3 h…) s'affichent en bulles de 100 px de haut ; la carte n'occupe que 330 px sur 915. | Critique | Bloquer la hauteur des rangées de puces (`flexGrow: 0` sur `ChipRow`) ; carte en plein écran avec filtres dans une feuille repliable. |
| 3 | Calendrier, Réglementation | Écrans vides (« Aucune entrée vérifiée », « À vérifier — valeur non affichée ») mais proposés en tuiles sur l'accueil et dans le menu Pêche : l'utilisateur tombe dans une impasse. | Critique | Masquer ces entrées tant qu'aucune donnée vérifiée n'existe, ou les marquer « Bientôt ». |
| 4 | Carte | Les étiquettes « Très élevé » et les hauteurs de vagues se superposent le long de la côte ; le titre « Carte » est collé au bord gauche. | Majeure | Regrouper les marqueurs (clustering), n'afficher qu'une pastille couleur par point, détail au toucher. |
| 5 | Fiche espèce | Six lignes identiques « Information non encore vérifiée… » ; aucune photo. | Majeure | Une seule ligne « Réglementation non encore vérifiée » ; ajouter une photo sous licence. |
| 6 | Publier une prise | Date saisie en texte « AAAA-MM-JJTHH:MM » ; puces « ? » (espèce) et « — » (technique) sans sens. | Majeure | Sélecteur date/heure natif, « Maintenant » par défaut ; libellés « Je ne sais pas » et « Non précisé ». |
| 7 | Publier une prise | 12 champs sur un seul écran ; le bouton photo, essentiel pour une prise, est petit et tout en bas. | Majeure | Commencer par la photo, puis espèce et taille ; reste des champs repliés sous « Plus de détails ». |
| 8 | Accueil, Publier | Le lieu se choisit parmi 10 villes en puces défilantes, sans recherche ni géolocalisation ; la ville choisie peut être hors écran. | Majeure | Bouton « Ma position » + recherche ; ville active toujours visible en tête. |
| 9 | Accueil | Les 7 jours sont rouges « Très élevé » pour la pêche depuis les rochers, y compris à 1,3–1,5 m de vagues : risque de lassitude, l'utilisateur ignore l'alerte. | Majeure | Vérifier les seuils avec un expert ; afficher le verdict des autres activités pour comparer. |
| 10 | Messages, Alertes, Observations | États vides erronés : « Aucune notification » dans Messages et Alertes, « Aucune publication » dans Observations ; pas de bouton « Nouveau message ». | Majeure | Un texte d'état vide par écran, avec l'action à faire (« Créer une alerte », « Écrire à un membre »). |
| 11 | Publication | Heure avec secondes (« 19/11/2026 12:00:22 »), région en identifiant brut « atlantique_nord », icônes « ↗ » et « ⚑ » sans libellé. | Majeure | Date relative (« il y a 2 h »), nom de région traduit, libellés « Partager » et « Signaler ». |
| 12 | Plongée | Pas de feu vert/orange/rouge comme sur l'accueil ; « ≈ 5 mm » sous la température de l'eau sans explication. | Majeure | Réutiliser le composant feu de sécurité ; écrire « Combinaison conseillée : 5 mm ». |
| 13 | Heure par heure | Tableau de 6 colonnes qui déborde à droite ; aucune couleur de risque par heure. | Majeure | Liste verticale par heure avec pastille de risque ; colonnes secondaires au toucher. |
| 14 | Connexion | « Mot de passe oublié » présenté comme 3e onglet ; erreur brute « 8+ » à l'inscription ; connexion par e-mail uniquement. | Majeure | Lien sous le champ mot de passe ; message clair ; ajouter la connexion par téléphone (SMS). |
| 15 | Réglages | « Supprimer mon compte » (rouge, pleine largeur) collé sous « Exporter mes données » : risque de toucher accidentel. | Majeure | Zone « Danger » séparée, avec confirmation par saisie. |
| 16 | Tous | Icônes en emojis (rendu différent Android/iOS/Web, lus par les lecteurs d'écran) ; sources et limites en gris 11–12 px, peu lisibles. | Majeure | Jeu d'icônes vectorielles ; texte secondaire à 13 px minimum, contraste 4,5:1. |
| 17 | Liste espèces | Nom arabe coupé à droite de la carte ; noms darija en arabizi (« Der3i ») mêlés à l'arabe. | Mineure | Nom arabe sous le nom français ; darija en écriture arabe en priorité. |
| 18 | Accueil | Titre « Prévisions sur 6 jours » au-dessus de 7 lignes. | Mineure | Corriger en « 7 jours » (fr et ar). |
| 19 | Accueil | Sélecteur de 4 langues en haut de l'accueil, alors qu'il est déjà dans Profil ; page de 6 blocs. | Mineure | Langue choisie au premier lancement puis dans Profil uniquement. |
| 20 | Pages secondaires | Titre en double (en-tête + grand titre : Mes alertes, Carnet, Plongée, Administration) ; le bandeau démo change de place selon l'écran. | Mineure | Un seul titre ; bandeau démo toujours en haut. |
| 21 | Profil | « Notifications & alertes » et « Notifications » côte à côte ; « Profil & Confidentialité » ouvre un écran titré « Confidentialité ». | Mineure | Renommer en « Mes alertes » et « Boîte de réception » ; titres identiques au menu. |
| 22 | Carnet | Carnet vide : 4 graphiques vides affichés, tuiles de statistiques désalignées. | Mineure | Masquer les statistiques sous 3 prises ; afficher un état vide illustré. |
| 23 | Arabe, darija | Unités non traduites (« km/h », « m ») au milieu du texte arabe. | Mineure | Unités localisées (كم/س، م). |
| 24 | Barre d'onglets | « Communauté » tronqué en « Communa… » à 412 px. | Mineure | Libellé court (« Social ») ou taille 12 px pour ce libellé. |
| 25 | Assistant | Une seule réponse, champ en haut, pas d'historique ; suggestions coupées à droite. | Mineure | Fil de conversation, champ en bas, suggestions en liste verticale. |

## Fonctionnalités à ajouter

Les ajouts prioritaires visent le pêcheur marocain sur le terrain : téléphone d'entrée de gamme, réseau faible, lecture difficile.

| Fonctionnalité | Pourquoi | Priorité |
| --- | --- | --- |
| Mode hors ligne (dernière prévision en cache, horodatée) | Le réseau est faible sur les rochers et en mer ; aujourd'hui l'écran reste vide sans connexion. | Haute |
| Géolocalisation « Ma position » + spot le plus proche | 10 villes fixes ne couvrent pas la côte ; l'utilisateur ne sait pas toujours quelle ville choisir. | Haute |
| Connexion par numéro de téléphone (SMS) | Beaucoup d'utilisateurs ciblés n'utilisent pas l'e-mail. | Haute |
| Lecture vocale du verdict (fr, ar, darija) | Public peu lettré : un bouton haut-parleur sur le feu de sécurité. | Haute |
| Bouton d'urgence (numéros officiels de secours en mer, à vérifier avec leur source, + partage de position) | Une app de sécurité en mer doit donner le geste d'urgence en un toucher. | Haute |
| Écran d'accueil au premier lancement (langue, activité, lieu) | Évite le sélecteur de langue permanent et personnalise le verdict dès le départ. | Moyenne |
| Widget écran d'accueil du téléphone (feu du jour) | Réponse à « puis-je sortir ? » sans ouvrir l'app. | Moyenne |
| Photos d'espèces sous licence + reconnaissance par photo (plus tard) | La liste d'espèces sans image n'aide pas à identifier un poisson. | Moyenne |
| Recherche globale (espèce, lieu, membre) | Les contenus sont dispersés entre 22 écrans. | Moyenne |
| Mode sombre et taille de texte réglable | Lecture en plein soleil et de nuit ; malvoyance. | Basse |
| Partage d'une prévision par WhatsApp | Canal principal de partage au Maroc ; fait connaître l'app. | Basse |

## À supprimer ou simplifier

Retirer 6 éléments allège l'app sans perdre de valeur pour l'utilisateur.

- **Supprimer le sélecteur de langue de l'accueil.** Il est déjà dans Profil et Réglages (3 emplacements aujourd'hui).
- **Masquer Calendrier et Réglementation** des tuiles d'accueil et du menu Pêche tant qu'aucune donnée n'est vérifiée.
- **Supprimer le score « Activité xx/100 »** quand la sortie est déconseillée : il contredit le feu rouge.
- **Fusionner « Notifications » et « Notifications & alertes »** en un seul point d'entrée avec deux onglets.
- **Remplacer les 6 lignes « non vérifiée »** des fiches espèces par une seule mention.
- **Retirer les grands titres en double** sur les pages qui ont déjà un en-tête.

Trois éléments sont à simplifier plutôt qu'à supprimer :

- **Accueil :** 6 blocs aujourd'hui. Garder feu de sécurité, 4 tuiles météo, prochaine fenêtre et 7 jours ; déplacer « Que voulez-vous faire ? » (8 tuiles qui doublent les onglets) dans l'onglet Pêche.
- **Filtres Communauté :** 4 rangées de puces (onglet, région, type, technique). Garder une rangée et un bouton « Filtres ».
- **Formulaire de prise :** 12 champs. Garder photo, espèce, taille ; le reste en option repliée.

## Améliorations recommandées

Le feu de sécurité de l'accueil est la meilleure idée de l'app : il faut l'étendre à tous les écrans de décision et unifier le reste autour de lui.

**Cohérence du message de sécurité**

- Une seule source de vérité : accueil, Pêche, Plongée, Heure par heure, Carte et Assistant affichent le même verdict issu de `safety.ts`, avec les mêmes couleurs et les mêmes mots.
- Le feu tricolore devient un composant obligatoire en tête de Pêche et Plongée.

**Accessibilité (WCAG 2.2 AA)**

- Remplacer les emojis par des icônes vectorielles avec libellé d'accessibilité.
- Texte secondaire à 13 px minimum ; contraste 4,5:1 sur le gris des sources et des limites.
- Ne jamais coder le risque par la couleur seule : garder le mot (« Très élevé ») à côté de chaque pastille, y compris sur la carte.
- Respecter la taille de police système (agrandissement Android/iOS).

**Arabe et darija**

- Le sens RTL est correct sur l'accueil (onglets, tuiles, liste des jours inversés). Reste à traduire les unités et à relire la darija avec des locuteurs natifs, comme prévu.
- Afficher la darija en écriture arabe d'abord ; l'arabizi (« Der3i ») en second.

**Design system**

- Puces : hauteur fixe partout (le bug de la carte vient d'une rangée de puces qui s'étire).
- Un modèle d'écran unique : en-tête, bandeau démo, contenu ; pas de grand titre en double.
- Composants d'état vide, de chargement et d'erreur communs, avec un texte propre à chaque écran et une action.
- Formats : dates relatives dans la communauté, jamais de secondes ni d'identifiant technique à l'écran.

**À tester ensuite**

- Android d'entrée de gamme et iPhone réels (non testés ici).
- 5 tests utilisateurs avec des pêcheurs de Salé ou Mohammedia, en darija, sur la question « Puis-je sortir aujourd'hui ? ».

## Feuille de route

Trois phases d'environ 3 mois au total : d'abord les 3 défauts critiques et les finitions, puis l'utilisabilité, enfin la fidélisation. Chaque passage de phase est conditionné par un test réel. Durées estimées pour un développeur à plein temps.

| Phase | Durée | Contenu | Validation pour passer à la suite |
| --- | --- | --- | --- |
| 1. Corriger le critique | Semaines 1 à 2 | Verdict unique (`safety.ts`) · Carte : filtres réparés · Masquer les écrans vides · États vides corrigés · Titres, unités, libellés · Suppressions listées | Test sur Android et iOS réels |
| 2. Rendre utilisable | Semaines 3 à 6 | Formulaire de prise allégé · Sélecteur de date · Ma position + recherche · Feu sur Plongée et Heures · Connexion par SMS · Mode hors ligne | 5 tests avec des pêcheurs |
| 3. Fidéliser | Mois 2 à 3 | Lecture vocale du verdict · Bouton d'urgence · Icônes vectorielles · Photos d'espèces · Widget du téléphone · Partage WhatsApp | — |

## Captures

| Accueil | Accueil (arabe) | Carte | Pêche |
| --- | --- | --- | --- |
| ![](audit-ux/accueil.png) | ![](audit-ux/accueil-arabe.png) | ![](audit-ux/carte.png) | ![](audit-ux/peche.png) |

| Assistant | Publier une prise | Fiche espèce | Messages |
| --- | --- | --- | --- |
| ![](audit-ux/assistant.png) | ![](audit-ux/publier-prise.png) | ![](audit-ux/fiche-espece.png) | ![](audit-ux/messages.png) |

| Carnet | Calendrier |
| --- | --- |
| ![](audit-ux/carnet.png) | ![](audit-ux/calendrier.png) |
