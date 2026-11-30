# BHAR — Cahier des charges et plan de commercialisation

_19/11/2026_

## Résumé

BHAR est une application Android, iOS et Web qui dit d'abord au pêcheur marocain s'il peut sortir en mer, puis où et quand pêcher. Le socle technique est construit et testé (Supabase, moteur de sécurité, 4 langues). En revanche, l'audit UX du 19/11/2026 relève 25 défauts, dont 3 critiques, qui bloquent une mise sur le marché ([AUDIT_UX.md](AUDIT_UX.md)).

Un lancement public est réaliste environ **5 mois** après le démarrage, avec une petite équipe. Il dépend de 4 conditions :

1. Corriger les 3 défauts critiques de l'audit et rendre l'app utilisable par un public peu lettré.
2. Régler le juridique : société, CNDP, CGU, licences des données.
3. Saisir les premières règles de pêche vérifiées, avec leur source officielle.
4. Ouvrir les comptes externes (Supabase production, EAS, stores, Open-Meteo commercial).

Modèle économique recommandé : **freemium**. La sécurité reste gratuite pour tous ; le confort, les clubs et les partenaires paient.

> Les prix et les coûts de ce document sont des **hypothèses ou des ordres de grandeur à vérifier**. Les points juridiques marqués « à vérifier » doivent être confirmés par un juriste ou par l'organisme concerné.

## 1. Contexte et objectifs

**Problème.** Le pêcheur marocain croise aujourd'hui plusieurs sources : applis étrangères, groupes WhatsApp, bouche-à-oreille, bulletins DGM. Elles sont rarement en arabe ou en darija, peu lisibles pour un public peu lettré, et ne distinguent pas prévision, observation et règle officielle.

**Promesse.** Un feu vert, orange ou rouge clair avant chaque sortie, en français, arabe, darija et anglais. Les données ne sont jamais inventées : une donnée absente s'affiche « indisponible ».

**Objectifs à 12 mois** (cibles chiffrées à fixer par la direction) :

- Publier l'app sur Google Play, l'App Store et le Web, avec un backend Supabase de production.
- Constituer une base d'utilisateurs actifs dans 2 ou 3 villes pilotes, puis sur la côte atlantique et méditerranéenne.
- Afficher des règles de pêche (tailles légales, fermetures) validées par une source officielle datée.
- Couvrir au minimum les coûts d'exploitation grâce au Premium et aux offres clubs et partenaires.

**Principes non négociables** (déjà inscrits dans le code et dans [CLAUDE.md](../CLAUDE.md)) :

- La sécurité prime toujours sur la pêche : un risque élevé donne « déconseillé », quel que soit l'indice de pêche.
- Les coordonnées exactes d'un coin de pêche ne sont jamais publiques automatiquement.
- Une observation communautaire n'est pas une prévision officielle. Une prévision calculée n'est pas un avertissement officiel de la DGM.
- Règles et calendriers ne sont affichés que s'ils sont vérifiés, avec source et date.

## 2. Cibles

La cible prioritaire est le pêcheur du bord et le pêcheur artisanal côtier : ils sont nombreux, utilisent Android et sont directement exposés au risque météo.

| Persona | Besoin principal | Ce que BHAR lui apporte | Contraintes |
| --- | --- | --- | --- |
| Pêcheur du bord (roche, plage, digue) | Savoir si la mer est praticable et quand pêcher | Feu de sécurité, marées, houle, indice par technique | Android d'entrée de gamme, data mobile limitée, réseau faible sur les rochers |
| Pêcheur artisanal (barque) | Sortir et rentrer en sécurité | Alertes de dégradation, vent et rafales, renvoi aux avis DGM | Lecture difficile : icônes, couleurs, darija, lecture vocale |
| Plaisancier, pêche en bateau | Planifier une sortie sur 3 à 7 jours | Prévisions horaires, fenêtres sûres, carnet de prises | Usage le week-end, meilleur pouvoir d'achat |
| Chasseur sous-marin, plongeur | Visibilité, courant, houle | Écran plongée, observations de visibilité | Aucune source fiable de visibilité : observations uniquement |
| Club, association, coopérative | Animer ses membres | Groupes, publications, messagerie, modération | Besoin d'un espace géré et de statistiques |
| Touriste, pêcheur étranger | Comprendre les règles locales | Interface FR/EN, règles vérifiées | Usage ponctuel |

Partenaires institutionnels à approcher : Département de la Pêche Maritime (DPM), INRH, DGM, Chambres maritimes, fédérations de pêche sportive et de plongée.

## 3. Périmètre fonctionnel

**MVP** = indispensable au lancement · **V1** = dans les 3 mois qui suivent · **V2** = selon la traction.

| Module | Contenu | Priorité | État au 19/11/2026 |
| --- | --- | --- | --- |
| Accueil sécurité | Feu vert/orange/rouge/gris, risque sur 24 h, 4 tuiles imagées, 7 jours | MVP | Fait et testé ; à simplifier (audit #9, #18, #19) |
| Verdict de sécurité unique | Accueil, Pêche, Plongée, Heures, Carte et Assistant affichent le même verdict issu de `safety.ts` | MVP | **À corriger** : messages contradictoires (audit #1, critique) |
| Météo marine et marées | Vagues, houle, vent, rafales, température de l'eau, marées calculées, horaire 7 jours | MVP | Fait et testé ; écran horaire à refaire (audit #13) |
| Pêche | Indice par technique, facteurs expliqués, fenêtres sûres, solunaire | MVP | Fait ; masquer le score quand la sortie est déconseillée |
| Carte et spots privés | Carte, spots privés, position publique approximative | MVP | **À corriger** : filtres qui écrasent la carte, étiquettes superposées (audit #2 critique, #4) |
| Localisation | « Ma position », recherche, spot le plus proche | MVP | **À développer** (10 villes fixes aujourd'hui, audit #8) |
| Espèces et réglementation | Fiches, noms darija sourcés, tailles légales et fermetures vérifiées | MVP | Moteur fait ; **données vérifiées à saisir**, photos sous licence ; masquer les écrans vides (audit #3 critique, #5) |
| Carnet de prises | Prises, conditions reconstituées, export | MVP | Fait ; formulaire à alléger (audit #6, #7, #22) |
| Alertes et notifications push | Règles personnelles, alertes de sécurité non plafonnées | MVP | Moteur testé ; push à activer (EAS) |
| Compte et confidentialité | Inscription, export et suppression du compte, consentements | MVP | Fait et testé ; connexion par SMS à ajouter (audit #14) |
| Langues | FR, AR, darija, EN, RTL | MVP | Accueil complet ; autres écrans à finir ; unités à traduire ; darija à relire |
| Bouton d'urgence | Numéros officiels de secours en mer (avec source vérifiée) + partage de position | MVP | **À développer** |
| Mode hors ligne | Dernière prévision en cache, horodatée ; carnet sans réseau | MVP | **À développer** |
| Plongée | Conditions, feu de sécurité, observations de visibilité | V1 | Fait ; feu de sécurité à ajouter (audit #12) |
| Communauté | Fil, publications, groupes, messagerie, signalements | V1 | Fait, testé en démo ; finitions (audit #10, #11) |
| Assistant | Questions-réponses à règles, réponses étiquetées | V1 | Fait ; doit reprendre le verdict de `safety.ts` (audit #1, #25) |
| Lecture vocale du verdict | Bouton haut-parleur, FR/AR/darija | V1 | **À développer** |
| Abonnement Premium | Achats intégrés, essai gratuit, gestion des droits | V1 | **À développer** |
| Premier lancement | Choix langue, activité, lieu | V1 | **À développer** |
| Widget du téléphone, partage WhatsApp | Feu du jour sans ouvrir l'app ; partage d'une prévision | V1 | **À développer** |
| Administration et modération | Saisie des règles vérifiées, modération auditée | MVP (interne) | Fait |
| Courants Copernicus | Courants côtiers à meilleure résolution | V2 | Compte gratuit requis |
| Offre clubs et partenaires | Espace club, statistiques, fiches partenaires | V2 | **À développer** |

## 4. Exigences non fonctionnelles

Le marché des pêcheurs impose trois exigences fortes : fonctionner sur un téléphone modeste avec peu de réseau, être compris sans bien savoir lire, et ne jamais induire en erreur sur la sécurité.

| Domaine | Exigence | Critère d'acceptation |
| --- | --- | --- |
| Sécurité maritime | `safety.ts` plafonne toujours la recommandation, sur tous les écrans | Aucun écran n'affiche un message plus rassurant que le verdict ; test automatisé |
| Sécurité maritime | Mention « prévision calculée, pas un avis officiel » + lien DGM | Présente sur accueil, pêche, plongée et alertes |
| Véracité | Donnée absente = « indisponible » ; règles affichées seulement si vérifiées | Contraintes SQL + tests (en place) |
| Confidentialité | Coordonnées exactes privées ; RLS sur toutes les tables | 28 groupes d'assertions SQL au vert (en place) |
| Accessibilité | WCAG 2.2 AA : icônes vectorielles avec libellé, texte ≥ 13 px, contraste 4,5:1, zones tactiles ≥ 44 px, risque jamais codé par la couleur seule | Revue d'accessibilité + test avec 5 pêcheurs peu lettrés |
| Langues | FR, AR, darija, EN ; RTL ; unités traduites ; parité des clés testée | 100 % des écrans utilisateur traduits ; darija relue par des locuteurs natifs |
| Performance | Accueil rapide sur Android d'entrée de gamme | Objectif : accueil affiché en moins de 3 s en 4G (à mesurer) |
| Hors ligne | Dernière prévision et carnet consultables sans réseau, date de mise à jour visible | Test en mode avion |
| Disponibilité | Backend managé, sauvegardes quotidiennes | Supabase Pro en production |
| Modération | Signalements, masquage auto à 3 signalements, limites de débit, blocage | Testé en SQL (en place) |
| Plateformes | Android 8+, iOS récent, Web | Tests sur 5 à 10 Android réels et 2 iPhone avant publication |

## 5. Architecture et état actuel

Une seule base de code (Expo Router) sert Android, iOS et Web ; un seul backend Supabase. Détail dans [ARCHITECTURE.md](ARCHITECTURE.md).

```
 Android ─┐                                    ┌─ Open-Meteo Marine + Forecast
 iOS ─────┼─ apps/mobile (Expo Router) ───────┤
 Web ─────┘        │  @bhar/core               └─ (prévu) Copernicus Marine
                   ▼
            Supabase : Auth · Postgres + PostGIS + RLS · Storage
                       Realtime · Edge Functions (4) · pg_cron → Expo Push
```

**Fait et testé** : 63 tests du cœur métier, 11 tests de l'application, 28 groupes d'assertions SQL (confidentialité, modération, suppression de compte), build Web, accueil accessible en 4 langues.

**Reste à faire avant lancement**

- [ ] Phase 1 de l'audit UX : verdict unique, carte réparée, écrans vides masqués, états vides, titres, unités, libellés
- [ ] Phase 2 de l'audit UX : formulaire de prise allégé, sélecteur de date, « Ma position » + recherche, feu sur Plongée et Heures, connexion SMS, hors ligne
- [ ] Bouton d'urgence (numéros officiels à vérifier avec leur source)
- [ ] Traduction EN et darija de tous les écrans ; relecture darija
- [ ] Projets Supabase staging et production ; déploiement des migrations, du seed et des edge functions
- [ ] `eas init` et activation des notifications push
- [ ] Tests sur téléphones Android et iOS réels
- [ ] Saisie des tailles légales, espèces protégées et fermetures vérifiées
- [ ] Confirmation des 26 noms darija collectés ; photos d'espèces sous licence
- [ ] Abonnement Premium (achats intégrés)
- [ ] Offre commerciale Open-Meteo et fournisseur de fonds de carte

## 6. Conformité et juridique

Cinq sujets doivent être réglés avant toute mise en vente : la structure juridique, la CNDP, les licences des données, les documents légaux et les exigences des stores.

| Sujet | Action requise | Responsable | Bloquant pour |
| --- | --- | --- | --- |
| Société | Créer une structure (SARL ou SARL AU), compte bancaire professionnel | Fondateurs | Stores payants, contrats |
| Marque | Dépôt de la marque BHAR et du logo à l'OMPIC, après recherche d'antériorité | Fondateurs | Lancement public |
| Données personnelles | Déclaration ou demande d'autorisation à la CNDP (loi 09-08) : comptes, localisation, messagerie, photos | Juriste | Lancement public |
| Hébergement hors du Maroc | Transfert des données vers l'hébergeur Supabase : autorisation de transfert CNDP à vérifier ; choisir la région UE la plus proche | Juriste + tech | Lancement public |
| Documents légaux | CGU, politique de confidentialité (FR/AR), mentions légales, règles de la communauté, CGV de l'abonnement | Juriste | Publication sur les stores |
| Responsabilité | Clause : BHAR est une aide à la décision, pas un avis officiel ; renvoi aux bulletins DGM ; assurance RC professionnelle | Juriste | Publication |
| Open-Meteo | L'offre gratuite est réservée à l'usage non commercial : souscrire l'offre commerciale avant toute monétisation | Tech | Monétisation |
| Fonds de carte | OpenStreetMap au début ; fournisseur avec quota (MapTiler, Stadia) quand le trafic monte | Tech | Croissance |
| Contenus espèces | Photos sous licence (Wikimedia Commons, avec attribution) ; FishBase est sous licence non commerciale (CC BY-NC) : pas de reprise sans accord | Éditeur | Fiches espèces |
| Réglementation pêche | Saisie depuis le Bulletin officiel ou le DPM, avec date ; idéalement convention avec le DPM ou l'INRH | Éditeur + partenariats | Module réglementation |
| Numéros d'urgence | Chaque numéro affiché doit avoir une source officielle et une date de vérification | Éditeur | Bouton d'urgence |
| Stores | Suppression de compte dans l'app (fait), formulaire « sécurité des données » Google, étiquettes de confidentialité Apple, URL publique de la politique | Tech | Publication |
| Paiements | Achats intégrés Google Play et App Store ; vérifier l'éligibilité d'un compte marchand marocain et la TVA | Comptable | Monétisation |

## 7. Déploiement technique

Le déploiement suit [DEPLOYMENT.md](DEPLOYMENT.md). Il manque surtout les comptes externes, un environnement de pré-production et les tests sur vrais téléphones.

**Comptes à ouvrir** (coûts approximatifs, à vérifier sur les sites des fournisseurs)

| Compte | Usage | Coût indicatif |
| --- | --- | --- |
| Supabase (staging + production) | Base, Auth, Storage, Edge Functions, cron | Gratuit en staging ; offre Pro ≈ 25 $/mois en production |
| Expo / EAS | Builds Android et iOS, push, mises à jour OTA | Gratuit au début |
| Google Play Console | Publication Android (compte d'organisation conseillé) | ≈ 25 $ une fois |
| Apple Developer Program | Publication iOS (Mac non obligatoire avec EAS) | ≈ 99 $/an |
| Open-Meteo commercial | Prévisions en usage commercial | Abonnement mensuel selon le volume |
| SMS (fournisseur compatible Supabase Auth) | Connexion par téléphone | Payé au SMS envoyé |
| Hébergement Web (Netlify, Vercel ou Cloudflare Pages) | Version Web et site vitrine | Gratuit au début |
| Domaine (.ma et/ou .com) | Site, e-mails, liens profonds | Quelques centaines de MAD/an |
| Suivi d'erreurs (ex. Sentry) | Plantages, erreurs | Offre gratuite au début |

**Étapes**

1. Dépôt Git privé et CI : tests, typecheck, `deno check`, vérification de la copie du core.
2. Projet Supabase de staging : `db push`, seed, 4 edge functions, secrets, cron.
3. `eas init`, profils de build (development, preview, production), variables d'environnement.
4. Tests sur 5 à 10 Android réels (dont entrée de gamme) et 2 iPhone : accueil, push, RTL, hors ligne.
5. Saisie des règles vérifiées prioritaires (espèces les plus pêchées) avec l'outil admin.
6. Bêta fermée : test fermé Google Play et TestFlight, 50 à 200 pêcheurs.
7. Projet Supabase de production : sauvegardes, suivi, domaine.
8. Fiches stores en FR et AR : captures, courte vidéo, description, lien vers la politique de confidentialité.
9. Publication progressive (pourcentage de déploiement sur Play), puis Web.
10. Exploitation : suivi des erreurs et des quotas Open-Meteo, mises à jour OTA avec EAS Update.

Google Play impose à certains nouveaux comptes personnels un test fermé avec un nombre minimal de testeurs pendant plusieurs jours avant la production. Un compte d'organisation est donc préférable (règle à vérifier au moment de l'ouverture).

## 8. Plan de commercialisation

**Positionnement.** « L'appli marocaine de la mer, en darija, qui dit d'abord si on peut sortir. » Face aux applis étrangères : langue locale, public peu lettré, espèces et règles marocaines vérifiées, communauté locale, confidentialité des coins de pêche.

**Offres** (prix à tester pendant la bêta)

| Offre | Contenu | Prix proposé |
| --- | --- | --- |
| Gratuit | Feu de sécurité, météo et marées 3 jours, alertes de sécurité, bouton d'urgence, espèces, communauté | 0 MAD |
| Premium | Prévisions horaires 7 jours, indice détaillé par technique, alertes personnalisées illimitées, carnet avancé, hors ligne étendu, sans publicité | ≈ 15–25 MAD/mois ou ≈ 120–200 MAD/an, essai 14 jours |
| Club / coopérative | Espace de groupe géré, annonces aux membres, statistiques, badge vérifié | Forfait annuel par club |
| Partenaires (magasins, guides, centres de plongée) | Fiche partenaire, offres géolocalisées, mise en avant | Abonnement mensuel ou commission |
| Institutions | Diffusion d'avis officiels, campagnes (tailles légales, repos biologique) | Convention ou sponsoring |

La sécurité et le bouton d'urgence restent gratuits : les rendre payants nuirait à la confiance et poserait un problème éthique.

**Canaux d'acquisition**

| Canal | Action | Pourquoi |
| --- | --- | --- |
| Groupes Facebook et WhatsApp de pêcheurs | Image du feu de sécurité du jour, lien vers l'app | C'est là que les pêcheurs s'informent déjà |
| TikTok, Instagram, YouTube en darija | Vidéos courtes avec des créateurs pêche et chasse sous-marine | Portée rapide, ton local |
| Magasins d'articles de pêche | Affiche avec QR code, code promo Premium, commission | Point de passage physique |
| Ports et points de débarquement | Ateliers de démonstration avec associations et Chambres maritimes | Touche le public artisanal peu présent sur les réseaux |
| Compétitions de pêche sportive, clubs de plongée | Sponsoring, classement dans l'app | Communautés actives et prescriptrices |
| Parrainage | 1 mois de Premium offert par ami inscrit | Bouche-à-oreille mesurable |
| Référencement sur les stores (ASO) | Mots-clés FR/AR/darija, captures en arabe | Acquisition gratuite |

**Partenariats à viser** : DPM et INRH (données réglementaires, légitimité), fédérations de pêche sportive et de plongée, assureurs (option assurance de sortie en mer), opérateurs télécom (data offerte ou paiement sur facture), marques de matériel.

**Lancement par zone.** Commencer par 2 ou 3 villes côtières où l'équipe peut aller sur le terrain (l'audit propose Salé et Mohammedia pour les tests), puis étendre le long des côtes.

## 9. Planning

Mois 1 = date de démarrage, à fixer. On ne passe à la phase suivante que lorsque le critère de validation est atteint, pas à date fixe. Les phases 1 et 2 se chevauchent.

| Phase | Période | Contenu | Validation pour passer à la suite |
| --- | --- | --- | --- |
| 1. Corrections critiques | Semaines 1–2 | Phase 1 de l'audit UX : verdict unique, carte, écrans vides masqués, états vides, libellés, unités | Test sur Android et iOS réels |
| 2. Rendre utilisable | Semaines 3–8 | Phase 2 de l'audit : formulaire de prise, date, « Ma position », feu sur Plongée et Heures, SMS, hors ligne ; bouton d'urgence ; traductions ; Supabase staging ; EAS | 5 tests avec des pêcheurs, en darija |
| 3. Juridique et données | Mois 2–3 | Société, OMPIC, CNDP, CGU et confidentialité, règles prioritaires vérifiées, relecture darija | CNDP déposée, CGU publiées, règles prioritaires vérifiées |
| 4. Bêta fermée | Mois 3–4 | 50 à 200 pêcheurs dans 2 ou 3 villes pilotes, ateliers terrain, test des prix | Retours traités, aucun bug de sécurité ouvert |
| 5. Lancement public | Mois 5 | Google Play, App Store, Web ; offre gratuite ; campagne réseaux sociaux et magasins | Open-Meteo commercial et paiement actifs |
| 6. Monétisation et extension | Mois 6–12 | Premium, lecture vocale, widget, partage WhatsApp, photos d'espèces, offre clubs, partenaires, nouvelles villes | Indicateurs de la section 11 |

## 10. Budget et ressources

Les coûts techniques sont des ordres de grandeur à vérifier. Les coûts humains et marketing sont à chiffrer par la direction.

**Coûts techniques récurrents (année 1)**

| Poste | Coût approximatif |
| --- | --- |
| Supabase Pro (production) | ≈ 25 $/mois + dépassements |
| Apple Developer Program | ≈ 99 $/an |
| Google Play Console | ≈ 25 $ une fois |
| Open-Meteo commercial | Abonnement mensuel selon le volume |
| SMS de connexion | Selon le nombre de connexions |
| Fonds de carte (au-delà du quota gratuit) | Selon le trafic |
| Domaine, e-mails, suivi d'erreurs | Faible au début |

**Ressources à prévoir**

| Poste | Besoin |
| --- | --- |
| Développeur (1 à 2) | Corrections de l'audit, paiement, hors ligne, audio, maintenance |
| Juriste (ponctuel) | Société, CGU, confidentialité, CNDP, CGV |
| Éditeur de contenu (temps partiel) | Règles vérifiées, fiches espèces, photos sous licence, numéros d'urgence |
| Relecteurs arabe et darija | Relecture de toutes les traductions, plusieurs régions |
| Modérateur communautaire | Signalements, animation des groupes |
| Terrain et marketing | Ateliers dans les ports, affiches, créateurs de contenu, publicité ciblée |
| Téléphones de test | 3 à 5 Android d'entrée et de milieu de gamme |

**Financement à explorer** : programmes d'appui aux startups marocaines, concours d'innovation, sponsoring institutionnel de la partie sécurité.

## 11. Indicateurs et risques

Le risque principal n'est pas technique, c'est la confiance : une seule erreur de sécurité ou une règle fausse peut ruiner la réputation de l'app auprès des pêcheurs.

**Indicateurs** (cibles à fixer après la bêta)

| Indicateur | Définition |
| --- | --- |
| Installations | Par store et par ville pilote |
| Utilisateurs actifs hebdomadaires | Ouverture de l'accueil au moins une fois par semaine |
| Rétention J7 et J30 | Part des nouveaux utilisateurs encore actifs |
| Conversion Premium | Abonnés payants / utilisateurs actifs |
| Alertes de sécurité | Nombre envoyé et taux d'ouverture |
| Observations communautaires | Nombre par semaine et par zone |
| Modération | Délai moyen de traitement d'un signalement |
| Note sur les stores | Note moyenne et motifs des avis négatifs |

**Risques**

| Risque | Mesure |
| --- | --- |
| Prévision erronée suivie d'un accident | Moteur de sécurité prioritaire et unique, mention « pas un avis officiel », lien DGM, clause de responsabilité, assurance RC professionnelle |
| Messages de sécurité contradictoires | Verdict unique issu de `safety.ts` sur tous les écrans, test automatisé (audit #1) |
| Alerte rouge permanente ignorée | Faire valider les seuils par un expert ; comparer avec les autres activités (audit #9) |
| Règle de pêche fausse | Affichage seulement si vérifiée avec source et date ; convention DPM/INRH |
| Fuite de coins de pêche | Coordonnées exactes privées par construction, position publique approximative |
| Faible adoption par les pêcheurs peu lettrés | Icônes et couleurs, darija, lecture vocale, ateliers terrain, tests utilisateurs |
| Darija mal traduite | Relecture par des locuteurs natifs de plusieurs régions |
| Coût des API en cas de succès | Cache serveur des prévisions, offre Open-Meteo dimensionnée, suivi des quotas |
| Communauté toxique ou spam | Modération, limites de débit, masquage automatique, modérateur humain |
| Non-conformité CNDP | Déclaration avant le lancement ; export et suppression du compte (faits) ; politique de conservation (faite) |
| Paiement impossible depuis le Maroc | Vérifier tôt l'éligibilité marchande ; plan B : offre clubs facturée directement |
