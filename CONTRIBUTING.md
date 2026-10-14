# Notre façon de travailler

Ce document décrit les règles communes de la firme. Tout le monde les applique, sans exception.

## 1. Le tableau GitHub Projects

| Colonne | Signification |
|---|---|
| **Backlog** | Tickets connus, pas encore planifiés |
| **À faire** | Tickets retenus pour le sprint en cours |
| **En cours** | Quelqu'un y travaille ; le ticket a un responsable assigné |
| **En revue** | Une pull request attend une revue, ou un document attend une relecture |
| **Terminé** | Critères d'acceptation remplis, PR fusionnée ou document remis |

**Règles :**
- Un ticket « En cours » a **toujours** un responsable assigné.
- Une personne a **au plus deux** tickets « En cours » en même temps.
- Le tableau est à jour **avant chaque séance**. L'enseignant le consulte.

## 2. Les tickets

Utilisez toujours un gabarit :

| Gabarit | Quand l'utiliser | Étiquette |
|---|---|---|
| **User story** | Une fonctionnalité vue par un utilisateur | `user-story` |
| **Tâche** | Travail non technique : entrevue, mandat, contrat, présentation, rédaction | `tâche` |
| **Bug** | Un comportement incorrect du produit | `bug` |
| **Demande client** | Toute demande reçue du client dans Teams | `demande-client` |

Étiquettes complémentaires : `conformité` (Loi 25, contrat, licences, éthique), `documentation`, `priorité-haute`, `priorité-moyenne`, `priorité-basse`, `hors-portée` (avenant requis), `bloqué`.

## 3. Les branches

- `main` : toujours fonctionnelle et déployable. **Personne ne pousse directement dessus.**
- Une branche par ticket, nommée `<numéro>-<description-courte>`.
  Exemples : `12-prise-de-rendez-vous`, `27-correction-courriel-confirmation`

## 4. Les commits

- En français, à l'impératif, et courts : `Ajoute la validation du formulaire d'inscription`
- Référencez le ticket : `Ajoute la validation du formulaire d'inscription (#12)`
- Un commit = un changement cohérent. Évitez les « WIP » et les « fix » sans description.

## 5. Les pull requests

1. Ouvrez la PR dès que le travail est prêt à être révisé, en suivant le gabarit.
2. Liez le ticket avec `Closes #12` pour qu'il se ferme automatiquement.
3. **Au moins un coéquipier** révise la PR avant la fusion.
4. Celui qui révise vérifie les critères d'acceptation, teste localement et commente avec respect et précision.
5. L'auteur répond aux commentaires, puis fusionne.

> **Une bonne revue de code** critique le code, jamais la personne. Elle propose plutôt qu'elle n'impose, et elle explique le « pourquoi ».

## 6. Les rituels

| Rituel | Quand | Durée | Trace |
|---|---|---|---|
| **Stand-up** | Début de chaque atelier, devant le tableau | 5 min | — |
| **Stand-up écrit** | Les jours sans cours, dans le canal d'équipe | 2 min chacun | Message dans le canal |
| **Planification de sprint** | Début de chaque sprint | 20 min | Tickets dans « À faire » |
| **Revue de sprint** | La démo au client | Selon la séance | Compte rendu au client dans Teams |
| **Rétrospective** | Après chaque démo | 15 min | `docs/retrospectives/sprint-N.md` |

Format du stand-up : **ce que j'ai fait · ce que je vais faire · ce qui me bloque**.

## 7. L'intelligence artificielle

L'usage d'outils d'IA est encadré par la [politique d'usage de l'IA](docs/politique-ia.md) de la firme. Tout code produit avec l'aide d'une IA est **déclaré dans la pull request**.
