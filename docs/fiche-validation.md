# Fiche de validation — Phoenix Reboot pour Studio Pirouette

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
- [ ] Étant donné que le cours choisi n'a plus de place disponible, quand j'essaie d'y inscrire mon enfant, alors un message m'indique que le cours est complet 
- [ ] Étant donné que les profils de mes enfants sont déjà enregistrés dans mon compte parent, quand je sélectionne plusieurs enfants pour les inscrire à des cours (ex. ballet, jazz ou hip-hop), alors leurs informations sont appliquées automatiquement sans que j'aie à les ressaisir.

Renseignements personnels recueillis : prénom et nom de l'enfant

---

### US2 — [Paiement]
En tant que parent, je veux payer en ligne les inscriptions aux cours choisis, afin de confirmer la participation de mes enfants.

Critères d'acceptation :
- [ ] Étant donné que les informations de facturation sont valides, quand je procède au paiement, alors une confirmation s'affiche à l'écran et je reçois un courriel contenant le reçu détaillé.
- [ ] Étant donné que la transaction est refusée par la passerelle de paiement, quand je tente de payer, alors un message d'erreur m'indique que le paiement a échoué et mon panier demeure accessible.
- [ ] Étant donné que j'inscris plus d'un enfant à un ou plusieurs cours, quand j'accède au paiement, alors un rabais multi-enfants de 10 % est appliqué automatiquement sur la facture.
- [ ] Étant donné que le montant total de la facture dépasse le seuil défini (ex. : 500 $), quand je passe à la caisse, alors l'option de fractionner le solde en plusieurs versements mensuels m'est offerte et sélectionnable.

Renseignements personnels recueillis : nom et prénom du parent, nom et prénom de l'enfant, adresse postale, adresse courriel, coordonnées bancaires / carte de crédit (gérées via passerelle sécurisée)

---

### US3 — [Gestion des cours]
En tant qu'administrateur au Studio Pirouette, je veux créer et gérer les cours donnés afin de définir la capacité d'un cours et attribuer un professeur.
Critères d'acceptation :
- [ ] Étant donné que je suis connecté en tant qu'administrateur, quand je crée un nouveau cours en y indiquant son nom, sa capacité maximale, le professeur assigné, la plage horaire et la salle choisie, alors le cours est enregistré et disponible dans le catalogue.
- [ ] Étant donné qu'un cours existe déjà dans le système, quand je modifie le cours, alors les changements sont mis à jour et pris en compte en temps réel. 

Renseignements personnels recueillis : noms des professeurs assignés aux cours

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

- Gestion des allergies et des conditions médicales des élèves
- Gestion avancée des horaires et des disponibilités des enseignants
- Système de communicationautomatique avec la clientèle

