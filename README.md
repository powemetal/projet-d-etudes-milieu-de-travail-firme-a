# Phoenix Reboot — Projet pour Studio Pirouette

> Dépôt du projet de session du cours **420-946-MA — Projet d'étude sur le milieu de travail** (Collège de Maisonneuve, automne 2026).
> **État actuel : sprint 0.** L'application `web/` est initialisée (Next.js + Prisma). L'authentification (Clerk) et les paiements (Stripe) seront intégrés pendant les prochains sprints.

## 👥 L'équipe

| Nom | Rôle dans la firme | Utilisateur GitHub |
|---|---|---|
| Francis Boisvert | Chargé de compte | [@powemetal](https://github.com/powemetal) |
| Clément Laflamme | Chef de projet | [@clementlaflamme](https://github.com/clementlaflamme) |
| Mathieu Gosselin | Analyste / UX | [@grindy](https://github.com/grindy) |
| Jean-Simon Cyr | Responsable technique | [@jaska28](https://github.com/jaska28) |
| Émile Valade | Responsable conformité | [@Kkiriya](https://github.com/Kkiriya) |

## 🔗 Liens utiles

- **Tableau du projet (GitHub Projects) :** [Tableau](https://github.com/orgs/cmaisonneuve-420-946-a26/projects/2)
- **Canal Teams avec le client :** [Canal](https://teams.microsoft.com/l/chat/19%3Ada668db534be426db1f2b2d3cbb5c49c%40thread.v2/conversations?context=%7B%22contextType%22%3A%22chat%22%7D)
- **Application déployée (Vercel) :** [lien, à partir du sprint 1]

## 🧰 Stack technique


| Besoin | Outil |
|---|---|
| Application web | [Next.js](https://nextjs.org/) 16 (App Router, TypeScript) + [Tailwind CSS](https://tailwindcss.com/) 4 |
| Authentification (parents, professeurs, administration) | [Clerk](https://clerk.com/) |
| Paiements en ligne (versements, rabais multi-enfants) | [Stripe](https://stripe.com/) : aucun numéro de carte n'est stocké chez nous |
| Accès aux données | [Prisma](https://www.prisma.io/) 7 (ORM) |
| Base de données | [Neon](https://neon.tech/) (PostgreSQL hébergé) |
| Hébergement | [Vercel](https://vercel.com/) |

## 📁 Structure du dépôt

```
.github/
  ISSUE_TEMPLATE/          Gabarits de tickets (user story, tâche, bug, demande client)
  pull_request_template.md Gabarit de pull request
docs/
  charte-equipe.md         Charte d'équipe (S1)
  dossier-decouverte.md    Dossier de découverte (J1)
  entrevues/               Comptes rendus des entrevues client
  guide-entrevue.md        Guide d'entrevue
  schema/                  Documentation et diagramme (ERD) de la base de données
  politique-ia.md          Politique d'usage de l'IA de la firme (S10)
  livraison.md             Documentation de livraison (S14)
  retrospectives/          Une page par rétrospective
scripts/
  creer_etiquettes.py      Crée les étiquettes du projet dans le dépôt
web/                       Application Next.js
  prisma/
    schema.prisma          Schéma de la base de données
    seed.ts                Données FICTIVES de départ
  prisma.config.ts         Configuration de Prisma (schéma, migrations, seed)
  src/app/                 Pages et routes de l'application
  .env.exemple             Liste des variables d'environnement (sans valeurs)
CONTRIBUTING.md            Notre façon de travailler : branches, commits, pull requests
```

## ✅ Prérequis

- **Node.js 22 LTS** (vérifier avec `node -v`) et **npm** (fourni avec Node)
- **Git**
- **Python 3** (seulement pour le script d'étiquettes)

## 🚀 Démarrage (sprint 0)

1. **Remplir ce README** (équipe, liens) et la [charte d'équipe](docs/charte-equipe.md).
2. **Créer les étiquettes** du projet (si l'enseignant ne l'a pas déjà fait) :
   ```bash
   python scripts/creer_etiquettes.py --repo cmaisonneuve-420-946-a26/firme-a
   ```
3. **Copier le tableau modèle** GitHub Projects de l'organisation et le lier à ce dépôt.
4. **Saisir les user stories** validées par le client le 2 novembre (inscription, paiement, gestion des cours), une par ticket, avec le gabarit *User story*.
5. **Installer l'application** sur votre poste (voir *Installation* ci-dessous).
6. **Lire le [CONTRIBUTING.md](CONTRIBUTING.md)** : tout le monde travaille de la même façon.

## 📦 Installation

```bash
git clone https://github.com/cmaisonneuve-420-946-a26/firme-a.git
cd firme-a/web
npm install
cp .env.exemple .env            # puis remplir les valeurs (voir ci-dessous)
npx prisma generate             # génère le client Prisma dans src/generated/prisma
npx prisma migrate dev          # crée les tables dans votre base Neon
npx prisma db seed              # insère les données FICTIVES de prisma/seed.ts
```

## 🔐 Variables d'environnement

Les valeurs réelles vont dans `web/.env`, qui n'est **jamais versionné**. Le fichier `web/.env.exemple`, lui, est versionné : il liste les mêmes clés **sans valeurs**. Si vous ajoutez une variable, ajoutez-la aussi dans `.env.exemple`.

| Variable | Service | Où la trouver | Publique ? |
|---|---|---|---|
| `DATABASE_URL` | Neon | Tableau de bord Neon → *Connect* → connexion **avec pooling** | Non |
| `DATABASE_URL_UNPOOLED` | Neon | Même endroit, connexion **sans pooling** (pour les migrations) | Non |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk | Dashboard Clerk → *API Keys* (`pk_test_…` en dev, `pk_live_…` en production) | Oui |
| `CLERK_SECRET_KEY` | Clerk | Dashboard Clerk → *API Keys* (`sk_test_…` ou `sk_live_…`, **même mode** que la clé publique, sinon l'application refuse de démarrer) | Non |
| `STRIPE_SECRET_KEY` | Stripe | Dashboard Stripe → *Developers → API keys* : `sk_test_…` en mode test, `sk_live_…` pour de vrais paiements (seulement après l'accord du client, voir les règles d'or) | Non |
| `STRIPE_WEBHOOK_SECRET` | Stripe | En local : affiché par `stripe listen`; sur Vercel : Dashboard Stripe → *Developers → Webhooks* (`whsec_…`) | Non |

```env
# Base de données (Neon)
DATABASE_URL=
DATABASE_URL_UNPOOLED=

# Authentification (Clerk)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

# Paiements (Stripe : sk_test_ en test, sk_live_ en production)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

> ⚠️ Les variables préfixées `NEXT_PUBLIC_` sont visibles dans le navigateur. **Ne jamais** y mettre une clé secrète.
> Sur Vercel, les mêmes variables se configurent dans *Project Settings → Environment Variables*.
>
> Les variables sont validées avec Zod dans `web/src/lib/env.ts` : l'application échoue avec un message clair si l'une d'elles manque.

## ▶️ Lancement

Depuis le dossier `web/` :

| Commande | Rôle |
|---|---|
| `npm run dev` | Lance le serveur de développement sur <http://localhost:3000> |
| `npm run build` | Compile l'application pour la production |
| `npm run start` | Lance la version compilée (après `npm run build`) |
| `npm run lint` | Vérifie le code avec ESLint |
| `npm test` | Lance les tests Vitest (calculs en cents, règles métier, configuration) |
| `npx prisma migrate dev` | Applique les changements de `schema.prisma` à votre base |
| `npx prisma db seed` | Réinitialise les données fictives |
| `npx prisma studio` | Ouvre une interface pour consulter la base de données |

### Dépannage : la page `/cours` affiche une erreur ou aucun cours

1. `web/.env` existe (copié depuis `web/.env.exemple`) et `DATABASE_URL` pointe vers une base accessible.
2. Les clés Clerk de **développement** (`pk_test_…`, `sk_test_…`) sont renseignées, puis le serveur a été redémarré.
3. Les tables existent : `npx prisma migrate dev` (nécessite `DATABASE_URL_UNPOOLED`).
4. Des cours existent : `npx prisma db seed`. Sans données, la page affiche « Aucun cours disponible pour le moment. »
5. Si la base est injoignable ou non migrée, la page affiche « Impossible de charger les cours » et l'erreur détaillée apparaît dans le terminal de `npm run dev`.

**Erreur `P3018` / `42601` « syntax error at or near "\ufeff" »** : un `migration.sql` commence par un BOM UTF-8 (typiquement créé par une redirection PowerShell `>`). Réécrivez-le en UTF-8 **sans BOM**. Le `.gitattributes` force LF, et l'historique ne contient maintenant qu'**une seule** migration `init`.

**Seed : `Cannot read properties of undefined (reading 'deleteMany')`** : le client Prisma généré (`src/generated/prisma`, non versionné) est périmé par rapport à `schema.prisma`. Lancez `npx prisma generate` (fait automatiquement par `npm install` via `postinstall`), puis `npx prisma db seed`. Après chaque `git pull` qui modifie le schéma, relancez `npx prisma generate`.

**Base déjà migrée avec d'anciennes migrations** (`20261113174036_init`, `20261113214915_init`) : elles ont été supprimées au profit de `20261126000000_init`. Utilisez une base vide, ou `npx prisma migrate reset` (efface les données), puis `npx prisma db seed`.

Pour les paiements, utilisez uniquement les [cartes de test Stripe](https://docs.stripe.com/testing), par exemple `4242 4242 4242 4242`.

### Paiements Stripe en local (webhooks)

Les inscriptions ne sont confirmées qu'à la réception du webhook signé `checkout.session.completed` (RM-12). En local, Stripe ne peut pas joindre `localhost` : la [Stripe CLI](https://docs.stripe.com/stripe-cli) relaie les événements.

1. `stripe login` (une seule fois), puis dans un second terminal :
   `stripe listen --events checkout.session.completed,checkout.session.expired,invoice.paid,invoice.payment_failed,charge.refunded --forward-to localhost:3000/api/webhooks/stripe`
   (la Stripe CLI 1.55 et plus exige `--events`; ajouter les événements des versements et remboursements quand ils seront gérés)
2. Copier le secret affiché (`whsec_…`) dans `STRIPE_WEBHOOK_SECRET` de `web/.env`, puis redémarrer `npm run dev`. Ce secret est propre à la CLI : il diffère de celui de l'endpoint configuré sur Vercel.
3. Scénarios à vérifier :

| Scénario | Comment | Résultat attendu |
|---|---|---|
| Paiement réussi | Carte `4242 4242 4242 4242` | Page `/confirmation`, commande `PAYEE`, inscriptions `CONFIRMEE`, un `Paiement` `PAYE` |
| Carte refusée | Carte `4000 0000 0000 9995` | Message d'erreur sur Stripe; au retour, le panier propose de reprendre le paiement, rien n'est payé |
| Session expirée | `stripe checkout sessions expire cs_test_…` (id dans `Commande.stripeCheckoutSessionId`) | Commande et inscriptions `ANNULEE`, places libérées |
| Événement en double | `stripe events resend evt_…` (id affiché par `stripe listen`) | Réponse `{"resultat":"doublon"}`, aucune modification |
| 3 versements mensuels | Panier d'au moins 500 $ après rabais, choisir « 3 versements mensuels », carte `4242 4242 4242 4242` | Page `/confirmation` avec l'échéancier, commande `EN_COURS_VERSEMENTS`, 3 `Paiement` (le 1er `PAYE`), abonnement Stripe converti en échéancier |
| Versements sur 3 mois et versement refusé | `npx tsx scripts/test-versements-horloge.ts` (horloges de test Stripe, aucune donnée en base) | 3 factures payées (dernière ajustée au cent), abonnement arrêté; 2e versement refusé : abonnement en souffrance, **pas annulé** après les nouvelles tentatives (sinon, régler *Billing → Revenue recovery → Retries* pour laisser l'abonnement en souffrance) |
| Signature invalide | `curl -X POST localhost:3000/api/webhooks/stripe -H "stripe-signature: t=1,v1=faux" -d "{}"` | HTTP 400, aucune modification |

Sur Vercel, l'endpoint `https://<domaine>/api/webhooks/stripe` se crée dans le Dashboard Stripe (*Developers → Webhooks*) avec les événements `checkout.session.completed`, `checkout.session.expired`, `invoice.paid`, `invoice.payment_failed` et `charge.refunded` (remboursements, #78); son secret va dans `STRIPE_WEBHOOK_SECRET` de Vercel.

## ⚖️ Règles d'or

- **Aucune donnée réelle.** Uniquement des données fictives, même en test (Loi 25).
- **Aucun secret dans le dépôt.** Clés, mots de passe et chaînes de connexion vont dans `web/.env`, qui n'est jamais versionné.
- **Stripe en mode test seulement** tant que le client n'a pas approuvé la mise en production.
- **Aucune fusion dans `main` sans pull request révisée** par un coéquipier.
- **Tout est un ticket**, y compris les tâches non techniques : entrevue, mandat, contrat, présentation.
- **Le client ne voit pas GitHub.** Ses demandes arrivent dans Teams, et c'est la firme qui les traduit en tickets avec l'étiquette `demande-client`.
- **Licence :** la propriété intellectuelle du code est déterminée par le **contrat** signé avec le client. Ajoutez le fichier `LICENSE` approprié une fois le contrat signé.
