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

### Rendre le travail visible tout de suite

Le but : personne ne découvre au moment du merge qu'un coéquipier travaillait sur la même chose.

1. **Assignez-vous le ticket avant de commencer quoi que ce soit** (code, document, recherche), et déplacez-le dans « En cours ».
2. **Ne prenez jamais un ticket déjà assigné à quelqu'un d'autre.** Parlez d'abord à son responsable ; c'est lui qui se désassigne ou vous l'attribue.
3. **Dès le premier commit, poussez la branche et ouvrez une PR en brouillon** (*draft*) : `gh pr create --draft`. Le titre et le ticket lié (`Closes #12`) suffisent au début.
4. **Poussez souvent**, au moins à la fin de chaque séance de travail.
5. **Restez dans votre ticket.** Pour modifier un fichier qui relève du ticket de quelqu'un d'autre, annoncez-le d'abord dans le canal de l'équipe.

Ces règles s'appliquent aussi aux agents IA : `CLAUDE.md` (section 6) les impose à chaque agent.

## 4. Les commits

- En français, à l'impératif, et courts : `Ajoute la validation du formulaire d'inscription`
- Référencez le ticket : `Ajoute la validation du formulaire d'inscription (#12)`
- Un commit = un changement cohérent. Évitez les « WIP » et les « fix » sans description.

## 5. Les pull requests

1. La PR existe déjà en brouillon depuis le premier commit (section 3). Quand la définition de terminé du ticket est remplie, complétez le gabarit et passez-la en « prête pour la revue » : `gh pr ready`.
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
