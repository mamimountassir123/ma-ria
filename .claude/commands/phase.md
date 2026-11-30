---
description: Termine une phase de développement BHAR (tests, progression, commit, push)
argument-hint: <nom de la phase>
---
Phase : $ARGUMENTS
1. Vérifie que le code de la phase est implémenté (pas de maquette statique, pas de donnée inventée).
2. Lance `/test-all`.
3. Mets à jour PROJECT_PROGRESS.md : terminé (uniquement si testé), reste à faire, problèmes, décisions.
4. `git add -A && git commit -m "phase: $ARGUMENTS"` puis `git push`.
