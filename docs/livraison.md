# Documentation de livraison — Site d'inscription de Studio Pirouette

> À remettre avec le livrable final (vendredi 11 décembre). Elle est destinée **au client**, et non à l'équipe : écrivez pour une personne qui n'est pas développeur.

| | |
|---|---|
| **Contrat** | F16-11-2026-01, version 1.0, du lundi 16 novembre 2026 |
| **Firme** | Phoenix Reboot |
| **Client** | Studio Pirouette |
| **Version livrée** | Branche `main` du dépôt, vendredi 11 décembre 2026 |

## 1. Présentation du produit

- **À quoi sert-il ?** Le site remplace la gestion à la main des inscriptions, des paiements et des cours. Les parents inscrivent leurs enfants (ou s'inscrivent eux-mêmes) et paient en ligne, en une fois ou en versements mensuels. Les professeurs voient la liste des élèves de leurs cours. L'administration crée et modifie les cours, les salles et les professeurs, suit les versements en retard et traite les demandes de remboursement.
- **Adresse de l'application :** https://studio-pirouette.vercel.app/
- **Mode de paiement à la livraison :** Stripe en **mode test**. Seules les cartes de test de Stripe fonctionnent, et aucun argent réel ne circule. Le passage aux vrais paiements est décrit à la section 3.5.
- **User stories livrées** (selon le contrat et ses avenants) :

| # | User story | Statut à la recette |
|---|---|---|
| US1 | Inscription : inscrire un ou plusieurs enfants à leurs cours en ligne | *À compléter selon le procès-verbal de recette* |
| US2 | Paiement : payer en ligne (rabais multi-enfants de 10 %, versements mensuels dès 500 $, reçu par courriel) | *À compléter selon le procès-verbal de recette* |
| US3 | Gestion des cours : créer et modifier les cours, leur capacité, leur salle et leur professeur | *À compléter selon le procès-verbal de recette* |
| US4 | Panneau latéral du panier (avenant n° 1) | Non livrée : l'avenant n'a pas été signé, et le contrat initial s'applique tel quel (section 5 de l'avenant) |

## 2. Guide d'utilisation

Le site compte trois types d'utilisateurs. Une même personne peut en avoir plusieurs, par exemple un professeur qui est aussi parent. Le menu en haut de page n'affiche que ce à quoi la personne connectée a accès.

> Les captures d'écran sont faites avec des **données fictives** seulement.

### 2.1 Parent

**Créer son compte et se connecter**

1. Cliquer sur **Connexion** en haut de la page, puis créer un compte avec son courriel.
2. À la première connexion, le compte reçoit automatiquement le rôle Parent.

**Mon espace client**

- **Mes coordonnées** : prénom, nom, téléphone (facultatif) et contact en cas d'urgence (facultatif).
- **Mes élèves** : ajouter chaque enfant une seule fois (prénom, nom, date de naissance). La case de consentement est obligatoire. Les enfants enregistrés sont ensuite proposés automatiquement à chaque inscription. Un parent qui suit lui-même des cours clique sur **Créer mon profil d'élève**.
- Chaque élève peut être modifié ou supprimé depuis sa carte.

<p align="center">
  <img src="images/livraison/parent-01-espace-client.png" alt="« Mon espace client » avec deux enfants fictifs" width="560"><br>
  <sub><i>Figure 1 — « Mon espace client » avec deux enfants fictifs</i></sub>
</p>

**Inscrire un enfant (US1)**

1. Ouvrir **Nos cours**.
2. Dans la liste **Personne à inscrire**, choisir l'enfant, puis ajouter le cours au panier.
3. Un cours sans place libre affiche **Complet** et ne peut pas être ajouté.
4. Recommencer pour chaque enfant et chaque cours.

<p align="center">
  <img src="images/livraison/parent-02-cours.png" alt="« Nos cours » : choix de l'élève et cours complet" width="600"><br>
  <sub><i>Figure 2 — « Nos cours » : choix de l'élève et cours complet</i></sub>
</p>

**Payer (US2)**

1. Ouvrir le **Panier**. Il affiche chaque cours avec le participant, le **rabais fratrie** (10 % dès deux enfants), la TPS, la TVQ et le total. Le bouton **Retirer** enlève un cours.
2. Choisir le **mode de paiement**. Le paiement en **3 versements mensuels** n'est offert que si le total après rabais atteint 500 $.
3. Cliquer sur **Payer**. Le paiement se fait sur la page sécurisée de Stripe : le site ne voit et ne conserve jamais le numéro de carte. Les places sont réservées pendant 30 minutes pendant le paiement.
4. Si la carte est refusée, revenir au site : le panier est toujours là, et le bouton **Reprendre le paiement** permet de réessayer.
5. Une fois le paiement accepté, la page de confirmation affiche le récapitulatif, l'échéancier des versements s'il y a lieu et un lien **Voir le reçu**. Stripe envoie aussi le reçu par courriel.

<table align="center">
  <tr>
    <td align="center" valign="top">
      <img src="images/livraison/parent-03-panier.png" alt="Panier avec deux enfants, rabais fratrie et choix des versements" width="230"><br>
      <sub><i>Figure 3 — Panier : rabais fratrie et choix des versements</i></sub>
    </td>
    <td align="center" valign="top">
      <img src="images/livraison/parent-04-confirmation.png" alt="Page de confirmation avec l'échéancier et le lien Voir le reçu" width="420"><br>
      <sub><i>Figure 4 — Confirmation : échéancier et « Voir le reçu »</i></sub>
    </td>
  </tr>
</table>

**Mes commandes**

- Liste des commandes, de leurs paiements et de l'échéancier, avec un lien **Voir le reçu** pour chaque paiement encaissé. Un compte sans commande affiche « Aucune inscription active ».
- Pour une commande en versements, **Gérer ma carte** permet de changer la carte utilisée pour les prochains versements.
- Si un versement est refusé, un message le signale. Le parent a 7 jours pour régulariser avant que l'administration ne soit alertée.
- **Demander un remboursement** (commandes payées en une fois seulement), avec un motif :
  - 100 % jusqu'à 7 jours avant le début de la session ;
  - 85 % de 6 jours avant jusqu'à 14 jours après le début ;
  - aucun remboursement après ce délai.

  La demande est traitée par l'administration (section 2.3).
- **Demander l'annulation de mes versements** (commandes en versements mensuels), avec un motif : le parent ne peut pas arrêter lui-même ses versements. Le montant affiché est le remboursement prévu sur les versements **déjà payés**, selon la même politique (100 %, 85 % ou rien). Une seule demande par commande. Les versements continuent tant que l'administration n'a pas approuvé la demande ; une fois approuvée, les versements suivants sont annulés et toutes les inscriptions de la commande sont libérées.

<p align="center">
  <img src="images/livraison/parent-05-commandes.png" alt="« Mes commandes » : échéancier des versements et lien vers le reçu" width="600"><br>
  <sub><i>Figure 5 — « Mes commandes » : échéancier des versements et lien vers le reçu</i></sub>
</p>

**Supprimer mes données (Loi 25)**

Depuis **Mon espace client**, **Supprimer mes données** anonymise le compte. Il faut taper `SUPPRIMER` pour confirmer. La suppression est refusée tant qu'une commande est en attente de paiement, en versements ou en retard, ou qu'un enfant est inscrit à une session en cours. Les commandes passées sont conservées sans nom, pour les obligations fiscales.

### 2.2 Professeur

1. Le professeur crée d'abord son compte sur le site, comme un parent.
2. L'administration le nomme professeur avec son courriel (section 2.3).
3. Le menu affiche alors **Mes cours** : la liste de ses cours, avec le prénom et le nom des élèves inscrits **et payés**. Il ne voit ni les coordonnées des parents, ni les dates de naissance.

<p align="center">
  <img src="images/livraison/prof-01-mes-cours.png" alt="« Mes cours » d'un professeur, avec ses élèves inscrits et payés" width="640"><br>
  <sub><i>Figure 6 — « Mes cours » d'un professeur, avec ses élèves inscrits et payés</i></sub>
</p>

### 2.3 Administrateur

Le menu **Administration** donne accès à ces pages :

**Tableau de bord**

- Les places restantes de chaque cours (inscrits, capacité, places restantes).
- Les **versements en échec** dont la période de grâce de 7 jours est dépassée, avec le parent, son courriel et le montant dû.

**Cours (US3)**

- **Créer un cours** : nom, discipline, description, image, jour, heure de début, durée, nombre de cours, capacité, prix, session, année, date de début de session, salle et professeur. Le cours apparaît aussitôt dans le catalogue.
- **Modifier le cours** : les changements sont visibles tout de suite dans le catalogue. La capacité ne peut pas dépasser celle de la salle, ni descendre sous le nombre d'inscriptions actives (payées ou en cours de paiement).
- Un cours qui a des inscriptions ne peut pas être supprimé.

<p align="center">
  <img src="images/livraison/admin-01-creer-cours.png" alt="Création d'un cours par l'administration" width="560"><br>
  <sub><i>Figure 7 — Création d'un cours par l'administration</i></sub>
</p>

**Salles**

- **Nouvelle salle** : nom et capacité. **Modifier la salle** : voir les règles de la section 6.1.
- Une salle utilisée par un cours ne peut pas être supprimée.

**Professeurs**

- **Nommer professeur** : entrer le courriel d'un compte déjà créé sur le site.
- **Retirer** : refusé tant que le professeur a un cours en cours ou à venir. Ses cours passés restent dans l'historique. Il perd l'accès à **Mes cours** et ne peut plus être assigné à un nouveau cours. Il peut être nommé de nouveau plus tard.

**Remboursements**

- Liste des demandes des parents, avec l'élève, le cours, le parent, le motif et le montant calculé.
- **Approuver** rembourse le montant par Stripe. La place est libérée dès que Stripe confirme le remboursement. **Refuser** ne change rien à l'inscription.
- **Annulation de versements** : **Approuver** arrête les versements suivants, puis rembourse la part déjà payée, répartie sur les versements encaissés. Les places sont libérées quand le dernier remboursement est confirmé. **Refuser** laisse les versements continuer normalement.
- Si Stripe échoue au milieu d'une annulation de versements, la demande reste approuvée et affiche **Reprendre le remboursement** : ce bouton termine le remboursement sans rembourser deux fois ce qui l'a déjà été. **Refuser** n'est plus possible à ce stade, car les versements sont déjà arrêtés.
- **Déjà remboursée dans le tableau de bord Stripe ?** Pour un remboursement fait directement dans Stripe, retrouver la commande par son numéro et cliquer sur **Enregistrer un remboursement pour cette inscription**. L'inscription est alors marquée remboursée et la place est libérée.

<p align="center">
  <img src="images/livraison/admin-02-remboursements.png" alt="Une demande de remboursement à traiter" width="560"><br>
  <sub><i>Figure 8 — Une demande de remboursement à traiter</i></sub>
</p>

## 3. Installation et déploiement

*Pour la personne technique qui prendra la relève.*

### 3.1 Prérequis

- Node.js 22 LTS ou plus récent, et npm
- Git
- Un compte pour chacun de ces services : **Neon** (base PostgreSQL), **Clerk** (connexion), **Stripe** (paiements), **Vercel** (hébergement)
- La Stripe CLI, pour recevoir les webhooks en local

### 3.2 Variables d'environnement requises

Noms seulement. Les valeurs vont dans `web/.env` en local, qui n'est jamais versionné, et dans *Project Settings → Environment Variables* sur Vercel. La liste se trouve aussi dans `web/.env.exemple`.

| Variable | Service | Rôle |
|---|---|---|
| `DATABASE_URL` | Neon | Connexion à la base, avec pooling |
| `DATABASE_URL_UNPOOLED` | Neon | Connexion sans pooling, pour les migrations |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk | Clé publique (même mode que la clé secrète) |
| `CLERK_SECRET_KEY` | Clerk | Clé secrète |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Clerk | Pages de connexion et de création de compte |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Clerk | Page affichée après la connexion |
| `STRIPE_SECRET_KEY` | Stripe | Clé secrète (`sk_test_…` en test, `sk_live_…` en réel) |
| `STRIPE_WEBHOOK_SECRET` | Stripe | Secret de signature des webhooks (`whsec_…`) |

L'application vérifie ces variables au démarrage. Elle refuse de démarrer, avec un message clair, s'il en manque une ou si les deux clés Clerk ne sont pas du même mode.

### 3.3 Installation et lancement en local

Depuis le dossier `web/` :

```bash
npm ci                     # installe les dépendances et génère le client Prisma
cp .env.exemple .env       # puis remplir les valeurs
npx prisma migrate deploy  # crée les tables
npx prisma db seed         # données FICTIVES de démonstration (efface les données existantes)
npm run dev                # http://localhost:3000
```

Dans un second terminal, pour que les paiements soient confirmés en local :

```bash
stripe listen --events checkout.session.completed,checkout.session.expired,invoice.paid,invoice.payment_failed,charge.refunded --forward-to localhost:3000/api/webhooks/stripe
```

Copier le secret affiché (`whsec_…`) dans `STRIPE_WEBHOOK_SECRET`, puis redémarrer `npm run dev`.

Vérifications : `npx vitest run` (tests), `npm run lint`, `npx tsc --noEmit` et `npm run build`. Les mêmes vérifications sont faites automatiquement par GitHub Actions à chaque pull request.

### 3.4 Procédure de déploiement

1. Le projet Vercel est relié au dépôt GitHub. Chaque pull request reçoit un déploiement d'aperçu, et chaque merge dans `main` est déployé en production.
2. **Avant** le merge d'un changement qui ajoute une migration (`web/prisma/migrations/`), l'appliquer à la base de production : `npx prisma migrate deploy`, avec les variables de la base de production. La compilation sur Vercel n'applique pas les migrations.
3. Dans Stripe (*Developers → Webhooks*), l'endpoint `https://<domaine>/api/webhooks/stripe` doit recevoir ces 5 événements : `checkout.session.completed`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed` et `charge.refunded`. Son secret va dans `STRIPE_WEBHOOK_SECRET` sur Vercel. Sans `charge.refunded`, un remboursement approuvé ne libère jamais la place.
4. Après le déploiement, vérifier dans Stripe que les événements sont livrés avec le code 200.

**Donner le rôle Administrateur.** Aucun écran ne le fait. Il faut ajouter, dans la base (par exemple avec `npx prisma studio`), une ligne `CompteUtilisateurRole` qui relie le compte au rôle `ADMIN`. La personne doit s'être connectée au site au moins une fois.

### 3.5 Passer aux vrais paiements

À faire seulement avec l'accord de Studio Pirouette, et après l'évaluation des facteurs relatifs à la vie privée (section 4.3) :

1. Stripe : passer en mode réel, mettre la clé `sk_live_…` dans `STRIPE_SECRET_KEY` et recréer l'endpoint du webhook en mode réel (étape 3 de la section 3.4), avec son nouveau secret.
2. Stripe, réglages de facturation : activer l'envoi des **reçus par courriel** et des **courriels de paiement échoué**. Régler les nouvelles tentatives de paiement pour que l'abonnement reste **en souffrance** au lieu d'être annulé (*Billing → Revenue recovery → Retries*).
3. Clerk : créer l'instance de production et remplacer les deux clés par `pk_live_…` et `sk_live_…`.
4. Vider les données de démonstration de la base de production avant d'accueillir de vraies familles.
5. Faire un premier vrai paiement de faible montant, puis le rembourser, pour vérifier toute la chaîne.

### 3.6 Exploitation : client Stripe d'un compte anonymisé

Si Stripe est indisponible au moment où un parent supprime ses données, sa fiche client peut rester chez Stripe. Pour les retrouver, lister les comptes où `anonymiseLe` et `stripeCustomerId` sont tous deux remplis. Supprimer ensuite chaque client dans le tableau de bord Stripe, puis remettre `stripeCustomerId` à vide.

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
| Motif d'une demande de remboursement (texte libre) | Permettre à l'administration de traiter la demande | Base de données | Le parent ; l'administration | Avec la commande ; effacé à l'anonymisation (US-16) |

Les données de paiement (carte de crédit) ne passent jamais par l'application : elles sont traitées directement par Stripe. L'application transmet à Stripe le courriel du parent seulement.

**Paiements chez Stripe** : à l'anonymisation, la fiche client Stripe (courriel, cartes enregistrées) est supprimée. Les transactions déjà faites gardent le courriel et le nom du titulaire de la carte saisis au paiement : ce registre est conservé par Stripe pour ses obligations légales, sans lien avec le compte anonymisé.

### 4.2 Qui voit quoi, page par page

| Page | Qui y a accès | Renseignements affichés |
|---|---|---|
| Mon espace client, Mes coordonnées | Le parent connecté, pour son propre compte seulement | Ses coordonnées et son contact en cas d'urgence, ses enfants (prénom, nom, date de naissance) et leurs inscriptions |
| Nos cours, Panier, Confirmation | Le parent connecté | Prénom et nom de ses propres enfants et de lui-même ; son courriel au panier |
| Mes commandes | Le parent connecté, pour ses propres commandes seulement | Ses commandes, paiements, reçus et demandes de remboursement |
| Espace prof (Mes cours) | Un compte avec le rôle Professeur, pour ses propres cours seulement | Prénom et nom des élèves inscrits et payés seulement (ni le nom du compte parent, ni ses coordonnées) |
| Administration : Tableau de bord | Un compte avec le rôle Administrateur | Prénom, nom et courriel des parents dont un versement est en retard, avec le montant dû |
| Administration : Gestion des cours | Un compte avec le rôle Administrateur | Prénom et nom des élèves inscrits (payés ou en attente de paiement) et nom du compte parent |
| Administration : Professeurs | Un compte avec le rôle Administrateur | Prénom, nom et courriel des professeurs |
| Administration : Remboursements | Un compte avec le rôle Administrateur | Prénom et nom de l'élève, prénom, nom et courriel du parent, motif de la demande |

### 4.3 Hébergement hors Québec

La base de données (Neon) est hébergée aux États-Unis (AWS US East), et le service de connexion (Clerk) est aussi hors Québec. Avant toute mise en production avec de vraies familles, Studio Pirouette doit compléter une **évaluation des facteurs relatifs à la vie privée (ÉFVP)**, comme le prévoit la Loi 25.

## 5. Licences

- **Licence du produit** (selon le contrat) : au paiement complet, Studio Pirouette devient propriétaire du code écrit pour ce projet (clause 10). La firme conserve ses outils, ses méthodes et son code générique réutilisable. Le code n'est pas publié sous une licence libre.
- **Dépendances principales et leurs licences :**

| Dépendance | Rôle | Licence |
|---|---|---|
| Next.js 16, React 19 | Application web | MIT |
| Tailwind CSS 4 | Mise en page | MIT |
| Clerk (`@clerk/nextjs`, `@clerk/localizations`) | Connexion et comptes | MIT |
| Stripe (`stripe`) | Paiements | MIT |
| Prisma 7 (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) | Accès à la base de données | Apache-2.0 |
| Zod 4 | Validation des données | MIT |
| dotenv | Variables d'environnement | BSD-2-Clause |
| tsx | Scripts | MIT |
| TypeScript, Vitest, ESLint (outils de développement) | Langage, tests, vérification du code | Apache-2.0, MIT, MIT |

Sur les 668 paquets installés (dépendances indirectes comprises), presque tous sont sous des licences permissives : MIT, Apache-2.0, ISC ou BSD. Les seules exceptions sont des licences à copyleft faible, utilisées sans modification :

- `sharp` (traitement d'images de Next.js), qui embarque libvips sous LGPL-3.0 ;
- `elkjs` (EPL-2.0), dans l'outil de consultation de la base (Prisma Studio) ;
- `lightningcss` et `axe-core` (MPL-2.0), dans les outils de développement seulement.

Ces licences n'imposent rien sur le code de Studio Pirouette tant que ces composants ne sont pas modifiés. Elles sont compatibles avec l'usage prévu (clause 10).

## 6. Limites connues et recommandations

- **Ce que le produit ne fait pas** (hors portée du contrat) :
  - la gestion des allergies et des conditions médicales des élèves ;
  - la gestion avancée des horaires et des disponibilités des professeurs ;
  - la communication automatique avec la clientèle (les seuls courriels sont ceux de Stripe : reçus et paiements échoués) ;
  - le panneau latéral du panier (US4, avenant non signé) ;
  - les rapports de ventes : l'onglet **Rapports** de l'administration est prévu, mais sa page n'est pas développée ;
  - l'annulation en ligne des versements mensuels : le parent passe par le secrétariat, qui fait le remboursement dans Stripe puis l'enregistre dans l'application (section 2.3) ;
  - l'attribution du rôle Administrateur depuis l'interface (section 3.4).
- **Bugs connus non corrigés :**
  - Déplacer un cours vers une autre salle (Administration → Cours → modifier) n'est pas verrouillé contre une modification simultanée de cette salle (#140). Il faudrait que deux administrateurs agissent à la même seconde.
  - De même, un professeur retiré au même moment où un autre administrateur l'assigne à un nouveau cours peut rester assigné à ce cours. Il suffit alors de changer le professeur du cours.
- **Nos recommandations pour une phase 2 :**
  1. Faire l'ÉFVP et passer aux vrais paiements (sections 3.5 et 4.3).
  2. Annuler les versements mensuels en ligne, sur demande approuvée par l'administration.
  3. Développer la page **Rapports** (ventes par cours et par session).
  4. Gérer les administrateurs depuis l'interface.
  5. Ajouter des tests automatisés de bout en bout dans un navigateur. Aujourd'hui, la logique est couverte par des tests automatiques, et les parcours complets sont vérifiés à la main.

### 6.1 Règles de gestion à connaître (administration)

**Modifier la capacité d'une salle** (Administration → Salles → Modifier, #140, RM-01) :

- La nouvelle capacité ne peut pas être inférieure aux inscriptions actives d'un cours **en cours ou à venir** de la salle. Les inscriptions actives sont les inscriptions payées et les réservations en attente de paiement (30 minutes, RM-02). Le message de refus nomme le cours le plus rempli.
- Les cours des **sessions terminées** ne comptent pas et ne sont pas modifiés : leurs inscriptions restent dans l'historique. Le schéma n'a pas de date de fin de session : une session est considérée comme terminée 120 jours après sa date de début (`DUREE_SESSION_JOURS`, la même règle que pour l'anonymisation).
- Si la capacité acceptée est inférieure à celle de cours en cours ou à venir de la salle, la **capacité de ces cours est abaissée automatiquement** à celle de la salle, dans la même opération. La liste des salles l'indique (« La capacité de N cours… a été abaissée »). Cette baisse ne passe jamais sous les inscriptions actives d'un cours, grâce à la règle du premier point.
- La baisse ne se défait pas toute seule : si la salle est agrandie plus tard, il faut remonter la capacité des cours un par un (Administration → Cours).
- Les places libres du catalogue et de l'administration sont mises à jour dès l'enregistrement.
