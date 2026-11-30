# Comptes et spots d'exemple (présentation de l'app)

`seed-example-spots.mjs` crée dans la base Supabase **4 comptes d'exemple** et **10 spots d'exemple publiés**
(Mohammedia, Casablanca, Salé, Rabat, El Jadida, Oualidia, Safi, Essaouira, Agadir, Dakhla), chacun avec
des images, des poissons (et leurs photos dans l'app), les saisons et les appâts.

**Tout est fictif et signalé :**
- comptes `exemple_…`, nom affiché « … (exemple) », bio « Compte d'exemple — sera supprimé avant le lancement » ;
- spots nommés « [Exemple] … », description « informations fictives, ne pas utiliser pour pêcher » (fr + ar) ;
- images = illustrations marquées « Exemple · صورة توضيحية » (`images/`), aucune photo réelle d'un lieu ;
- poissons / saisons / appâts = déclarations d'exemple, notées « Exemple · مثال » ; jamais présentées comme vérifiées ;
- positions **approximatives** seulement (grille ~5,5 km).

**À supprimer avant le lancement public** (règle CLAUDE.md : pas de données simulées hors démo).

## Lancer (PowerShell, depuis la racine du dépôt)

Clé de service : Supabase → *Project Settings* → *API* → `service_role`. Elle contourne la sécurité : ne jamais
la mettre dans l'app, dans `.env` de l'app, ni la committer.

```powershell
$env:SUPABASE_URL = "https://<projet>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<clé service_role>"
node supabase/examples/seed-example-spots.mjs           # créer
node supabase/examples/seed-example-spots.mjs --delete  # tout supprimer (comptes, spots, images)
```

Les comptes utilisent le domaine réservé `exemple.lmaria.invalid` (aucun e-mail envoyé) et un mot de passe
aléatoire : on ne peut pas s'y connecter. `--delete` retrouve tout par ce domaine.

Test (sans réseau) : `apps/mobile/test/example-spots.test.ts` vérifie villes, distances (< 60 km), espèces,
saisons, techniques et images contre les contraintes de la base.
