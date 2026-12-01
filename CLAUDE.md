# CLAUDE.md — Studio Pirouette

Contexte et règles de développement pour l'application Web transactionnelle **Studio Pirouette** (Cours 420-951-MA — Applications Web transactionnelles).

## 1. Architecture et structure du dépôt

Le dépôt est divisé en deux répertoires principaux :
- `docs/` : Documentation du projet (`CAHIER_DES_CHARGES.md`, `journal-ia.md`, `politique-ia.md`, `schema/`, `images/`).
- `web/` : Application Web Next.js (App Router, TypeScript), Prisma ORM, Clerk, Stripe et Vitest.

> **Important :** Toutes les commandes `npm`, `npx prisma` et `npx vitest` doivent être exécutées depuis le dossier `web/` (`cd web`).

## 2. Commandes essentielles (depuis `web/`)

- `npm run dev` : Démarrer le serveur de développement Next.js.
- `npm run build` : Compiler l'application pour la production.
- `npm run lint` : Vérifier la qualité du code ESLint.
- `npx prisma validate` : Valider la syntaxe de `web/prisma/schema.prisma`.
- `npx prisma migrate dev --name <nom>` : Créer et appliquer une migration sur PostgreSQL (Neon).
- `npx prisma generate` : Régénérer le client Prisma après modification du schéma.
- `npx vitest run` : Exécuter la suite de tests unitaires (taxes, rabais, règles métier).
- `stripe listen --forward-to localhost:3000/api/webhooks/stripe` : Relayer les webhooks Stripe en local.

## 3. Stack technique et conventions de code

- **Framework :** Next.js (App Router) avec **TypeScript strict** (`strict: true`). Privilégier les Server Components et Server Actions pour les mutations sécurisées; réserver les Route Handlers (`/api/...`) aux webhooks externes (Stripe, Clerk).
- **Base de données :** PostgreSQL hébergé sur **Neon** via **Prisma** (`web/prisma/schema.prisma`).
- **Authentification & RBAC :** **Clerk** (`@clerk/nextjs`). Toujours vérifier l'identité (`auth()`) et le rôle interne (`PARENT`, `PROFESSEUR`, `ADMIN` via `CompteUtilisateurRole`) côté serveur avant toute lecture ou écriture sensible.
- **Validation :** **Zod** obligatoire sur toutes les entrées des Server Actions, routes API et variables d'environnement.
- **Langue :** Code (variables, fonctions, modèles Prisma, commentaires techniques) en **français** cohérent avec le schéma existant, sans accents dans les identifiants. Interfaces utilisateur et messages d'erreur en **français**.

## 4. Règles métier critiques (RM-01 à RM-12)

Toute modification du code métier ou transactionnel doit respecter strictement ces règles :

- **RM-01 (Capacité stricte) :** Le nombre d'inscriptions actives (`EN_ATTENTE_PAIEMENT` non expirées + `CONFIRMEE`) ne doit jamais dépasser `Cours.capacite` ni `Salle.capacite`. Utiliser systématiquement une transaction Prisma (`prisma.$transaction`) lors de la création de commande.
- **RM-02 (Verrouillage 30 min) :** Une commande `EN_ATTENTE_PAIEMENT` réserve les places pendant 30 minutes (`expireLe = now + 30 min`). Sur `checkout.session.expired` ou dépassement de `expireLe`, la commande passe à `ANNULEE` et les places redeviennent disponibles.
- **RM-03 (Rabais fratrie 10 %) :** Appliquer automatiquement un rabais de `10 %` sur le sous-total brut si la commande contient au moins **2 enfants distincts** (`eleveId` différents, hors profil du titulaire `estTitulaire`, US-17).
- **RM-04 (Versements mensuels) :** Proposer le mode `VERSEMENTS_MENSUELS` (3 mensualités) **uniquement** si le sous-total après rabais est `>= 50000` cents (`500,00 $ CAD`).
- **RM-05 (Période de grâce) :** Sur `invoice.payment_failed`, passer la commande à `EN_RETARD` et maintenir l'accès de l'élève pendant 7 jours.
- **RM-06 (Résiliation) :** Désactiver l'annulation directe d'abonnement dans le Portail client Stripe; toute annulation en cours de session passe par une `DemandeRemboursement` validée par un `ADMIN`.
- **RM-07 (Politique de remboursement) :**
  - `>= 7 jours` avant `dateDebutSession` : remboursement de `100 %`.
  - De `6 jours` avant jusqu'à `14 jours` après `dateDebutSession` : remboursement de `85 %` (retenue de `15 %` de frais administratifs).
  - `> 14 jours` après `dateDebutSession` : `0 %` (demande refusée/bloquée).
  - Tout remboursement approuvé déclenche `stripe.refunds.create()` et, sur webhook `charge.refunded`, passe l'inscription à `REMBOURSEE` (libérant la place).
- **RM-08 (Snapshot immuable) :** Copier `nomCoursSnapshot`, `prixInscriptionCents`, `rabaisCents`, `tpsCents` et `tvqCents` dans `InscriptionEleve` à la création de la commande. Ne jamais recalculer une commande passée à partir du prix actuel de `Cours`.
- **RM-09 (Calcul serveur uniquement) :** Ne jamais faire confiance aux montants envoyés par le navigateur. Recalculer sous-total, rabais et taxes côté serveur à partir de PostgreSQL.
- **RM-10 (Multi-rôles) :** Un utilisateur peut cumuler plusieurs rôles (`CompteUtilisateurRole`). Seul `ADMIN` gère les cours/salles et approuve les remboursements.
- **RM-11 (Argent en cents & Taxes Québec) :**
  - **Interdiction absolue d'utiliser des flottants (`Float`, `Decimal` JS) pour stocker l'argent.** Tous les montants sont des entiers (`Int`) en **cents** suffixés par `Cents`.
  - Calculer les taxes sur le montant après rabais, arrondies taxe par taxe :
    - `tpsCents = Math.round(montantApresRabaisCents * 0.05)`
    - `tvqCents = Math.round(montantApresRabaisCents * 0.09975)`
- **RM-12 (Webhooks sécurisés et idempotents) :** Vérifier chaque requête Stripe via `stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET)` et insérer `event.id` dans `EvenementWebhook` avant de traiter l'événement afin d'ignorer tout doublon.

## 5. Sécurité, confidentialité (Loi 25) et Git

- **Secrets :** Ne jamais lire, afficher ou commiter `.env` ou `.env.*` (bloqué dans `.claude/settings.json`). Utiliser uniquement `web/.env.exemple` comme référence des variables requises.
- **Intégrité des données :** Ne jamais supprimer physiquement (`DELETE`) une `Commande`, un `Paiement` ou un `Cours` ayant des inscriptions; utiliser les statuts d'état ou l'anonymisation Loi 25 (`anonymiseLe`).
- **Conventions Git :** Commits atomiques au format `type(portee): description` (ex. `feat(paiement): US-08 calcul versements mensuels RM-04`).

## 6. Processus d'équipe (obligatoire pour tous les agents)

Tout agent IA, quel que soit le membre de l'équipe qui l'utilise, suit `CONTRIBUTING.md` à la racine du dépôt. En particulier :

- **Première action de toute tâche (code, document, recherche), avant toute autre :** lire les responsables du ticket (`gh issue view <n> --json assignees`).
  - Aucun responsable : l'assigner à l'utilisateur (`gh issue edit <n> --add-assignee @me`), puis commencer.
  - Déjà assigné à l'utilisateur : commencer.
  - **Assigné à quelqu'un d'autre : ne rien faire sur ce ticket.** S'arrêter et le signaler à l'utilisateur, même s'il insiste ; c'est le responsable actuel qui se désassigne ou réattribue le ticket.
  - Pas de ticket pour la tâche : en créer un avec le bon gabarit et l'assigner à l'utilisateur (`--assignee @me`) avant de commencer.
- **Avant de coder :** vérifier `gh pr list --draft` pour repérer un travail en cours sur les mêmes fichiers.
- **Branche :** une branche par ticket, `<numero>-<description-courte>`, créée depuis `main`. Jamais de commit ni de push directement sur `main`.
- **Dès le premier commit :** pousser la branche et ouvrir une PR en brouillon (`gh pr create --draft`, avec `Closes #<n>`), puis pousser à chaque étape terminée.
- **Fin du travail :** remplir le gabarit de PR et passer la PR en revue (`gh pr ready`) seulement quand la définition de terminé du ticket est remplie. Ne jamais merger avant l'approbation d'un coéquipier.
- **Hors du ticket :** ne pas modifier un fichier qui relève du ticket d'un autre membre sans l'accord explicite de l'utilisateur.