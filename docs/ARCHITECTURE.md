# Architecture BHAR

```
 Android ─┐                                   ┌─ Open-Meteo Marine / Forecast (gratuit, non commercial)
 iOS ─────┼─ apps/mobile (Expo Router, RN) ──┤
 Web ─────┘        │  @bhar/core             └─ (prévu) Copernicus Marine
                   ▼
            Supabase (backend unique)
            ├─ Auth (e-mail/mot de passe, récupération)
            ├─ Postgres 15 + PostGIS + RLS
            ├─ Storage (media privé + URLs signées, avatars publics)
            ├─ Realtime (notifications, messages, commentaires)
            ├─ Edge Functions (Deno) — utilisent la MÊME @bhar/core
            │    marine-forecast · alerts-dispatch · assistant · catch-conditions
            └─ pg_cron (alerts-dispatch toutes les heures) → Expo Push
```

## @bhar/core (packages/core)

| Module | Rôle |
|---|---|
| `openMeteo.ts` | URLs, fusion marine+météo, `null` conservés, provenance & limites |
| `tides.ts` | pleines/basses mers par extrema + interpolation parabolique, état, amplitude, référentiel NMM |
| `astro.ts` | soleil, lune (phase, illumination, lever/coucher), transits, périodes solunaires |
| `safety.ts` | moteur de risque indépendant, seuils par activité, houle longue, combinaisons, dégradation rapide |
| `fishing.ts` | indice d'activité par technique (critères/poids propres), facteurs expliqués, fenêtres sûres |
| `alerts.ts` | règles utilisateur (préférence ≠ sécurité), franchissement de seuils, dédoublonnage, heures silencieuses, textes FR/AR |
| `assistant.ts` | assistant à règles, réponses étiquetées fait/prévision/observation/conseil |
| `species.ts` | espèces, darija sourcée, champs « vérifiés », réglementation, calendrier |
| `privacy.ts` / `moderation.ts` | position publique, anti-spam, garde espèces protégées |
| `i18n.ts` | dictionnaires FR/AR complets (testés), dates déterministes, mois marocains |

## Données & confidentialité

- `posts.public_lat/lon` sont **dérivés** par trigger de `post_private_locations` selon `location_visibility`
  (`exact` / `approximate` = grille 0,05° / `region` / `none`) ; le client ne peut ni les écrire ni lire la table privée d'autrui.
- `catches`, `spots`, `alert_rules`, `notifications`, `push_tokens` : propriétaire uniquement.
- Vues `feed` / `profile_stats` en `security_invoker` : la RLS de l'appelant s'applique.
- Modération : signalements, masquage automatique à 3 signalements, RPC `moderate` réservée au staff et auditée,
  suspension, limites de débit (posts, commentaires, messages), blocages bidirectionnels.
- Réglementation & calendrier : contraintes SQL — impossible de marquer « vérifié » sans source (et date pour une règle).

## Notifications

- Serveur : `alerts-dispatch` (cron horaire) → évalue chaque règle, insère la notification in-app (clé de dédoublonnage unique),
  envoie le push Expo ; plafonne les alertes de préférence/jour ; les alertes de sécurité ne sont pas plafonnées.
- Mode démo : même moteur exécuté sur l'appareil.
- Chaque notification contient date/heure, lieu, source, niveau de confiance (selon l'échéance).

## RTL

`direction: 'rtl'` sur la vue racine (Yoga natif + RN Web) + `dir="rtl"` sur `<html>` : bascule instantanée FR ⇄ AR.
