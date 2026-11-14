# Base de données
Le projet utilise PostgreSQL pour la base de données hébergée par Neon et Prisma pour décrire sa structure dans le fichier [`schema.prisma`](../../web/prisma/schema.prisma). Le diagramme des relations se trouve dans [`ERD.mmd`](ERD.mmd).

## Les tables

| Table | Description |
|---|---|
| `CompteUtilisateur` | Contient les informations d'un utilisateur, comme son nom, son courriel et son téléphone. L'identifiant Clerk permet de l'associer à son compte de connexion. |
| `Role` | Contient les rôles possibles : PARENT, ADMIN et PROFESSEUR. |
| `CompteUtilisateurRole` | Relie les comptes aux rôles. Chaque association compte-rôle est unique. |
| `Eleve` | Contient le prénom, le nom et la date de naissance d'un élève. Chaque élève est associé à un compte utilisateur. |
| `Professeur` | Associe un professeur à un compte utilisateur. Un professeur peut donner plusieurs cours. |
| `Cours` | Contient les informations d'un cours, comme son nom, son horaire, sa capacité et son prix. Chaque cours est associé à une salle et à un professeur. |
| `Salle` | Contient le nom et la capacité physique d'une salle. Une salle peut accueillir plusieurs cours. |
| `Commande` | Regroupe les inscriptions d'un compte utilisateur. Elle contient notamment le montant total, le rabais, le mode de paiement et le statut de la commande. |
| `InscriptionEleve` | Relie un élève à un cours et à une commande. Elle conserve aussi le prix de l'inscription et son statut. |
| `Paiement` | Contient les informations d'un paiement lié à une commande, comme le montant, la date d'échéance et le statut. Une commande peut avoir plusieurs paiements pour les versements. |

## Précisions

- Un élève peut être un enfant ou un adulte. Un parent peut donc inscrire ses enfants et s’inscrire lui-même.
- Un compte utilisateur peut avoir plusieurs rôles, par exemple parent et professeur.
- Les rôles sont attribués dans la table de liaison `CompteUtilisateurRole`. Les listes de relations `[]` dans Prisma ne sont pas des listes stockées dans une colonne.
- Chaque professeur doit être associé à un compte utilisateur.
- Tous les montants sont enregistrés en cents. Par exemple, 2500 représente 25 $.
- Une commande au statut PANIER contient les inscriptions en attente de paiement.
- Le prix de l’inscription est conservé au moment de l’achat, même si le prix du cours change ensuite.
- Un rabais de 10 % est appliqué automatiquement lorsqu’une commande comprend au moins deux enfants distincts.
- Les versements mensuels sont proposés lorsque le total dépasse le seuil défini.
- L’application vérifie les places disponibles avant de permettre une inscription.
