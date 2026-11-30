# Proposition : Mesayed pour les plongeurs (ghtis, apnée, chasse sous-marine)

Statut : **proposition, rien n'est implémenté**. À valider avant développement.
Date : 23/11/2026.

## 1. Pourquoi

Aujourd'hui, Mesayed est pensé pour la pêche du bord. La technique « Ghtis (plongée en apnée) » existe déjà, mais une fiche de spot ne dit rien de ce qui compte pour un plongeur :
- la profondeur ;
- l'endroit où entrer dans l'eau et où en sortir ;
- l'exposition à la houle ;
- le courant et le passage des bateaux ;
- la visibilité récente.

L'objectif est d'ajouter une section **Plongée** à Mesayed, sans mélanger les deux usages et sans affaiblir les règles de sécurité et de confidentialité.

## 2. Principes non négociables (repris de CLAUDE.md)

- **La sécurité prime toujours.** Le moteur de risque plongée (`diving.ts` / `safety.ts`) s'affiche en haut de chaque fiche. Dès que le risque est élevé, le message est « plongée déconseillée », quelle que soit la qualité du spot.
- **La visibilité n'est jamais devinée.** On n'affiche que des observations datées de membres, avec leur âge (« il y a 5 h »). Elles expirent au bout de 48 h. Ce ne sont jamais des prévisions.
- **Les coordonnées exactes ne sont jamais publiques par défaut.** Pour la plongée, la position est approximative par défaut. Les sorties d'eau dangereuses peuvent être signalées sans être localisées précisément.
- **La réglementation n'apparaît que vérifiée.** Le texte sur la chasse sous-marine (décret n° 2-61-227) a été repéré pendant la recherche sur la réglementation, mais il n'est pas encore saisi. Il sera saisi « à vérifier » et restera invisible tant qu'une personne ne l'aura pas vérifié, avec sa source et sa date.
- **Règle de binôme.** Le rappel « ne plongez jamais seul » apparaît sur chaque fiche et à chaque publication.

## 3. Ce que contient une fiche « spot de plongée »

| Champ | Exemple | Remarque |
|---|---|---|
| Activités | apnée, chasse sous-marine, randonnée palmée | choix multiple |
| Profondeur | 3 à 12 m | fourchette saisie par l'auteur |
| Entrée / sortie | plage, rochers, échelle, bateau | avec une note sur la difficulté de sortie par houle |
| Fond | roche, sable, herbier, tombant, épave | choix multiple |
| Exposition | houle de N/NO | sert à l'avertissement d'exposition (section 5) |
| Courant | « fort à marée descendante » | texte libre de l'auteur |
| Trafic de bateaux | oui / non + note | |
| Dangers | filets, rochers coupants, oursins… | texte libre, affiché en rouge |
| Vie observée | poissons, poulpe, seiche… | liste d'espèces (`species.ts`) **observées**, pas « à pêcher » |
| Photos | jusqu'à 6 | mêmes règles que Mesayed (EXIF supprimé, modération) |

## 4. Observations récentes (la partie « vivante »)

Un membre qui sort de l'eau peut publier une observation rapide en 3 touches :
- visibilité : < 2 m, 2–5 m, 5–10 m, > 10 m ;
- courant ressenti : nul, faible ou fort ;
- houle ressentie à la sortie : faible, moyenne ou forte ;
- température de l'eau (facultative).

Règles d'affichage :
- seules les observations de moins de 48 h apparaissent, avec leur âge et leur auteur (pseudo) ;
- quand plusieurs observations existent, on affiche la plus récente et le nombre total, sans moyenne qui ferait croire à une mesure ;
- l'étiquette « Observation communautaire » est toujours visible.

## 5. Lien avec les prévisions (sans rien inventer)

- La fiche reprend les conditions du **mode plongée** existant au point le plus proche : vagues, houle (direction et période), vent, courant modélisé et température de l'eau. On garde la même mention : modèle à ~8 km, peu précis près des côtes.
- **Avertissement d'exposition.** Il s'affiche si la direction de houle prévue correspond à l'exposition déclarée du spot et que la hauteur dépasse le seuil du moteur. Exemple : « La houle prévue (NO, 1,6 m) arrive de face sur ce spot ». C'est un simple croisement de deux données affichées, pas une nouvelle prévision. Les seuils restent ceux du moteur de sécurité (valeurs provisoires « à valider »).

## 6. Navigation et écrans

- **Mesayed** : un sélecteur en haut, « Pêche | Plongée ». Les villes, la carte et les filtres restent les mêmes. Les filtres propres à la plongée sont : profondeur, type d'entrée, fond et activité.
- **Fiche spot plongée** :
  1. feu de sécurité plongée ;
  2. rappel binôme ;
  3. observations récentes ;
  4. description ;
  5. dangers ;
  6. vie observée ;
  7. photos ;
  8. bouton Itinéraire.
- **Publier** : même formulaire que Mesayed, avec une étape « Plongée » qui contient les champs de la section 3.
- **Plongée** (écran existant) : un lien « Spots de plongée près de vous ».

## 7. Modèle de données (proposé)

Proposition : **réutiliser `fishing_spots`** (villes, modération, confidentialité, signalements, pagination déjà en place) et ajouter :
- une colonne `activity` (`fishing` | `diving`, `fishing` par défaut) ;
- une table 1–1 `dive_spot_details`, qui contient :
  - `depth_min_m`, `depth_max_m` ;
  - `entry_types[]`, `bottom_types[]`, `activities[]` ;
  - `exposure_dirs[]` (8 directions) ;
  - `current_note`, `boat_traffic`, `boat_note`, `dangers` ;
- une table `dive_observations`, qui contient :
  - `spot_id`, `author_id`, `observed_at` ;
  - `visibility_bucket`, `current_felt`, `swell_felt`, `water_temp_c` ;
  - `expires_at` (au plus 48 h après l'observation). Une politique RLS lit seulement les observations non expirées des spots publiés.

Le reste suit les mêmes règles que Mesayed : validation côté serveur, droits auteur/admin, migration réversible avec rollback, tests PGlite.

## 8. Modération et zones sensibles

- C'est la même file que Mesayed, avec une check-list en plus pour le modérateur :
  - pas de zone portuaire interdite ;
  - pas d'aire protégée connue ;
  - danger de sortie décrit.
- Un admin peut marquer un spot « zone sensible ». Il n'est alors visible qu'en position approximative, même si l'auteur avait choisi « exacte ».

## 9. Étapes proposées

1. Modèle de données, migration, rollback et tests SQL.
2. Formulaire de publication « Plongée » et modération.
3. Liste, carte et filtres par ville.
4. Fiche spot avec les conditions du mode plongée et l'avertissement d'exposition.
5. Observations récentes (publication rapide et expiration).
6. Lien depuis l'écran Plongée, puis tests web FR/AR et mise à jour de `PROJECT_PROGRESS.md`.

## 10. Questions à trancher avant de commencer

1. **Plongée bouteille** : faut-il l'inclure ? Elle se pratique surtout avec des clubs encadrés. Je propose de commencer par l'apnée, la chasse sous-marine et la randonnée palmée.
2. **Chasse sous-marine** : faut-il afficher les spots de chasse tant que la réglementation n'est pas vérifiée ? Je propose de les afficher avec un bandeau « réglementation non encore vérifiée — renseignez-vous auprès des autorités ».
3. **Observations** : sont-elles réservées aux membres connectés ? Je propose oui, comme le reste de la communauté.
4. **Durée d'expiration** : 48 h vous convient-il ?
