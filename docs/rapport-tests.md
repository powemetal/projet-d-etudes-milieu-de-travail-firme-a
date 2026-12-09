# Rapport de tests et audit de sécurité (#38)

Studio Pirouette, version du **9 décembre 2026**. Rédigé avec Claude Code (voir `docs/journal-ia.md`) et à compléter par @powemetal pour les vérifications dans le navigateur.

## Portée

| Code vérifié | Version |
|---|---|
| `main` | `8374027` (merge de la PR #46) : contient US-11 (#44), US-12 (#45), les correctifs d'anonymisation #134 à #136 (#46) et les tests des critères 1 et 2 (#52) |

Les renvois `fichier:ligne` de ce rapport correspondent à cette version.

Méthode retenue pour les tests de bout en bout : pas d'outil automatisé (Playwright n'est pas dans la stack). La logique est couverte par **Vitest**. Le parcours complet est décrit en **tests manuels** à faire dans le navigateur, sur la base de dev et avec Stripe en mode test.

Résultats automatiques sur `main` (9 déc.) :

| Commande (depuis `web/`) | Résultat |
|---|---|
| `npx vitest run` | 306 tests (34 fichiers), tous réussis |
| `npx tsc --noEmit` | OK |
| `npm run lint` | 0 erreur |
| `npm run build` | OK |

Légende des résultats : ✅ vérifié par un test automatique ou par la lecture du code · 🔎 à vérifier dans le navigateur (étapes fournies) · ⏳ dépend d'un travail en cours.

## 1. Critères d'acceptation du cahier (§ 4.2)

| # | Critère | Comment vérifier | Résultat | Preuve |
|---|---|---|---|---|
| 1 | US-04 : cours complet, message « Ce cours est complet » | Test manuel : dans Prisma Studio, mettre `capacite` d'un cours au nombre d'inscriptions confirmées, puis essayer de l'ajouter au panier dans `/cours`. | ✅ code · 🔎 | `lib/panier.serveur.ts:152` lance `MESSAGE_COURS_COMPLET` (`:10`) dans une transaction avec verrou (`:51`). Places : `places.test.ts` (6 tests). Message : `lib/panier.serveur.test.ts:107` à `:128` (0 place, 1 place, place prise par un autre élève du même panier; ajouté par #52, voir B-06). |
| 2 | US-04 : deux parents, dernière place | Test manuel : 2 navigateurs (dont un en navigation privée), 2 comptes, un cours avec 1 place, cliquer « Payer » presque en même temps. | ✅ code · 🔎 | `lib/panier.serveur.ts:51` verrouille les lignes `Cours` (`FOR UPDATE`, triées par `coursId`) puis recompte; `:307` lance « Dernière place tout juste réservée ». Tests : `lib/panier.serveur.test.ts:130` à `:190` (#52), dont « 0 place (l'autre parent a payé avant) » (`:169`) et le verrou lu avant les places (`:186`). Le second parent reste sur le panier avec le message : il n'est **pas** redirigé vers Stripe, et c'est le bon comportement (voir B-07 sur le libellé du critère). |
| 3 | US-05 : rabais fratrie 10 % (300 $ + 300 $ → 60 $) | Automatique | ✅ | `lib/facture.test.ts:7` (« critère 3 »), plus `:77` à `:182` (RM-03 : titulaire, adultes). |
| 4 | US-05 : même enfant, 0 $ de rabais | Automatique | ✅ | `lib/facture.test.ts:19` (« critère 4 ») et `:97`. |
| 5 | US-07 : carte refusée `4000 0000 0000 9995` | Test manuel : payer avec cette carte. Stripe affiche le refus sur sa page. Cliquer sur la flèche de retour : `/panier?paiement=annule` affiche le message et la commande reste `EN_ATTENTE_PAIEMENT` (Prisma Studio) jusqu'à `expireLe`. | 🔎 | `cancel_url` : `lib/paiement.serveur.ts` (`/panier?paiement=annule`), message : `app/panier/page.tsx:33`. Aucun passage à `PAYEE` sans `checkout.session.completed` signé. |
| 6 | US-07 : webhook reçu deux fois | Automatique, et test manuel : `stripe events resend <evt_…>` | ✅ | `lib/webhook-stripe.serveur.test.ts:194` (« ignore le même événement reçu deux fois ») et `:338`. `EvenementWebhook` est inséré en premier (`createMany`, `skipDuplicates`, `lib/webhook-stripe.serveur.ts:24`). Le reçu est envoyé par Stripe une seule fois par paiement, pas par webhook. |
| 7 | US-08 : 499,99 $, versements masqués | Automatique, et test manuel : panier à 499,99 $ après rabais | ✅ · 🔎 | `lib/versements.test.ts:10` (49 999 ¢ refusé) et `:14` (50 000 ¢ accepté), `:19` (après rabais). L'option n'est affichée que si `versementsAdmissibles` (`app/panier/PanneauPanier.tsx:38`). |
| 8 | US-09 : échec du versement 2 | Automatique, et test manuel : `stripe trigger invoice.payment_failed` sur un abonnement de test | ✅ · 🔎 | `lib/webhook-stripe.serveur.test.ts:374` (`ECHOUE`, `EN_RETARD`, inscriptions gardées), `lib/retards.test.ts:20` (grâce de 7 jours). Courriel : envoyé **par Stripe** (`lib/webhook-stripe.serveur.ts:337`), à confirmer dans le tableau de bord Stripe (voir B-05). |
| 9 | US-11/US-12 : remboursement à 100 % et place libérée | Demande du parent, approbation admin dans `/admin/remboursements`, puis webhook `charge.refunded` | ✅ | Montant 100 % : `lib/remboursement.test.ts` (jour −7). Approbation, `stripe.refunds.create` et passage à `REMBOURSEE` : `lib/remboursement-admin.serveur.test.ts` (`approuverDemande`, `refuserDemande`, `marquerDemandeRemboursee` ; 16 tests dans le fichier) et `lib/webhook-stripe.serveur.test.ts:410` (« charge.refunded (#78) »). Test manuel de @powemetal le 8 déc. sur la base de dev, confirmé dans la base : demande 6 (CMD-2026-0052) approuvée → `charge.refunded` [200] → demande, inscription et commande `REMBOURSEE`, avec `stripeRefundId` rempli ; demande 7 (CMD-2026-0053) refusée → `REFUSEE`, inscription toujours `CONFIRMEE`. |
| 10 | US-11 : plus de 14 jours, message exact | Automatique, et test manuel : un cours dont `dateDebutSession` est 15 jours avant aujourd'hui | ✅ · 🔎 | `lib/remboursement.test.ts` (jours +14 et +15, 23 h 30 à Montréal), `lib/demande-remboursement.serveur.test.ts:107` (refus serveur au jour +15, message exact `MESSAGE_DELAI_DEPASSE`). |
| 11 | US-16 : anonymisation | Automatique, et test manuel : compte sans commande active, `/espace-client/supprimer-donnees`, taper `SUPPRIMER`, vérifier dans Prisma Studio | ✅ · 🔎 | `lib/anonymisation.serveur.test.ts` (verrou, valeurs neutres, `anonymiseLe`, refus si versements en cours) ; champs neutralisés : `lib/anonymisation.ts:85` à `:90` (courriel, téléphone, contact d'urgence). Les commandes restent : aucune suppression dans `anonymiserCompte`. Motif des demandes de remboursement neutralisé (#135, `lib/anonymisation.serveur.ts:162`). Correctifs #134 à #136 fusionnés (#46); #134 reste à tester à la main (test manuel 7). |

## 2. Critères des user stories du contrat

### US1 (#23) : inscription

| Critère | Comment vérifier | Résultat | Preuve |
|---|---|---|---|
| Place disponible : le cours est ajouté au panier en attente | Test manuel : `/cours`, choisir l'élève, « Ajouter au panier » | ✅ code · 🔎 | `lib/panier.serveur.ts:116` (élève filtré par `compteId`, `:127`). L'article est `EN_ATTENTE_PAIEMENT` dans une commande `PANIER`; la place n'est réservée qu'au passage à la caisse (RM-02, `places.test.ts:77`). |
| Cours complet : message | Voir le critère 1 du cahier | ✅ code · 🔎 | `lib/panier.serveur.ts:152` |
| Profils réutilisés sans ressaisie | Test manuel : 2 profils dans « Mes élèves », puis les choisir dans la liste « Personne à inscrire » de `/cours` | ✅ · 🔎 | `app/cours/selection-eleve.test.ts`; profils créés une fois (`app/espace-client/eleves/actions.ts:30`). |

### US2 (#24) : paiement

| Critère | Comment vérifier | Résultat | Preuve |
|---|---|---|---|
| Paiement valide : confirmation et reçu par courriel | Test manuel : carte `4242 4242 4242 4242`, page `/confirmation`, courriel Stripe (reçus activés en mode test) | ✅ code · 🔎 | `app/confirmation/page.tsx:32` (commande lue par `compteId` + `session_id`); reçu envoyé par Stripe, lien « Voir le reçu » dans « Mes commandes » (#74). |
| Paiement refusé : message et panier accessible | Voir le critère 5 du cahier | 🔎 | `/panier?paiement=annule` |
| Plus d'un enfant : rabais de 10 % | Voir les critères 3 et 4 | ✅ | `lib/facture.test.ts` |
| Plus de 500 $ : versements proposés | Voir le critère 7 | ✅ · 🔎 | `lib/versements.test.ts` |

### US3 (#25) : gestion des cours

| Critère | Comment vérifier | Résultat | Preuve |
|---|---|---|---|
| L'admin crée un cours, visible au catalogue | Test manuel : `/admin/cours/nouveau`, puis `/cours` | ✅ · 🔎 | `app/admin/cours/actions.ts:50` (`exigerAdmin`, Zod `schemaCours`, capacité ≤ salle), `revalidatePath("/cours")` (`:14`); `lib/validation/cours` testé. Ticket fermé après recette. |
| Modification prise en compte en temps réel | Test manuel : modifier le prix, recharger `/cours` | ✅ · 🔎 | `app/admin/cours/actions.ts:63` et `:75`; capacité jamais sous les inscriptions actives (`:31` à `:38`). |

## 3. Audit des exigences non fonctionnelles

### ENF-01 : aucune donnée de carte chez nous (PCI SAQ A) ✅

- Le paiement passe par **Stripe Checkout hébergé** : `stripe().checkout.sessions.create(...)` puis redirection vers `session.url` (`lib/paiement.serveur.ts`). Pas de Stripe Elements ni de `@stripe/stripe-js` (`web/package.json` ne contient que `stripe` côté serveur).
- Aucun champ de carte dans l'application : les seuls `<input>` du panier sont les boutons radio `modePaiement` (`app/panier/PanneauPanier.tsx`).
- Le changement de carte passe par le **portail client Stripe** (`lib/portail.serveur.ts:15`).
- La base ne contient que des identifiants Stripe (`stripeCustomerId`, `stripeCheckoutSessionId`, `stripePaymentIntentId`, `stripeInvoiceId`), jamais de numéro, de CVC ni de date d'expiration (`prisma/schema.prisma`).

### ENF-02 : webhook signé et aucun secret dans Git ✅

- `app/api/webhooks/stripe/route.ts:13` à `:22` : une requête sans en-tête `stripe-signature` ou avec une signature invalide reçoit une réponse **400** avant tout traitement (`constructEvent(corps, signature, env.STRIPE_WEBHOOK_SECRET)`, corps brut lu avec `requete.text()`).
- Idempotence (RM-12) : `lib/webhook-stripe.serveur.ts:24`, dans la même transaction que le traitement.
- Secrets : `.env` est ignoré (`.gitignore:10`, `web/.gitignore:37`; seul `web/.env.exemple` est versionné, avec des valeurs d'exemple). Recherche dans **tout l'historique** (`git log --all -G`) de clés complètes `sk_test_`/`sk_live_` (20 caractères ou plus), `whsec_`, clés Resend `re_…` et URL PostgreSQL avec mot de passe : **aucun secret réel**. Le seul résultat est le commit `c6fb4c0` (CI, #111), qui contient des valeurs factices pour une base PostgreSQL locale jetable : `postgresql://ci:ci@localhost:5432/ci` et `sk_test_factice_pour_la_ci`. Les seules occurrences de `sk_test_` et de `whsec_` sont des préfixes dans la validation de `lib/env.ts` et dans la documentation. La seule mention de `neon.tech` est un lien dans `README.md`.

### ENF-03 : identité et rôle vérifiés côté serveur ✅ (une remarque)

Seuls les fichiers `"use server"` de `app/` exposent des actions au navigateur. Aucun fichier de `lib/` n'a `"use server"`. Les fonctions de `lib/*.serveur.ts` ne sont donc appelables que par ces actions et par les pages serveur.

| Action ou route | Fichier:ligne | Identité et rôle | Filtre des données |
|---|---|---|---|
| `creerCours` | `app/admin/cours/actions.ts:50` | `exigerAdmin()` `:54` | admin : tout |
| `modifierCours` | `app/admin/cours/actions.ts:63` | `exigerAdmin()` `:68` | admin : tout |
| `supprimerCours` | `app/admin/cours/actions.ts:80` | `exigerAdmin()` `:81` | refus si inscriptions (`:82`) |
| `nommerProfesseur` | `app/admin/professeurs/actions.ts:9` | `exigerAdmin()` `:13` | admin : tout |
| `retirerProfesseur` | `app/admin/professeurs/actions.ts:42` | `exigerAdmin()` `:45` | refus si cours (`:51`) |
| `creerSalle` | `app/admin/salles/actions.ts:10` | `exigerAdmin()` `:14` | admin : tout |
| `modifierSalle` | `app/admin/salles/actions.ts:23` | `exigerAdmin()` `:28` | admin : tout (voir B-01) |
| `supprimerSalle` | `app/admin/salles/actions.ts:40` | `exigerAdmin()` `:43` | refus si cours (`:44`) |
| `approuver` (remboursement) | `app/admin/remboursements/actions.ts:16` | `exigerAdmin()` `:19` | id validé par Zod (`schemaDemandeId`, `:20`); passage `DEMANDEE → APPROUVEE` atomique sous verrou de l'inscription, remboursement Stripe du montant enregistré avec clé d'idempotence (`lib/remboursement-admin.serveur.ts`, `approuverDemande`) |
| `refuser` (remboursement) | `app/admin/remboursements/actions.ts:27` | `exigerAdmin()` `:30` | id validé par Zod (`:31`); `updateMany` conditionnel sur `DEMANDEE` (`refuserDemande`) |
| `ouvrirRecu` | `app/espace-client/commandes/actions.ts:17` | `exigerClient()` `:18` | `paiement` filtré par `commande.compteId` (`lib/commande.serveur.ts`, `adresseRecu`) |
| `gererCarte` | `app/espace-client/commandes/actions.ts:33` | `exigerClient()` `:34` | client Stripe du compte (`lib/portail.serveur.ts:43`) |
| `soumettreDemandeRemboursement` | `app/espace-client/commandes/actions.ts:52` | `exigerClient()` `:56` | inscription filtrée par `commande.compteId`, verrou `FOR UPDATE OF i` avec jointure sur le compte (`lib/demande-remboursement.serveur.ts`); test IDOR |
| `enregistrerProfil` | `app/espace-client/coordonnees/actions.ts:11` | `obtenirCompteCourant()` `:15` (identité seulement) | `where: { compteId }` (`:34`, `:38`) |
| `ajouterEleve` | `app/espace-client/eleves/actions.ts:30` | `exigerClient()` (via `exigerCompteId`, `:26`) `:34` | `compteId` du compte connecté (`:40`) |
| `ajouterTitulaire` | `app/espace-client/eleves/actions.ts:49` | idem `:53` | verrou du compte `:59` |
| `modifierEleve` | `app/espace-client/eleves/actions.ts:87` | idem `:92` | `findFirst`/`updateMany` `{ eleveId, compteId }` (`:95`, `:108`), id validé par Zod (`:93`) |
| `supprimerEleve` | `app/espace-client/eleves/actions.ts:118` | idem `:119` | `{ eleveId, compteId }` (`:122`, `:131`) |
| `demanderAnonymisation` | `app/espace-client/supprimer-donnees/actions.ts:11` | `obtenirCompteCourant()` `:15` (identité seulement) | `compteId`/`clerkId` de la session |
| `ajouterAuPanier` | `app/panier/actions.ts:50` | `exigerClient()` `:54` | élève filtré par `compteId` (`lib/panier.serveur.ts:127`); test « refuse le profil titulaire d'un autre compte » (`lib/panier.serveur.test.ts:98`) |
| `retirerDuPanier` | `app/panier/actions.ts:67` | `exigerClient()` `:68` | `commande: { compteId, statut: "PANIER" }` (`lib/panier.serveur.ts:178`) |
| `passerALaCaisse` | `app/panier/actions.ts:84` | `exigerClient()` `:85` | panier du compte (`lib/panier.serveur.ts:277`), montants recalculés (RM-09) |
| `reprendrePaiement` | `app/panier/actions.ts:110` | `exigerClient()` `:111` | `compteId` (`lib/paiement.serveur.ts:142`) |
| `POST /api/webhooks/stripe` | `app/api/webhooks/stripe/route.ts:12` | Pas de session Clerk (appel de Stripe) : la **signature** tient lieu d'authentification (`:19`) | objets retrouvés par identifiants Stripe |

Ces 23 actions couvrent les 9 fichiers `"use server"` de `app/`, plus la route du webhook.

Pages serveur qui lisent des données :
- **Admin :** chaque page qui lit des données appelle `exigerAdmin()` elle-même, parce que le layout n'est pas réexécuté à chaque navigation et ne suffit donc pas (#133) : `app/admin/page.tsx:14`, `cours/page.tsx:12`, `cours/nouveau/page.tsx:13`, `cours/[id]/page.tsx:16`, `salles/page.tsx:12`, `professeurs/page.tsx:12`, `remboursements/page.tsx:20`. Le layout (`app/admin/layout.tsx:12`) le fait aussi. `app/admin/rapports/page.tsx` est encore un gabarit sans données et n'appelle pas `exigerAdmin()` : la page devra le faire quand elle sera développée.
- **Autres :** `app/prof/layout.tsx:6` et `app/prof/page.tsx:11` (`exigerRole("PROFESSEUR")`, cours filtrés par le `professeurId` du compte, élèves `CONFIRMEE` seulement, sans nom du parent, `lib/gestion-cours.serveur.ts:35`), `app/confirmation/page.tsx:25` et `:32`, `app/espace-client/page.tsx:18` et `:30`, `app/espace-client/commandes/page.tsx` (`listerCommandesDuCompte(compte.compteId)`). En plus, `proxy.ts` exige une session Clerk sur `/compte`, `/espace-client`, `/panier`, `/confirmation`, `/admin` et `/prof`.

**Remarque :** `enregistrerProfil` et `demanderAnonymisation` vérifient l'identité mais pas de rôle. C'est voulu : ils ne touchent qu'au compte connecté, et tout compte a au moins le rôle `PARENT` (créé à la première connexion, `lib/compte.serveur.ts`). C'est quand même à noter, parce qu'ENF-03 demande le rôle « avant toute lecture ou écriture ».

### ENF-04 : performance ⏳ à mesurer sur la version déployée

Méthode proposée (à faire par @powemetal sur l'aperçu Vercel, base de dev) :

1. **Catalogue et panier (< 1,5 s, p95)** : Chrome, onglet Network, cache désactivé, profil « Fast 4G ». Charger 20 fois `/cours` et 20 fois `/panier` (connecté, 3 articles). Noter le temps « Finish » ou le LCP (onglet Performance), puis prendre la 19ᵉ valeur sur 20 (p95). Possible aussi : `npx lighthouse <url>/cours --only-categories=performance` (LCP).
2. **Webhook (< 3 s)** : dans le tableau de bord Stripe (mode test), Développeurs › Webhooks › l'endpoint Vercel : colonne « Durée de réponse » des 20 derniers événements. Possible aussi : les journaux Vercel (durée de la fonction `/api/webhooks/stripe`).
3. Noter les valeurs dans ce rapport (tableau : page, p95 mesuré, cible, résultat).

| Mesure | Cible | p95 mesuré | Résultat |
|---|---|---|---|
| `/cours` | < 1,5 s | à mesurer | |
| `/panier` | < 1,5 s | à mesurer | |
| `/api/webhooks/stripe` | < 3 s | à mesurer | |

### ENF-05 : données limitées au strict nécessaire ✅

- Parent : prénom, nom, courriel, téléphone facultatif, contact d'urgence facultatif (`prisma/schema.prisma`, `CompteUtilisateur`). Aucune adresse postale chez nous : l'adresse de facturation éventuelle reste chez Stripe.
- Élève : prénom, nom, date de naissance (enfants seulement; absente pour le titulaire, US-17), `consentementLe`. Case de consentement obligatoire à la création (`lib/validation/eleve.ts:28` à `:30`).
- Effacement : anonymisation (US-16) avec commandes conservées. Le motif d'une demande de remboursement (texte libre) est neutralisé (#135, `lib/anonymisation.serveur.ts:162`). Le client Stripe est supprimé après la transaction; s'il échoue, il reste à purger à la main (B-14).
- Hors code : ÉFVP à faire par l'école avant une vraie mise en production (Neon, région US East).

## 4. Bogues et risques trouvés

Rien n'a été ouvert pendant l'audit. Avec l'accord de @powemetal, Claude Code a ensuite ouvert les tickets indiqués dans la colonne ID. B-12 à B-14 viennent des revues des PR #45 et #46 (9 déc.).

| ID | Constat | Gravité | Piste |
|---|---|---|---|
| B-01 (#140) | `modifierSalle` (`app/admin/salles/actions.ts:23`) accepte une capacité de salle plus petite que celle des cours de la salle, ou que leurs inscriptions actives. Les nouvelles inscriptions restent bloquées (capacité effective = min, `lib/places.ts:16`), mais les inscriptions déjà confirmées dépassent alors `Salle.capacite`, contre RM-01. | Moyen | Avant la mise à jour, compter les inscriptions actives des cours de la salle et refuser si la nouvelle capacité est plus petite (même logique que `verifierCapacite` dans `modifierCours`). |
| B-02 (#141) | Les identifiants passés en argument aux actions admin (`modifierCours`, `supprimerCours`, `modifierSalle`, `supprimerSalle`, `retirerProfesseur`) ne sont pas validés par Zod, contrairement à `CLAUDE.md` (« Zod obligatoire sur toutes les entrées ») et à `app/espace-client/eleves/actions.ts:23`. Un identifiant forgé (texte, décimal) provoque une erreur Prisma (500) au lieu d'un message. Seul un admin peut les appeler. | Mineur | `z.number().int().positive()` au début de chaque action, comme `schemaEleveId`. |
| B-03 (#141) | `retirerProfesseur` vérifie « aucun cours » puis supprime hors transaction. Si un cours lui est assigné entre les deux, la clé étrangère fait échouer la suppression avec une erreur 500 au lieu du message prévu. | Mineur | Transaction interactive, ou intercepter l'erreur de clé étrangère (P2003) et renvoyer le message de refus. |
| B-04 | Migration `20261208000000_demande_remboursement_inscription` (#44) : `inscriptionId` devient obligatoire. La migration remplit les demandes existantes, mais échoue si une demande a une commande sans inscription. | Fait | Vérifié le 8 déc. avant `prisma migrate deploy` en production : 0 demande sans inscription, migration appliquée. |
| B-05 | Critère 8 : le courriel d'alerte d'un versement refusé est envoyé par Stripe, pas par l'application. Si l'option est désactivée dans Stripe, aucun courriel ne part. | À vérifier | Tableau de bord Stripe › Paramètres › Facturation › Abonnements et courriels : « Envoyer des courriels sur les paiements échoués » activé (mode test et mode réel). |
| B-06 (#142) | Les messages « Ce cours est complet » et « Dernière place tout juste réservée » (critères 1 et 2) n'avaient pas de test Vitest : seul le calcul des places était testé. | Corrigé | PR #52 : `lib/panier.serveur.test.ts:107` à `:190` (voir les critères 1 et 2). |
| B-07 | Libellé du critère 2 du cahier : « le second parent reçoit un message … avant d'être redirigé vers Stripe ». Le code (correct) ne redirige pas le second parent vers Stripe : il reste sur le panier. | Documentation | Corriger le cahier : « … reçoit le message et n'est pas redirigé vers Stripe ». |
| B-08 | Seed : les inscriptions de Billy et Bobby comptaient le rabais deux fois (prix déjà réduit de 10 % et `rabaisCents` en plus). La somme des inscriptions (158,91 $) ne correspondait pas au total de la commande (175,91 $). | Corrigé | Commit `be9ad5b` (PR #44). La production a encore l'ancien seed : sans conséquence, ce sont des données de démo. |
| B-09 | `/admin/remboursements` affichait « Cette page sera bientôt disponible ». | Corrigé, testé | Lot 04 (#77, #78), fusionné par la PR #45 : voir le critère 9. |
| B-10 | Correctifs d'anonymisation #134 (session gardée si Clerk échoue), #135 (motif non anonymisé), #136 (appel Stripe dans la transaction). | Corrigés, #134 à tester | Fusionnés par la PR #46. #134 reste à tester à la main (test manuel 7) : une clé Clerk invalide empêche aussi de se connecter, il faut donc simuler la panne dans le code. Point à surveiller : après la fermeture de session, la page `/espace-client/supprimer-donnees` (route privée) peut être rechargée et rediriger vers la connexion, ce qui cacherait le message. |
| B-11 (#143) | `lib/env.ts:9` exige que `STRIPE_SECRET_KEY` commence par `sk_test_` (#66, mode test seulement). Avec une clé réelle (`sk_live_…`), la validation de l'environnement échoue et l'application ne démarre pas. | Bloquant pour la mise en production réelle (sans effet en mode test) | Si le client passe à Stripe réel, accepter `sk_live_` (par exemple selon une variable d'environnement explicite), à décider avec la procédure de mise en production. |
| B-12 (#148) | Un remboursement fait à la main dans le tableau de bord Stripe (commande en versements, que « Mes commandes » renvoie au secrétariat, ou commande sans PaymentIntent) n'a pas de `metadata.demandeId`. `charge.refunded` l'ignore (`lib/webhook-stripe.serveur.ts`, `enregistrerRemboursement`) : l'inscription reste `CONFIRMEE` et la place n'est jamais libérée. | Moyen | Action admin « marquer l'inscription comme remboursée ou annulée », avec trace dans `DemandeRemboursement` (voir #148 et #146). |
| B-13 | L'événement `charge.refunded` doit être ajouté au webhook de **production** dans Stripe. Sans lui, une demande approuvée reste `APPROUVEE` : le parent est remboursé, mais la place n'est jamais libérée. | Risque (production) | Étape du manuel de mise en production; après le déploiement, vérifier dans Stripe que l'événement est livré avec le code 200. |
| B-14 (#136) | Si la suppression du client Stripe échoue deux fois pendant une anonymisation, le client (courriel, nom, cartes) reste chez Stripe. L'identifiant est gardé dans `stripeCustomerId`, mais aucune procédure ne prévoit la purge (Loi 25). | Mineur (exploitation) | Manuel d'exploitation : lister les comptes avec `anonymiseLe IS NOT NULL AND "stripeCustomerId" IS NOT NULL`, supprimer chaque client dans le tableau de bord Stripe, puis remettre `stripeCustomerId` à `NULL`. |

## 5. Tests manuels à faire par @powemetal (récapitulatif)

Sur la base de dev avec Stripe en mode test et `stripe listen` (voir `README.md`) :

1. Critère 1 : cours plein, puis ajout au panier → « Ce cours est complet ».
2. Critère 2 : deux comptes, dernière place, « Payer » simultané → un seul passe; l'autre voit « Dernière place tout juste réservée ».
3. Critère 5 : carte `4000 0000 0000 9995` → refus chez Stripe, retour au panier, commande encore `EN_ATTENTE_PAIEMENT`.
4. Critère 7 : panier à 499,99 $ après rabais → pas de versements; à 500,00 $ → option offerte.
5. Critère 8 : `stripe trigger invoice.payment_failed` → « Paiement refusé — veuillez vérifier votre carte » dans « Mes commandes ».
6. Critère 10 : `dateDebutSession` mise 15 jours avant aujourd'hui → bouton désactivé et message exact. À 8 jours avant : 100 %. Le jour du début : 85 %.
7. Critère 11 : suppression des données, vérification dans Prisma Studio (compte, élèves, motif). Puis #134 : en dev seulement, remplacer temporairement `client.users.deleteUser(clerkId)` par `throw new Error("test")` dans `lib/anonymisation.serveur.ts`, refaire la suppression avec un compte jetable. Attendu : la session est fermée **et** le message « Vos données ont été anonymisées, mais la fermeture de votre accès a échoué… » reste lisible. Annuler la modification ensuite.
8. Critère 9 : fait par @powemetal le 8 déc. (demandes 6 et 7, voir le tableau des critères).
9. ENF-04 : mesures de la section 3.
