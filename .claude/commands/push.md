---
description: Commit et push l'état actuel sur GitHub
argument-hint: <message de commit>
---
1. `git status` — vérifie qu'aucun secret n'est ajouté (.env, clés, mots de passe).
2. `git add -A && git commit -m "$ARGUMENTS"`
3. `git push` (remote `origin`, branche `main`). Si l'authentification échoue, demande à l'utilisateur de se connecter avec `gh auth login` ou Git Credential Manager — ne jamais écrire de mot de passe dans un fichier.
