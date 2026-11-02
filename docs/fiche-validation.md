# Fiche de validation — Phoenix Reboot pour Studio Pirouette

> **À remplir par la firme avant la rencontre, puis à faire approuver par le client à la fin de la rencontre.**  
> Fait partie du livrable J1 (10 %), avec le dossier de découverte.  
> Déposez-la dans `docs/fiche-validation.md` de votre dépôt.

| | |
|---|---|
| **Firme** | Phoenix Reboot |
| **Client** | Studio Pirouette |
| **Date de la rencontre** | Lundi 2 novembre 2026 |
| **Présents (firme)** | Francis Boisvert, Clément Laflamme, Mathieu Gosselin, Jean-Simon Cyr |
| **Présents (client)** | Mme Charron, M. Nguyen |

---

## 1. Les user stories retenues pour le MVP

*Trois au maximum. Chacune avec des critères vérifiables : ce sont eux qui serviront à la recette en décembre.*

### US1 — [Inscription]
En tant que parent, je veux inscrire un ou plusieurs enfants à leurs cours en ligne, afin d'éviter une file d'attente au secrétariat.

Critères d'acceptation :
- [ ] Étant donné qu'il reste de la place dans le cours choisi, quand j'inscris un enfant associé à mon compte, alors le cours est ajouté au panier en attente de paiement.
- [ ] Étant donné que le cours choisi n'a plus de place disponible, quand j'essaie d'y inscrire mon enfant, alors un message m'indique que le cours est complet et que l'enfant a été placé sur la liste d'attente.
- [ ] Étant donné qu'un ou plusieurs de mes enfants sont sur une liste d'attente, quand je consulte mon compte, alors je vois leur position dans la file.

Renseignements personnels recueillis : prénom et nom de l'enfant

---

### US2 — [Paiement]
En tant que parent, je veux payer en ligne les inscriptions aux cours choisis, afin de confirmer la participation de mes enfants.

Critères d'acceptation :
- [ ] Étant donné que les informations de facturation sont valides, quand je procède au paiement, alors une confirmation s'affiche à l'écran et je reçois un courriel contenant le reçu détaillé.
- [ ] Étant donné que la transaction est refusée par la passerelle de paiement, quand je tente de payer, alors un message d'erreur m'indique que le paiement a échoué et mon panier demeure accessible.
- [ ] Étant donné que j'inscris plus d'un enfant à un ou plusieurs cours, quand j'accède au paiement, alors un rabais multi-enfants de 10 % est appliqué automatiquement sur la facture.
- [ ] Étant donné que le montant total d'une inscription dépasse le seuil défini, quand je passe à la caisse, alors l'option de fractionner le solde en plusieurs versements mensuels m'est offerte.

Renseignements personnels recueillis : nom et prénom du parent, nom et prénom de l'enfant, adresse postale, adresse courriel, coordonnées bancaires / carte de crédit (gérées via passerelle sécurisée)

---

### US3 — [Allergies et conditions médicales]
En tant que professeur au Studio Pirouette, je veux consulter la fiche médicale et les allergies des élèves de mes groupes, afin d'assurer leur sécurité pendant les cours.

Critères d'acceptation :
- [ ] Étant donné que je suis assigné comme enseignant à un cours actif, quand j'ouvre la liste des élèves de ce groupe, alors je vois le nom de chaque participant ainsi que ses allergies et conditions médicales.
- [ ] Étant donné que je ne suis pas l'enseignant assigné à un groupe, quand je tente d'accéder à la liste des élèves de ce cours, alors l'accès m'est refusé et un message d'erreur d'autorisation s'affiche.
- [ ] Étant donné que la session d'un cours est terminée et archivée, quand je tente de consulter le dossier médical des élèves de ce groupe, alors l'accès est bloqué pour protéger la confidentialité des données personnelles.

Renseignements personnels recueillis : prénom et nom des élèves, conditions médicales et liste des allergies

---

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

- Gestion avancée des horaires et des disponibilités des enseignants
- Système de messagerie directe / clavardage entre parents et professeurs
- Gestion des présences en temps réel par scan de présence ou code QR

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
