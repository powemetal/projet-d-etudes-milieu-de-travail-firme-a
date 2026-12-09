# Documentation de livraison — [Nom du produit]

> À remettre avec le livrable final (vendredi 11 décembre). Elle est destinée **au client**, et non à l'équipe : écrivez pour une personne qui n'est pas développeur.

## 1. Présentation du produit

- **À quoi sert-il ?**
- **Adresse de l'application :**
- **User stories livrées** (selon le contrat et ses avenants) :

| # | User story | Statut à la recette |
|---|---|---|
| | | Acceptée / Acceptée avec réserves / Refusée |

## 2. Guide d'utilisation

*Une section par type d'utilisateur, avec captures d'écran (données fictives).*

### 2.1 [Type d'utilisateur]

## 3. Installation et déploiement

*Pour la personne technique qui prendra la relève.*

- Prérequis :
- Variables d'environnement requises (noms seulement, **jamais les valeurs**) :
- Commandes d'installation et de lancement :
- Procédure de déploiement :

## 4. Renseignements personnels (Loi 25)

Responsable de la protection des renseignements personnels : la directrice générale de Studio Pirouette.

### 4.1 Ce que l'application conserve

| Renseignement collecté | Finalité | Où il est conservé | Qui y a accès | Durée de conservation |
|---|---|---|---|---|
| Prénom et nom du parent (titulaire du compte) | Identifier le compte, la facture et le panier | Base de données (Neon, États-Unis) et service de connexion Clerk (hors Québec) | Le parent ; l'administration | Tant que le compte existe ; anonymisation sur demande du parent (US-16) |
| Courriel du parent | Connexion, reçus, nomination d'un professeur par l'administration | Base de données et Clerk | Le parent ; l'administration (liste des professeurs) | Idem |
| Téléphone du parent (facultatif) | Joindre le parent au besoin | Base de données | Le parent ; l'administration | Idem |
| Contact en cas d'urgence du parent : nom, téléphone, lien avec le titulaire (facultatif) | Joindre quelqu'un en cas d'urgence pendant un cours | Base de données | Le parent seulement (n'est affiché à personne d'autre pour l'instant) | Tant que le compte existe ; effacé à l'anonymisation (US-16) ou si le parent vide les champs |
| Prénom et nom de l'enfant | Inscrire l'enfant à ses cours | Base de données | Le parent ; l'administration ; le professeur de chaque cours où l'enfant est inscrit et a payé | Idem ; les inscriptions payées sont conservées avec les commandes (7 ans, lois fiscales) |
| Date de naissance de l'enfant | Inscription (âge de l'élève) | Base de données | Le parent seulement (n'est affichée à personne d'autre pour l'instant) | Idem |
| Date du consentement du parent | Prouver le consentement à la collecte (enfant ou titulaire) | Base de données | Personne dans l'application (preuve en cas de vérification) | Idem |
| Inscriptions et commandes (cours, montants, statut) | Facturation, places dans les cours, remboursements | Base de données | Le parent (ses propres commandes) ; l'administration | 7 ans (lois fiscales), anonymisées si le compte l'est |

Les données de paiement (carte de crédit) ne passent jamais par l'application : elles sont traitées directement par Stripe. L'application transmet à Stripe le courriel du parent seulement.

**Paiements chez Stripe** : à l'anonymisation, la fiche client Stripe (courriel, cartes enregistrées) est supprimée. Les transactions déjà faites gardent le courriel et le nom du titulaire de la carte saisis au paiement : ce registre est conservé par Stripe pour ses obligations légales, sans lien avec le compte anonymisé.

### 4.2 Qui voit quoi, page par page

| Page | Qui y a accès | Renseignements affichés |
|---|---|---|
| Mon espace client, Mes coordonnées | Le parent connecté, pour son propre compte seulement | Ses coordonnées et son contact en cas d'urgence, ses enfants (prénom, nom, date de naissance) et leurs inscriptions |
| Nos cours, Panier, Confirmation | Le parent connecté | Prénom et nom de ses propres enfants et de lui-même ; son courriel au panier |
| Espace prof (Mes cours) | Un compte avec le rôle Professeur, pour ses propres cours seulement | Prénom et nom des élèves inscrits et payés seulement (ni le nom du compte parent, ni ses coordonnées) |
| Administration : Gestion des cours | Un compte avec le rôle Administrateur | Prénom et nom des élèves inscrits (payés ou en attente de paiement) et nom du compte parent |
| Administration : Professeurs | Un compte avec le rôle Administrateur | Prénom, nom et courriel des professeurs |

### 4.3 Hébergement hors Québec

La base de données (Neon) est hébergée aux États-Unis (AWS US East), et le service de connexion (Clerk) est aussi hors Québec. Avant toute mise en production avec de vraies familles, Studio Pirouette doit compléter une **évaluation des facteurs relatifs à la vie privée (ÉFVP)**, comme le prévoit la Loi 25.

## 5. Licences

- **Licence du produit** (selon le contrat) :
- **Dépendances principales et leurs licences :**

| Dépendance | Licence |
|---|---|
| | |

## 6. Limites connues et recommandations

- **Ce que le produit ne fait pas** (hors portée du contrat) :
- **Bugs connus non corrigés :**
  - Déplacer un cours vers une autre salle (Administration → Cours → modifier) n'est pas verrouillé contre une modification simultanée de cette salle (#140). Il faudrait que deux administrateurs agissent à la même seconde.
- **Nos recommandations pour une phase 2 :**

### 6.1 Règles de gestion à connaître (administration)

**Modifier la capacité d'une salle** (Administration → Salles → Modifier, #140, RM-01) :

- La nouvelle capacité ne peut pas être inférieure aux inscriptions actives d'un cours **en cours ou à venir** de la salle. Les inscriptions actives sont les inscriptions payées et les réservations en attente de paiement (30 minutes, RM-02). Le message de refus nomme le cours le plus rempli.
- Les cours des **sessions terminées** ne comptent pas et ne sont pas modifiés : leurs inscriptions restent dans l'historique. Le schéma n'a pas de date de fin de session : une session est considérée comme terminée 120 jours après sa date de début (`DUREE_SESSION_JOURS`, la même règle que pour l'anonymisation).
- Si la capacité acceptée est inférieure à celle de cours en cours ou à venir de la salle, la **capacité de ces cours est abaissée automatiquement** à celle de la salle, dans la même opération. La liste des salles l'indique (« La capacité de N cours… a été abaissée »). Cette baisse ne passe jamais sous les inscriptions actives d'un cours, grâce à la règle du premier point.
- La baisse ne se défait pas toute seule : si la salle est agrandie plus tard, il faut remonter la capacité des cours un par un (Administration → Cours).
- Les places libres du catalogue et de l'administration sont mises à jour dès l'enregistrement.
