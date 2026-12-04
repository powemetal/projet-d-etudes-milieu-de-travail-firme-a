# Base de données
Le projet utilise PostgreSQL pour la base de données hébergée par Neon et Prisma pour décrire sa structure dans le fichier [`schema.prisma`](../../web/prisma/schema.prisma). Le diagramme des relations se trouve dans [`ERD.mmd`](ERD.mmd).

## Les tables

| Table | Description |
|---|---|
| `CompteUtilisateur` | Contient les informations d'un utilisateur, comme son nom, son courriel, son téléphone et son contact en cas d'urgence facultatif (nom, téléphone, lien; Loi 25 : joindre quelqu'un en cas d'urgence pendant un cours, effacé à l'anonymisation). L'identifiant Clerk permet de l'associer à son compte de connexion. |
| `Role` | Contient les rôles possibles : PARENT, ADMIN et PROFESSEUR. |
| `CompteUtilisateurRole` | Relie les comptes aux rôles. Chaque association compte-rôle est unique. |
| `Eleve` | Contient le prénom, le nom et la date de naissance d'un élève, ainsi que la date du consentement du parent à la collecte (ENF-05). Chaque élève est associé à un compte utilisateur. |
| `Professeur` | Associe un professeur à un compte utilisateur. Un professeur peut donner plusieurs cours. |
| `Cours` | Contient les informations d'un cours, comme son nom, son horaire, sa capacité et son prix. Chaque cours est associé à une salle et à un professeur. |
| `Salle` | Contient le nom et la capacité physique d'une salle. Une salle peut accueillir plusieurs cours. |
| `Commande` | Regroupe les inscriptions d'un compte utilisateur. Elle contient notamment le montant total, le rabais, le mode de paiement et le statut de la commande. |
| `InscriptionEleve` | Relie un élève à un cours et à une commande. Elle conserve aussi le prix de l'inscription et son statut. |
| `DemandeRemboursement` | Contient une demande de remboursement liée à une commande : motif, montant et statut (demandée, approuvée, refusée ou remboursée). |
| `EvenementWebhook` | Conserve l'identifiant des événements Stripe déjà traités pour que chaque webhook ne soit appliqué qu'une seule fois. |
| `Paiement` | Contient les informations d'un paiement lié à une commande, comme le montant, la date d'échéance et le statut. Une commande peut avoir plusieurs paiements pour les versements. |

## Précisions

- Un élève peut être un enfant ou un adulte. Un parent peut donc inscrire ses enfants et s’inscrire lui-même.
- Un compte utilisateur peut avoir plusieurs rôles, par exemple parent et professeur.
- Les rôles sont attribués dans la table de liaison `CompteUtilisateurRole`. Les listes de relations `[]` dans Prisma ne sont pas des listes stockées dans une colonne.
- Chaque professeur doit être associé à un compte utilisateur.
- Les identifiants sont des entiers autoincrémentés (`Int`), sauf `EvenementWebhook.id`, qui reprend l'identifiant Stripe. Le § 5.1 du cahier des charges doit être corrigé en conséquence.
- Une commande conserve le sous-total, le rabais, la TPS, la TVQ et le total, ainsi que les identifiants Stripe (session Checkout, abonnement). `expireLe` indique l'expiration du panier ou de la réservation.
- Une inscription conserve un snapshot (RM-08) : nom du cours, rabais, TPS et TVQ au moment de l'achat. Le cours porte `dateDebutSession` pour la règle RM-07.
- Les contraintes `CHECK` `Cours.capacite > 0`, `Cours.prixSessionCents >= 0` et `Commande.totalCents >= 0` sont ajoutées dans la migration SQL.
- Tous les montants sont enregistrés en cents. Par exemple, 2500 représente 25 $.
- Une commande au statut PANIER contient les inscriptions en attente de paiement.
- Le prix de l’inscription est conservé au moment de l’achat, même si le prix du cours change ensuite.
- Un rabais de 10 % est appliqué automatiquement lorsqu’une commande comprend au moins deux enfants distincts.
- Les versements mensuels sont proposés lorsque le total dépasse le seuil défini.
- L’application vérifie les places disponibles avant de permettre une inscription.
