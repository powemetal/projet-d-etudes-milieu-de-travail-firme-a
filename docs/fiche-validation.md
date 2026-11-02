# Fiche de validation — Firme _ pour [Nom du client]

> **À remplir par la firme avant la rencontre, puis à faire approuver par le client à la fin de la rencontre.**
> Fait partie du livrable J1 (10 %), avec le dossier de découverte.
> Déposez-la dans `docs/fiche-validation.md` de votre dépôt.

| | |
|---|---|
| **Firme** | Phoenix Reboot |
| **Client** | Studio Pirouette |
| **Date de la rencontre** | Lundi 2 novembre 2026 |
| **Présents (firme)** | Francis Boisvert, Clément Laflamme, Mathieu Gosselin, Jean-Simon Cyr,  |
| **Présents (client)** | Madame Charron, Mr Nguyen |

---

## 1. Les user stories retenues pour le MVP

*Trois au maximum. Chacune avec des critères vérifiables : ce sont eux qui serviront à la recette en décembre.*

### US1 — [Inscription]
En tant que parent, je veux inscrire un ou plusieurs enfants à leur cours en ligne afin d'éviter une file d'attente au secretariat'
**En tant que** … **je veux** … **afin de** …

Critères d'acceptation :
- [ ] Étant donné qu'il reste de la place dans le cours choisis, quand j'inscrit un enfant associé a mon compte à un cours, alors je vois une confirmation a l'écran et je recois un courriel
- [ ] Étant donné que le cours choisi n'a plus de place disponible, quand quand j'inscrit mon enfant a ce cours, alors je vois un message d'erreur qui indique qu'il n'y a plus de place
inscription terminée, consulte compte, attente de paiment
cours complet, quand choisis, propose inscrire liste d'attente
- [ ] Étant donné que j'ai un ou des enfants dans une liste d'attente quand je consulte mon compte, alors je vois leur position dans la file d'attente

Renseignements personnels recueillis : le nom des enfants

### US2 — [Paiment]
En tant que parent, je veux payer les inscriptions au cours choisis afin que mes enfants puissent participer au cours.

Critères d'acceptation :
- [ ] Étant donné que le paiment a réussi, quand je paie mes inscriptions, je vois un message de confirmation et je recois un courriel de confirmation avec la facture
- [ ] Étant donné que le paiment a échoué, quand je paie mes inscriptions, je vois un message d'erreur qui m'indique le paiment a échouée
- [ ] Étant donné que j'ai inscrit plus qu'un enfant a un ou des cours, quand paie les inscriptions, je bénificie d'un rabais de 10%
- [ ] Étant donné que la facture est trop élevée pour payer d'un coup, lorsque je veux effectuer le paiment des cours, j'ai l'option de choisir d'étaler mes paiments sur plusieurs mois.

Renseignements personnels recueillis : le nom des parents, des enfants, numero de carte de credit, adresse 

### US3 — [Allergies]
En tant que professeur au Studio Pirouette, je veux consulter la liste de mes éleves afin de voir lesquels ont des allergies

Critères d'acceptation:
- [ ] Étant donné je dois connaitre les allergies de mes étudiants, quand je donne un cours, alors je peux consulter la liste des étudiants et leur allergies
- [ ] Étant donné je ne suis pas enseignant dans un cours, quand j'essaie de consulter la liste des allergies d'un cours que je n'enseigne pas, alors je ne peux pas consuler la liste et je recois un message d'erreur
- [ ] Étant donné le cours que j'enseigne est terminé, quand j'essaie de consulter la liste des allergies d'un cours d'une session qui est terminé, alors je ne peux pas consuler la liste et je recois un message d'erreur

Renseignements personnels recueillis : liste des enfants et leur allergies

## 2. La maquette
### Accueil
![alt text](images/accueil.png)

### Cours et panier
![alt text](images/courspanier.png)

### Espace Client et Espace Prof
![alt text](images/clientprof.png)


Corrections demandées par le client :
-

---

## 3. Hors portée (non inclus dans le MVP)

*Ce que le client a demandé et qui n'est pas retenu pour l'instant : backlog ou phase 2.*

- Gestion des horraires des enseignants
- 

---

## 4. Approbation du client

Le client approuve **par écrit dans Teams**. Le chargé de compte publie cette fiche dans le canal client, et le décideur répond :

> « J'approuve la fiche de validation du 2 novembre 2026. — [Nom du personnage], [fonction] »

| | |
|---|---|
| **Approuvé par** (personnage décideur) | |
| **Date et heure de l'approbation** | |
| **Lien vers le message Teams** | |

- [ ] Approbation reçue dans Teams
- [ ] Chaque user story est créée en ticket « User story », avec le lien vers cette approbation
