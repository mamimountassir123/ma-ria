# Sources de données — comparaison et usage

| Source | Utilisation dans BHAR | Coût / conditions | Limites |
|---|---|---|---|
| **Open-Meteo Marine** | vagues, houle (hauteur/direction/période), mer du vent, niveau de la mer (marées), courants, SST — 7 jours horaires | Gratuit **non commercial**, attribution CC BY 4.0 ; commercial = abonnement + clé | Courants & marées : modèle SMOC ~8 km (0,08°), précision réduite près des côtes ; « ne convient pas à la navigation » |
| **Open-Meteo Forecast** | vent 10 m, rafales, pression, code météo, température, pluie ; écran **Météo** : maintenant, 24 h, 7 jours (ressenti, humidité, probabilité de pluie, UV, lever/coucher du soleil) | idem | Modèles numériques, pas d'avertissement officiel ; conseils de l'écran Météo = seuils provisoires « à valider » (UV : échelle OMS) |
| **Open-Meteo Historical Forecast / Marine archive** | conditions reconstituées d'une prise (avec consentement) | idem | Donnée **modèle**, jamais présentée comme mesure |
| Copernicus Marine (CMEMS) | prévu : courants IBI, SST, chlorophylle | Gratuit avec compte | Nécessite extraction serveur (pas de REST simple) |
| DGM (marocmeteo.ma) | renvoi vers bulletins/vigilances officiels | Public | Pas d'API publique identifiée |
| Département de la Pêche Maritime / Bulletin officiel | réglementation (tailles, fermetures, zones) | Public | Doit être vérifié texte par texte ; aucune valeur affichée avant vérification |
| INRH, FAO, FishBase | descriptions, habitat, biologie | Public / CC BY-NC (FishBase) | Données globales à régionaliser |
| Observations BHAR Community | état réel de la mer, visibilité, accès | — | Subjectif, horodaté, auteur affiché, jamais « prévision officielle » |

## Noms darija (état au 17/11/2026)

Collectés depuis : ecologie.ma (« 10 poissons les plus connus des Marocains »), compte rendu de conférence sur les noms de poissons (Safi),
forum bladi.info (usage déclaré, parfois contesté). Tous marqués **« usage signalé, à confirmer »** avec leur source.
Variantes régionales conservées (ex. Zriga — Rabat ; Salmonette — Nord). Aucun nom n'a été inventé ; espèces sans source : champ vide.

## Réglementation

Référence identifiée : arrêté n° 1154-88 du 3 octobre 1988 (tailles marchandes minimales), modifié (n° 352-89, n° 652-92).
Seule une copie secondaire peu lisible a été consultée → statut **« à vérifier »**, aucune valeur affichée.
Un éditeur doit saisir chaque valeur depuis le Bulletin officiel / le DPM, avec date de vérification.
