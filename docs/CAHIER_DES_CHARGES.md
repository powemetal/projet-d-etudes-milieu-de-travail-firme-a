# Cahier des charges — Studio Pirouette

**Plateforme transactionnelle d'inscription aux cours de danse et de gestion des paiements en ligne**

| | |
|---|---|
| **Cours** | 420-951-MA Applications Web transactionnelles — Groupe 25604 |
| **Document** | Laboratoire 1 |
| **Version** | 1.0 |
| **Option** | A — Continuité du projet de Services Web (dépôt existant conservé) |
| **Équipe** | 5 membres (Francis Boisvert, Clément Laflamme, Mathieu Gosselin, Jean-Simon Cyr, Émile Valade) — *dérogation d'équipe approuvée par l'enseignant* |
| **Modèle de paiement** | Hybride : paiement unique (inscription par session) **et** versements mensuels récurrents |
| **Stack** | Next.js (App Router, TypeScript), Prisma, PostgreSQL (Neon), Clerk, Stripe, Zod, Vitest |

---

## 1. Contexte, problème, public cible et concurrents

### 1.1 Le problème réel

Studio Pirouette est une école de danse située à Laval dont le fonctionnement administratif repose encore sur des processus manuels (papier, téléphone, comptoir) :

- **Inscriptions en personne et par téléphone :** Files d'attente au secrétariat en début de session et saisie manuelle des informations des élèves.
- **Paiements manuels au comptoir :** Encaissement par carte, argent comptant ou chèque sur place, entraînant des retards de perception et des erreurs de conciliation comptable.
- **Gestion manuelle des capacités :** Certaines classes débordent tandis que d'autres restent incomplètes faute de décompte automatisé en temps réel.
- **Communications chronophages :** Appels et courriels individuels aux parents lors d'un changement d'horaire ou d'une annulation.

**Coût actuel :** Des dizaines d'heures de travail administratif à chaque ouverture de session (ex. session d'hiver), des risques d'erreurs de facturation (rabais familiaux oubliés, places survendues) et une perte de revenus potentiels liée au manque de flexibilité de paiement.

### 1.2 Public cible

| Segment | Description | Ce qu'il paie |
|---|---|---|
| **Parents / Élèves adultes** | Familles de Laval et des environs inscrivant un ou plusieurs enfants (ou s'inscrivant eux-mêmes) aux cours de danse (ballet, jazz, hip-hop, etc.). | Frais d'inscription par session (180 $ à 650 $ + taxes), en paiement unique ou en versements mensuels. |
| **Professeurs** | Enseignants de danse de l'école (ex. ballet) consultant leurs horaires et listes d'élèves inscrits. | Aucun frais (accès interne). |
| **Administration** | Direction et personnel administratif gérant le catalogue de cours, les salles, les inscriptions, les remboursements et les revenus. | Aucun frais (accès interne). |

### 1.3 Analyse de la concurrence

| Concurrent / Solution | Ce qu'ils offrent | Prix | Faiblesses pour notre public |
|---|---|---|---|
| **Amilia (SmartRec)** | Plateforme SaaS complète de gestion d'activités, inscriptions, facturation et paiements pour loisirs et écoles. | À partir de ~150 $/mois + frais de transaction (% par vente). | Coûts récurrents élevés pour une école de taille moyenne; interface complexe surchargée de modules inutilisés. |
| **Jackrabbit Dance** | Logiciel spécialisé pour écoles de danse (portail parents, horaires, facturation récurrente). | ~50 $ à 150 $ USD/mois selon le nombre d'élèves actifs. | Tarification en USD, interface principalement anglophone et gestion native limitée des règles fiscales québécoises (TPS/TVQ). |
| **Inscription manuelle (Excel + Terminal POS)** | Gestion interne sur tableurs et paiement physique au secrétariat. | Frais de location du terminal (~40 $/mois) + frais par transaction. | Aucune inscription 24/7, files d'attente, risque de surréservation et aucune gestion automatisée des versements mensuels. |

**Positionnement en une phrase :** Studio Pirouette offre aux familles de Laval une plateforme d'inscription en ligne simple, bilingue-ready et 100 % adaptée à la fiscalité québécoise, automatisant le contrôle des places, les rabais familiaux et les versements mensuels sans frais SaaS prohibitifs.

---

## 2. Vision (Why, How, What), SWOT, personas et 7 P

### 2.1 Cercle d'or (Why, How, What)

| | |
|---|---|
| **Why** | Libérer l'administration des tâches manuelles répétitives et offrir aux familles une expérience d'inscription fluide, transparente et accessible en tout temps. |
| **How** | En automatisant la gestion des places disponibles, l'application des rabais familiaux, la facturation fiscale conforme (TPS/TVQ) et le traitement sécurisé des paiements et remboursements via Stripe. |
| **What** | Une application Web transactionnelle permettant aux parents de créer les profils de leurs enfants, réserver des cours en temps réel, payer en un versement ou par mensualités et gérer leurs demandes de remboursement en ligne. |

### 2.2 Analyse SWOT

| | Positif | Négatif |
|---|---|---|
| **Interne** | **Forces**<br>• Continuité directe du modèle de données et de l'architecture existante (Option A).<br>• Règles métier parfaitement adaptées aux besoins réels de l'école (rabais 2e enfant, seuils de versements).<br>• Contrôle strict de la capacité des cours et des salles par transactions ACID. | **Faiblesses**<br>• Coordination d'une équipe de 5 développeurs sur un échéancier serré.<br>• Première intégration complète des webhooks Stripe (abonnements/échéanciers et remboursements).<br>• Dépendance à des services externes (Clerk, Stripe, Neon). |
| **Externe** | **Opportunités**<br>• Forte attente des parents pour des inscriptions mobiles rapides 24 h/24.<br>• Réduction drastique des files d'attente et des erreurs comptables lors de l'ouverture de la session d'hiver.<br>• Possibilité d'étendre la plateforme à la billetterie de spectacles en phase 2. | **Menaces**<br>• Obligations strictes de la Loi 25 concernant les données personnelles des mineurs (élèves).<br>• Risque de désistement si le tunnel de paiement est complexe ou en cas de refus de carte.<br>• Frais de passerelle Stripe sur les transactions et versements fractionnés. |

### 2.3 Personas

#### Persona 1 — Mélanie Roy, 39 ans (Parent de deux enfants)
- **Profil :** Mère de deux enfants (7 ans et 10 ans) résidant à Laval, travaille à temps plein dans le secteur administratif.
- **Besoins :** Inscrire rapidement ses deux enfants à leurs cours de ballet et de hip-hop dès l'ouverture des inscriptions, idéalement depuis son téléphone, et étaler le coût sur plusieurs mois.
- **Frustrations :** Devoir appeler ou se déplacer au studio pendant ses heures de travail, craindre que le cours soit déjà complet et devoir ressaisir les coordonnées de ses enfants à chaque session.
- **Capacité et volonté de payer :** Revenu familial stable; prête à débourser entre 400 $ et 750 $ par session pour les activités de ses enfants, particulièrement si le rabais de 10 % et les versements mensuels sont offerts.

#### Persona 2 — Patrick Nguyen, 34 ans (Adjoint administratif)
- **Profil :** Adjoint administratif au Studio Pirouette, responsable du suivi des inscriptions, de la facturation et des cas particuliers (annulations/remboursements).
- **Besoins :** Un tableau de bord clair indiquant les places restantes par cours, le statut des paiements (payé, en versements, en retard) et un flux structuré pour traiter les remboursements.
- **Frustrations :** Concilier manuellement les reçus papier, gérer les appels de parents demandant un remboursement et avertir les professeurs des changements de liste.
- **Capacité et volonté de payer :** Décideur opérationnel (budget approuvé par la direction de 6 000 $ pour la mise en place du système); cherche une solution sans frais mensuels fixes élevés.

### 2.4 Les 7 P

| P | Application à Studio Pirouette |
|---|---|
| **Produit** | Plateforme Web d'inscription aux cours de danse (catalogue filtrable, profils d'élèves réutilisables, panier intelligent, espace parent/professeur/admin). |
| **Prix** | Tarification par cours fixée par l'école (180 $ à 650 $ CAD avant taxes), rabais automatique de 10 % dès 2 enfants inscrits, choix entre **paiement unique** ou **versements mensuels** (sans frais supplémentaires) dès que la commande atteint 500 $ avant taxes. |
| **Place** | Application Web responsive accessible sur mobile et ordinateur (`studiopirouette.ca`). |
| **Promotion** | Infolettre aux parents déjà inscrits, page Facebook de l'école et affichage au studio avant l'ouverture de chaque session. |
| **Personnes** | Parents (clients), élèves (enfants/adultes), professeurs de danse et équipe administrative. |
| **Processus** | Création de compte → Ajout des profils élèves → Sélection des cours → Validation automatique des places et du rabais 10 % → Choix du mode de paiement (unique ou mensuel) → Paiement Stripe → Confirmation par webhook et reçu courriel. |
| **Preuve physique** | Interface moderne aux couleurs du studio, paiement hébergé sécurisé Stripe (`checkout.stripe.com`), reçus fiscaux détaillés par courriel et historique consultable dans l'espace parent. |

---

## 3. Modèle de paiement, obligatoire et justifié

### 3.1 Type de modèle et justification

Conformément aux exigences pour une équipe de 3 membres ou plus, Studio Pirouette adopte un modèle **hybride** combinant :
1. **Le paiement unique :** Règlement complet de la session en une seule transaction lors de l'inscription. Convient aux inscriptions individuelles ou aux cours de courte durée.
2. **L'abonnement / versements mensuels récurrents (Stripe Subscriptions) :** Lorsque le sous-total d'une commande (après rabais) est **supérieur ou égal à 500,00 $ CAD (50 000 cents)**, le parent peut fractionner le paiement en **versements mensuels automatiques** sur la durée de la session (ex. 3 mensualités égales pour une session de 3 mois).

**Justification :** Les frais d'inscription pour une famille inscrivant plusieurs enfants dépassent fréquemment 500 $. Offrir un prélèvement mensuel automatique réduit la barrière financière à l'inscription pour les familles tout en garantissant à l'école un encaissement automatisé sans relance manuelle.

### 3.2 Grille tarifaire et calcul des taxes (CAD)

Les cours de danse récréatifs et artistiques offerts à des élèves de tous âges sont assujettis aux taxes de vente du Québec : **TPS (5 %)** et **TVQ (9,975 %)**. Conformément à la règle **RM-11**, les taxes sont calculées **en cents** sur le montant après rabais, arrondies taxe par taxe au cent près (`Math.round`).

| Plan / Produit | Mode de paiement | Prix avant taxes | Rabais 2e enfant (10 %) | Sous-total taxable | TPS (5 %) | TVQ (9,975 %) | Total TTC |
|---|---|---:|---:|---:|---:|---:|---:|
| **Cours Initiation (1 enfant, 10 sem.)** | Paiement unique | 220,00 $ | 0,00 $ | 220,00 $ | 11,00 $ | 21,95 $ | **252,95 $** |
| **Cours Technique (1 enfant, 15 sem.)** | Paiement unique | 340,00 $ | 0,00 $ | 340,00 $ | 17,00 $ | 33,92 $ | **390,92 $** |
| **Forfait Fratrie (2 enfants × 300,00 $)** | Paiement unique ou 3 versements | 600,00 $ | -60,00 $ | 540,00 $ | 27,00 $ | 53,87 $ | **620,87 $** |

**Exemple détaillé calculé en cents (Forfait Fratrie — 2 enfants à 300,00 $ chacun) :**
- **Prix brut :** 30 000 + 30 000 = 60 000 cents (600,00 $)
- **Rabais familial 10 % (RM-03) :** `Math.round(60000 * 0.10)` = 6 000 cents (60,00 $)
- **Sous-total après rabais :** 60 000 - 6 000 = 54 000 cents (540,00 $)
- **TPS (5 %) :** 54 000 × 0,05 = 2 700 cents (27,00 $)
- **TVQ (9,975 %) :** 54 000 × 0,09975 = 5 386,5 cents → arrondi à **5 387 cents** (53,87 $)
- **Total TTC :** 54 000 + 2 700 + 5 387 = **62 087 cents** (**620,87 $**)
- **Option 3 versements mensuels :** 3 prélèvements mensuels de **20 696 cents** (206,96 $ TTC, ajusté au cent près sur la dernière échéance).

### 3.3 Répartition Gratuit / Payant / Premium (Échelonné)

| Fonctionnalité / Avantage | Visiteur (Gratuit) | Compte Standard (Paiement unique) | Option Versements (Commande >= 500 $) |
|---|:---:|:---:|:---:|
| Consultation du catalogue des cours et horaires | Oui | Oui | Oui |
| Création d'un compte et gestion des profils élèves | Oui | Oui | Oui |
| Inscription aux cours et réservation de place | — | Oui | Oui |
| Rabais automatique de 10 % dès 2 enfants distincts | — | Oui | Oui |
| Paiement comptant de la session | — | Oui | Oui |
| Fractionnement en 3 versements mensuels automatiques | — | — | Oui |
| Gestion autonome de la carte via le portail Stripe | — | — | Oui |
| Demande de remboursement en ligne avant la limite | — | Oui | Oui |

### 3.4 Parcours transactionnels et règles applicables

| Parcours | Ce que voit l'utilisateur | Ce que fait le système | Règle applicable |
|---|---|---|---|
| **1. Achat (paiement unique ou 1er versement)** | Récapitulatif détaillé (cours, élèves, rabais 10 %, TPS, TVQ, total), choix du mode de paiement, redirection vers Stripe Checkout, page de confirmation et reçu par courriel. | Crée la commande `EN_ATTENTE_PAIEMENT`, verrouille les places pendant **30 minutes** (RM-02). À la réception du webhook `checkout.session.completed` signé, passe la commande à `PAYEE` (ou `EN_COURS_VERSEMENTS`), confirme les inscriptions (`CONFIRMEE`) et envoie le reçu. | **RM-01, RM-02, RM-12** : Aucune place confirmée avant le webhook signé; expiration automatique après 30 min. |
| **2. Renouvellement (versements mensuels)** | Facture mensuelle reçue par courriel à chaque échéance (mois 2 et 3); statut mis à jour dans « Mes commandes ». | Stripe débite automatiquement la carte enregistrée. Le webhook `invoice.paid` enregistre le paiement `PAYE`. Au dernier versement, l'abonnement Stripe est clôturé automatiquement et la commande passe à `PAYEE`. | **RM-04** : Échéancier fixe limité au nombre de versements de la session (aucune reconduction tacite). |
| **3. Échec de paiement** | *À l'achat :* Message clair (« Carte refusée / fonds insuffisants ») et retour au panier.<br>*Au renouvellement :* Courriel d'alerte et lien vers le portail client Stripe pour mettre à jour la carte. | *À l'achat :* La commande reste `EN_ATTENTE_PAIEMENT` jusqu'à expiration (30 min), puis les places sont libérées.<br>*Au renouvellement :* Webhook `invoice.payment_failed` passe le paiement à `ECHOUE` et la commande à `EN_RETARD`. Relances automatiques Stripe. | **RM-05** : Période de grâce de **7 jours** durant laquelle l'élève conserve sa place en cours. Passé 7 jours sans régularisation, l'administration est alertée pour suspension. |
| **4. Annulation (avant paiement ou fin des versements)** | Bouton « Annuler mon panier » avant paiement, ou bouton « Gérer mes versements » (portail Stripe) pour mettre à jour le moyen de paiement. | Si la session Stripe expire (`checkout.session.expired`), la commande passe à `ANNULEE` et les places réservées sont immédiatement remises en disponibilité. | **RM-02, RM-06** : Un engagement de versements mensuels ne peut pas être résilié unilatéralement sans demande d'annulation/remboursement validée par l'administration. |
| **5. Remboursement** | Bouton « Demander un remboursement » sur une commande payée (avec motif), suivi du statut (`DEMANDEE`, `APPROUVEE`, `REFUSEE`, `REMBOURSEE`) et avis par courriel. | Le parent soumet une demande. L'administrateur l'approuve dans son tableau de bord : le serveur déclenche `stripe.refunds.create()`. Le webhook `charge.refunded` passe la commande/inscription à `REMBOURSEE` et **libère la place** dans le cours. | **RM-07** : Remboursement intégral sans frais jusqu'à **7 jours avant** le début de la session; remboursement partiel (moins 15 % de frais administratifs) durant les 2 premières semaines de cours; aucun remboursement passé la 2e semaine. |

---

## 4. User stories, critères d'acceptation et cas d'utilisation

### 4.1 User stories priorisées (MoSCoW — 16 stories)

| ID | En tant que… | Je veux… afin de… | Priorité |
|---|---|---|---|
| **US-01** | visiteur | consulter le catalogue des cours (discipline, horaire, professeur, prix avant taxes, places restantes), afin de choisir un cours adapté. | **Must** |
| **US-02** | visiteur | créer un compte et me connecter via Clerk, afin d'accéder à l'inscription en ligne. | **Must** |
| **US-03** | parent | créer et réutiliser les profils de mes enfants (prénom, nom, date de naissance), afin de ne pas ressaisir leurs informations à chaque inscription. | **Must** |
| **US-04** | parent | inscrire un ou plusieurs élèves à des cours disponibles dans mon panier, afin de réserver leurs places en une seule commande. | **Must** |
| **US-05** | parent | bénéficier automatiquement d'un rabais de 10 % lorsque j'inscris au moins 2 enfants distincts dans une commande, afin de réduire le coût familial. | **Must** |
| **US-06** | parent | visualiser le récapitulatif détaillé (sous-total, rabais, TPS, TVQ, total TTC) avant de payer, afin de connaître le montant exact. | **Must** |
| **US-07** | parent | régler ma commande par paiement unique sécurisé via Stripe Checkout, afin de confirmer immédiatement l'inscription. | **Must** |
| **US-08** | parent | choisir le paiement en 3 versements mensuels lorsque ma commande est d'au moins 500 $ avant taxes, afin d'étaler mes dépenses. | **Must** |
| **US-09** | parent | être informé clairement si ma carte est refusée ou si un versement échoue, et mettre à jour ma carte sur le portail Stripe, afin de régulariser ma situation. | **Must** |
| **US-10** | parent | recevoir un reçu détaillé par courriel et consulter l'historique de mes commandes et paiements, afin de conserver une preuve d'achat. | **Must** |
| **US-11** | parent | soumettre une demande de remboursement en ligne pour une inscription, afin de récupérer les frais en cas de désistement admissible. | **Must** |
| **US-12** | administrateur | approuver ou refuser une demande de remboursement et déclencher le remboursement Stripe, afin de traiter les demandes et libérer les places. | **Must** |
| **US-13** | administrateur | créer et modifier les cours (salle, professeur, capacité maximale, tarif, horaire), afin de gérer l'offre de chaque session. | **Must** |
| **US-14** | professeur | consulter la liste de mes cours et les élèves confirmés pour chaque classe, afin de préparer mes présences. | **Should** |
| **US-15** | administrateur | consulter le rapport des revenus encaissés, des versements à venir et des remboursements par session, afin de suivre la santé financière de l'école. | **Could** |
| **US-16** | parent | demander l'anonymisation de mes données personnelles et de celles de mes enfants (sans commande active), afin d'exercer mes droits en vertu de la Loi 25. | **Should** |

### 4.2 Critères d'acceptation (11 critères testables incluant des échecs)

1. **US-04 — Contrôle de capacité (échec cours complet) :**
   **Étant donné** un cours dont la capacité maximale est atteinte (0 place disponible), **quand** un parent tente d'ajouter une inscription pour ce cours à son panier, **alors** le système refuse l'ajout et affiche « Ce cours est complet ».
2. **US-04 — Concurrence sur la dernière place (échec simultané) :**
   **Étant donné** qu'il reste 1 seule place dans un cours, **quand** deux parents valident simultanément le passage à la caisse, **alors** une seule commande réserve la place (`EN_ATTENTE_PAIEMENT`) et le second parent reçoit un message « Dernière place tout juste réservée » avant d'être redirigé vers Stripe.
3. **US-05 — Rabais fratrie 10 % :**
   **Étant donné** un panier contenant deux inscriptions pour deux enfants distincts (ex. 300,00 $+ 300,00 $), **quand** le récapitulatif est calculé, **alors** un rabais de 10 % (60,00 $) est appliqué automatiquement avant le calcul de la TPS et de la TVQ.
4. **US-05 — Non-application du rabais pour un seul enfant :**
   **Étant donné** un panier contenant deux cours différents pour le **même** enfant, **quand** le récapitulatif est calculé, **alors** aucun rabais familial n'est appliqué (0,00 $).
5. **US-07 — Paiement refusé (échec carte) :**
   **Étant donné** un parent sur Stripe Checkout utilisant la carte de test refusée `4000 0000 0000 9995`, **quand** il soumet le paiement, **alors** aucun statut n'est passé à `PAYEE`, le parent revient au récapitulatif avec un message d'erreur clair et sa place reste réservée jusqu'à l'expiration des 30 minutes.
6. **US-07 — Idempotence du webhook :**
   **Étant donné** une commande payée, **quand** Stripe renvoie deux fois l'événement `checkout.session.completed` avec le même `event.id`, **alors** le second appel est ignoré (table `EvenementWebhook`) et un seul reçu courriel est envoyé.
7. **US-08 — Seuil d'admissibilité aux versements mensuels :**
   **Étant donné** une commande dont le sous-total après rabais est de 499,99 $, **quand** le parent accède au paiement, **alors** seul le paiement unique est proposé (l'option versements mensuels est masquée/désactivée).
8. **US-09 — Échec d'un versement mensuel :**
   **Étant donné** une commande en versements mensuels dont l'échéance n° 2 échoue (`invoice.payment_failed`), **quand** le webhook est traité, **alors** la commande passe à `EN_RETARD`, un courriel d'alerte est envoyé au parent et l'élève conserve son accès pendant la période de grâce de 7 jours.
9. **US-11 / US-12 — Remboursement admissible et libération de place :**
   **Étant donné** une inscription payée à 200,00 $ + taxes demandée en remboursement plus de 7 jours avant le début de la session, **quand** l'administrateur approuve la demande, **alors** Stripe rembourse 100 % du montant payé, le webhook `charge.refunded` passe l'inscription à `REMBOURSEE` et le compteur de places disponibles du cours augmente de 1.
10. **US-11 — Demande de remboursement hors délai (échec règle métier) :**
    **Étant donné** une session débutée depuis plus de 14 jours, **quand** un parent tente de demander un remboursement en ligne, **alors** l'action est bloquée avec le message « Le délai de remboursement de 14 jours après le début de la session est dépassé ».
11. **US-16 — Anonymisation des données personnelles (Loi 25) :**
    **Étant donné** un parent connecté n'ayant aucune commande en attente ou en cours de versements, **quand** il confirme la suppression de ses données personnelles, **alors** son nom, prénom, courriel, téléphone, son contact en cas d'urgence et les informations de ses élèves sont remplacés par des valeurs neutres, `anonymiseLe` est enregistré et ses commandes passées restent conservées pour la comptabilité (ENF-05).

### 4.3 Diagramme de cas d'utilisation

```mermaid
flowchart LR
  Visiteur([Visiteur])
  Parent([Parent])
  Professeur([Professeur])
  Admin([Administrateur])
  Stripe([Stripe])
  Courriel([Service de courriel])

  subgraph Studio Pirouette
    UC01((UC-01 Consulter le catalogue))
    UC02((UC-02 Créer un compte / Se connecter))
    UC03((UC-03 Gérer les profils élèves))
    UC04((UC-04 Inscrire aux cours))
    UC05((UC-05 Appliquer rabais fratrie))
    UC06((UC-06 Payer en ligne))
    UC07((UC-07 Gérer mes versements))
    UC08((UC-08 Demander un remboursement))
    UC09((UC-09 Approuver un remboursement))
    UC10((UC-10 Gérer les cours et salles))
    UC11((UC-11 Consulter listes de présence))
    UC12((UC-12 Demander l'anonymisation Loi 25))
  end

  Visiteur --- UC01
  Visiteur --- UC02
  Parent --- UC02
  Parent --- UC03
  Parent --- UC04
  Parent --- UC07
  Parent --- UC08
  Parent --- UC12
  Professeur --- UC02
  Professeur --- UC11
  Admin --- UC02
  Admin --- UC09
  Admin --- UC10

  UC04 -. include .-> UC06
  UC05 -. extend .-> UC04
  UC06 --- Stripe
  UC06 --- Courriel
  UC07 --- Stripe
  UC09 --- Stripe
  UC09 --- Courriel
```

### 4.4 Description détaillée du cas d'utilisation « UC-06 Payer en ligne »

| | |
|---|---|
| **Acteur principal** | Parent (via UC-04 Inscrire aux cours) |
| **Acteurs secondaires** | Stripe (passerelle de paiement), Service de courriel |
| **Préconditions** | Le parent est authentifié; son panier contient au moins une inscription valide; les places sont disponibles; les montants sont recalculés côté serveur. |
| **Postconditions** | La commande est `PAYEE` (ou `EN_COURS_VERSEMENTS`), les inscriptions sont `CONFIRMEE`, les paiements sont enregistrés et le reçu fiscal est envoyé par courriel. |

**Scénario nominal :**
1. Le parent valide son panier et choisit son mode de paiement (`UNIQUE` ou `VERSEMENTS_MENSUELS` si sous-total >= 50 000 cents).
2. Le serveur exécute une transaction ACID vérifiant la capacité de chaque cours, fige les prix et crée la `Commande` (`EN_ATTENTE_PAIEMENT`) avec une expiration à +30 minutes.
3. Le serveur crée une session Stripe Checkout (`mode: 'payment'` ou `mode: 'subscription'`) avec les montants exacts en cents et redirige le navigateur.
4. Le parent saisit ses informations de carte sur `checkout.stripe.com` et valide (avec authentification 3-D Secure si requise).
5. Stripe envoie le webhook signé `checkout.session.completed` au serveur.
6. Le serveur vérifie la signature cryptographique, contrôle l'idempotence (`EvenementWebhook`), met à jour la commande et les inscriptions (`CONFIRMEE`), enregistre le `Paiement` (`PAYE`) et déclenche l'envoi du reçu courriel.

**Scénarios alternatifs et d'exception :**
- **2a. Cours devenu complet :** La transaction échoue; le système informe le parent sans créer de session Stripe.
- **4a. Carte refusée :** Stripe affiche l'erreur; le parent peut réessayer ou revenir au panier.
- **4b. Abandon / Expiration (30 min) :** Stripe émet `checkout.session.expired`; le serveur passe la commande à `ANNULEE` et libère les places réservées.
- **5a. Signature webhook invalide :** Le serveur rejette la requête (HTTP 400) sans modifier la base de données.

### 4.5 Règles métier numérotées

| ID | Énoncé de la règle métier | Application technique |
|---|---|---|
| **RM-01** | Le nombre d'inscriptions actives (`EN_ATTENTE_PAIEMENT` non expirées + `CONFIRMEE`) d'un cours ne peut jamais dépasser sa `capacite` ni celle de sa `Salle`. | Transaction ACID + contrainte `CHECK` |
| **RM-02** | Les places d'une commande `EN_ATTENTE_PAIEMENT` sont réservées **30 minutes**; passé ce délai ou sur `checkout.session.expired`, la commande passe à `ANNULEE`. | Expiration session Stripe + webhook |
| **RM-03** | Un rabais automatique de **10 %** est accordé dès que la commande comprend au moins **2 enfants distincts** inscrits, c'est-à-dire des élèves de **moins de 18 ans** (le titulaire du compte inscrit lui-même, US-17, et les autres élèves adultes, #139, ne comptent pas). Le rabais porte **uniquement sur les cours des enfants** : les cours du titulaire et des autres adultes restent à plein prix. | Service de tarification serveur |
| **RM-04** | L'option **versements mensuels** (3 mensualités) est offerte uniquement lorsque le sous-total après rabais est >= 50 000 cents (500,00 $). | Validation Zod + logique serveur |
| **RM-05** | En cas d'échec d'un prélèvement mensuel (`EN_RETARD`), l'élève conserve sa place pendant une **période de grâce de 7 jours**. | Webhook `invoice.payment_failed` |
| **RM-06** | Un parent ne peut pas résilier unilatéralement ses versements mensuels en cours sans passer par une demande de remboursement/annulation validée. | Configuration Portail client Stripe |
| **RM-07** | **Politique de remboursement :** 100 % remboursé jusqu'à 7 jours avant le début de la session; 85 % remboursé (15 % retenus) du jour -6 au jour +14 de la session; 0 % après le jour +14. Tout remboursement approuvé libère immédiatement la place dans le cours. | Service remboursement + webhook `charge.refunded` |
| **RM-08** | Le prix unitaire (`prixInscriptionCents`), le nom du cours et les taxes sont copiés dans `InscriptionEleve` à la création de la commande (snapshot immuable). | Modèle de données Prisma |
| **RM-09** | Tout montant affiché ou envoyé à Stripe est calculé exclusivement côté serveur à partir de la base de données; aucune donnée financière du client n'est fiée. | Server Actions / Route Handlers |
| **RM-10** | Un compte utilisateur peut cumuler plusieurs rôles (`PARENT`, `PROFESSEUR`, `ADMIN`); seuls les comptes `ADMIN` gèrent les cours et approuvent les remboursements. | Contrôle d'accès serveur (RBAC) |
| **RM-11** | La TPS (5 %) et la TVQ (9,975 %) sont calculées en cents sur chaque ligne après rabais et arrondies taxe par taxe (`Math.round`). | Fonction de calcul testée (Vitest) |
| **RM-12** | Une commande ou un paiement n'est confirmé qu'à réception d'un webhook Stripe dont la signature est validée et dont l'ID n'a pas encore été traité. | `stripe.webhooks.constructEvent` + `EvenementWebhook` |

---

## 5. Diagramme de classes et diagramme de séquence du paiement

Les fichiers sources Mermaid complets sont enregistrés dans [`docs/schema/classes.md`](schema/classes.md) (ainsi que le modèle relationnel dans [`docs/schema/ERD.mmd`](schema/ERD.mmd)) et [`docs/schema/diagramme-sequence.md`](schema/diagramme-sequence.md).

### 5.1 Diagramme de classes (`docs/schema/classes.md`)

```mermaid
classDiagram
    class CompteUtilisateur {
        +String id
        +String clerkId
        +String prenom
        +String nom
        +String courriel
        +String? telephone
        +String? contactUrgenceNom
        +String? contactUrgenceTelephone
        +String? contactUrgenceLien
        +String? stripeCustomerId
        +DateTime? anonymiseLe
        +DateTime creeLe
    }
    class CompteUtilisateurRole {
        +String compteId
        +NomRole role
    }
    class Eleve {
        +String id
        +String compteId
        +String prenom
        +String nom
        +DateTime dateNaissance
    }
    class Professeur {
        +String id
        +String compteId
    }
    class Salle {
        +String id
        +String nom
        +Int capacite
    }
    class Cours {
        +String id
        +String salleId
        +String professeurId
        +String nom
        +String discipline
        +JourSemaine jourSemaine
        +String heureDebut
        +Int dureeMinutes
        +Int nombreCours
        +Int capacite
        +Int prixSessionCents
        +Saison session
        +Int annee
        +DateTime dateDebutSession
    }
    class Commande {
        +String id
        +Int numero
        +String compteId
        +ModePaiement modePaiement
        +StatutCommande statut
        +Int sousTotalCents
        +Int rabaisCents
        +Int tpsCents
        +Int tvqCents
        +Int totalCents
        +String? stripeCheckoutSessionId
        +String? stripeSubscriptionId
        +DateTime? finPeriodeCourante
        +DateTime expireLe
        +DateTime creeLe
    }
    class InscriptionEleve {
        +String id
        +String commandeId
        +String eleveId
        +String coursId
        +String nomCoursSnapshot
        +Int prixInscriptionCents
        +Int rabaisCents
        +Int tpsCents
        +Int tvqCents
        +StatutInscription statut
    }
    class Paiement {
        +String id
        +String commandeId
        +Int montantCents
        +DateTime dateEcheance
        +DateTime? datePaiement
        +StatutPaiement statut
        +String? stripePaymentIntentId
        +String? stripeInvoiceId
    }
    class DemandeRemboursement {
        +String id
        +String commandeId
        +String? inscriptionId
        +String motif
        +Int montantRembourseCents
        +StatutRemboursement statut
        +String? stripeRefundId
        +DateTime creeLe
        +DateTime? traiteLe
    }
    class EvenementWebhook {
        +String id
        +String type
        +DateTime recuLe
    }

    CompteUtilisateur "1" *-- "1..*" CompteUtilisateurRole
    CompteUtilisateur "1" *-- "0..*" Eleve
    CompteUtilisateur "1" -- "0..1" Professeur
    CompteUtilisateur "1" -- "0..*" Commande
    Salle "1" -- "0..*" Cours
    Professeur "1" -- "0..*" Cours
    Commande "1" *-- "1..*" InscriptionEleve
    Commande "1" *-- "1..*" Paiement
    Commande "1" -- "0..*" DemandeRemboursement
    Eleve "1" -- "0..*" InscriptionEleve
    Cours "1" -- "0..*" InscriptionEleve
```

### 5.2 Diagramme de séquence du paiement (`docs/schema/diagramme-sequence.md`)

```mermaid
sequenceDiagram
    actor Parent
    participant Nav as Navigateur (Next.js)
    participant Srv as Serveur (Server Action / API)
    participant DB as PostgreSQL (Neon)
    participant Stripe as Stripe Checkout / Webhook

    Parent->>Nav: Clique sur « Procéder au paiement » (Unique ou Versements)
    Nav->>Srv: creerSessionPaiement(panierId, modePaiement)
    Srv->>DB: Transaction ACID : vérifier places + calculer prix/rabais/taxes en cents
    alt Cours complet
        DB-->>Srv: Capacité atteinte
        Srv-->>Nav: Erreur « Cours complet »
    else Places disponibles
        Srv->>DB: Créer Commande (EN_ATTENTE_PAIEMENT, expireLe +30m) + Inscriptions
        Srv->>Stripe: checkout.sessions.create(montants en cents, metadata.commandeId)
        Stripe-->>Srv: session.url
        Srv-->>Nav: Redirection vers checkout.stripe.com
        Parent->>Stripe: Saisit carte et confirme le paiement
        Stripe-->>Nav: Redirection vers /confirmation?session_id=...
        Note over Nav,Srv: La page confirmation affiche « Traitement en cours » tant que le webhook n'est pas reçu
        Stripe->>Srv: POST /api/webhooks/stripe (checkout.session.completed + Stripe-Signature)
        Srv->>Srv: stripe.webhooks.constructEvent() (vérification signature)
        Srv->>DB: INSERT EvenementWebhook (idempotence RM-12)
        Srv->>DB: UPDATE Commande -> PAYEE / EN_COURS_VERSEMENTS, Inscriptions -> CONFIRMEE, Paiement -> PAYE
        Srv-->>Stripe: HTTP 200 OK
        Nav->>Srv: Rafraîchit statut commande
        Srv-->>Nav: Affiche reçu confirmé
    end
```

---

## 6. Maquettes

Les maquettes fonctionnelles des **6 écrans obligatoires** sont déposées dans `docs/images/` :

| Écran | Fichier | Éléments clés visibles |
|---|---|---|
| **1. Accueil** | `docs/images/accueil.png` | Présentation de Studio Pirouette, ouverture de la session, appel à l'action vers le catalogue et connexion Clerk. |
| **2. Tarifs et Catalogue** | `docs/images/tarifs.png` | Grille des cours (ballet, jazz, hip-hop), tarif par session **avant taxes**, mention du rabais 10 % (2e enfant) et badge d'éligibilité aux 3 versements mensuels (>= 500 $). |
| **3. Panier** | `docs/images/panier.png` | Association élève ↔ cours, détail ligne par ligne : sous-total brut, rabais fratrie (-10 %), **TPS (5 %)**, **TVQ (9,975 %)**, **Total TTC**, sélecteur *Paiement unique* vs *3 versements mensuels*. |
| **4. Paiement (Stripe)** | `docs/images/paiement.png` | Page hébergée `checkout.stripe.com` affichant le logo Studio Pirouette, le détail des frais, les taxes et le total exact en CAD. |
| **5. Confirmation** | `docs/images/confirmation.png` | Numéro de commande, résumé des élèves inscrits, détail des taxes payées, échéancier des prochains versements (si applicable) et mention d'envoi du reçu courriel. |
| **6. Compte, Versements et Remboursements** | `docs/images/compte.png` | Gestion des profils enfants, historique des commandes, bouton **« Gérer ma carte (Portail Stripe) »**, bouton **« Demander un remboursement »** et états prévus (**état vide** « Aucune inscription active » + **état d'erreur** « Paiement refusé — veuillez vérifier votre carte »). |

---

## 7. Schéma de base de données

Le schéma complet se trouve dans `web/prisma/schema.prisma` (validé avec `npx prisma validate` depuis `web/`) et sa première migration est appliquée sur Neon dans `web/prisma/migrations/`. Il reprend et adapte le modèle relationnel existant aux patrons transactionnels exigés :

| Patron exigé | Implémentation dans `web/prisma/schema.prisma` |

|---|---|
| **Entiers en cents** | Tous les champs monétaires sont des `Int` suffixés par `Cents` (`prixSessionCents`, `sousTotalCents`, `rabaisCents`, `tpsCents`, `tvqCents`, `totalCents`, `montantCents`, `montantRembourseCents`). |
| **Produit et prix séparés** | `Cours` porte `prixSessionCents` par session/année; `InscriptionEleve` fige le tarif payé. |
| **Commande figée (snapshot)** | `InscriptionEleve` copie `nomCoursSnapshot`, `prixInscriptionCents`, `rabaisCents`, `tpsCents` et `tvqCents` au moment de l'achat (RM-08). |
| **Machine à états (`enum`)** | `NomRole`, `JourSemaine`, `Saison`, `ModePaiement`, `StatutCommande`, `StatutInscription`, `StatutPaiement`, `StatutRemboursement`. |
| **Abonnement / Versements** | `Commande` stocke `stripeSubscriptionId? @unique`, `finPeriodeCourante?` et le statut `EN_COURS_VERSEMENTS` / `EN_RETARD`. |
| **On n'efface jamais** | `onDelete: Restrict` sur les relations vers `Commande`, `InscriptionEleve` et `Cours`; table dédiée `DemandeRemboursement` pour tracer chaque remboursement. |
| **Journal des webhooks** | Modèle `EvenementWebhook` avec `id String @id` (sans `@default`, recevant l'ID d'événement Stripe `evt_...`). |
| **Identifiants externes uniques** | `clerkId String? @unique`, `stripeCustomerId String? @unique`, `stripeCheckoutSessionId String? @unique`, `stripeSubscriptionId String? @unique`, `stripePaymentIntentId String? @unique`, `stripeRefundId String? @unique`. |
| **Index (`@@index`)** | Index sur toutes les clés étrangères (`compteId`, `commandeId`, `coursId`, `eleveId`) et sur les colonnes filtrées (`statut`, `expireLe`). |
| **Contrainte `CHECK` SQL** | Ajoutée dans la migration SQL initiale : `ALTER TABLE "Cours" ADD CONSTRAINT "cours_capacite_positive" CHECK ("capacite" > 0 AND "prixSessionCents" >= 0);` et `CHECK ("totalCents" >= 0)` sur `Commande`. |

---

## 8. Exigences non fonctionnelles

| ID | Catégorie | Exigence mesurable |
|---|---|---|
| **ENF-01** | Sécurité (PCI DSS) | Aucun numéro de carte bancaire, CVC ou date d'expiration ne transite par le serveur Next.js; 100 % de la saisie s'effectue sur Stripe Checkout (conformité SAQ A). |
| **ENF-02** | Sécurité (Webhooks & Secrets) | Toute requête reçue sur `/api/webhooks/stripe` est vérifiée via `stripe.webhooks.constructEvent` avec `STRIPE_WEBHOOK_SECRET`; 0 secret commité dans Git (`.env` ignoré). |
| **ENF-03** | Sécurité (Contrôle d'accès) | 100 % des Server Actions et routes API vérifient l'identité Clerk et le rôle (`PARENT`, `PROFESSEUR`, `ADMIN`) côté serveur avant toute lecture ou écriture. |
| **ENF-04** | Performance | Le catalogue des cours et le calcul du panier s'affichent en **moins de 1,5 seconde** (p95) et le endpoint webhook répond à Stripe en **moins de 3 secondes**. |
| **ENF-05** | Confidentialité (Loi 25) | **Données collectées :** Uniquement les nom, prénom, courriel, téléphone du parent et nom, prénom, date de naissance des élèves (strictement nécessaires à l'inscription), ainsi que, de façon facultative, un contact en cas d'urgence du parent (nom, téléphone, lien) pour joindre quelqu'un en cas d'urgence pendant un cours.<br>**Consentement :** Case explicite de consentement lors de la création des profils élèves (mineurs).<br>**Conservation et droit à l'effacement :** Les comptes inactifs peuvent être anonymisés sur demande (`anonymiseLe` rempli, données personnelles remplacées par des valeurs neutres), tout en conservant les commandes comptables anonymisées pendant 7 ans conformément aux lois fiscales.<br>**Responsable :** La directrice générale (Isabelle Charron) agit à titre de responsable de la protection des renseignements personnels.<br>**Hébergement hors Québec (ÉFVP) :** La base de données PostgreSQL est hébergée sur **Neon (région AWS US East — N. Virginia)**. Comme les données transitent et sont stockées hors du Québec, une **Évaluation des facteurs relatifs à la vie privée (ÉFVP)** doit être complétée et documentée par l'école avant toute mise en production réelle avec de vraies familles. |

---

## 9. Planification et rôles

### 9.1 Jalons par semaine (alignés sur les laboratoires)

| Semaine | Jalons et livrables | Stories associées |
|---|---|---|
| **Semaine 3** | Rédaction complète du cahier des charges, diagrammes Mermaid, maquettes des 6 écrans, schéma Prisma + migration Neon, configuration `CLAUDE.md`. | **Remise Lab 1** |
| **Semaine 4** | Mise en place de l'authentification Clerk (rôles multi-profils), CRUD des cours/salles (admin) et gestion des profils élèves. | US-01, US-02, US-03, US-13 |
| **Semaine 5** | Panier persistant, contrôle transactionnel des places (RM-01), moteur de calcul rabais 10 % + TPS/TVQ en cents (tests Vitest). | US-04, US-05, US-06 |
| **Semaine 6** | Intégration Stripe Checkout (paiement unique + mode versements mensuels >= 500 $) et route webhook sécurisée. | US-07, US-08 (**Remise Lab 2**) |
| **Semaine 7** | Gestion des échecs de paiement, période de grâce de 7 jours, portail client Stripe et envoi des reçus par courriel. | US-09, US-10 |
| **Semaine 8** | Module de demande et d'approbation des remboursements (`charge.refunded` + libération de place), espace professeur et rapports admin. | US-11, US-12, US-14, US-15 |
| **Semaine 9** | Tests de bout en bout, audit sécurité (Loi 25, secrets, rate-limiting) et déploiement final. | **Remise Lab 3** |

### 9.2 Répartition des rôles dans l'équipe

| Membre | Rôle principal | Responsabilités et stories attribuées |
|---|---|---|
| **Francis Boisvert** | Architecture, Paiement & Sécurité | Intégration Stripe Checkout (paiement unique & versements), webhooks sécurisés (`constructEvent`, idempotence), remboursements Stripe — **US-07, US-08, US-09**. |
| **Clément Laflamme** | Base de données & Logique métier | Schéma Prisma, migrations Neon, transactions ACID de capacité des cours, moteur de calcul rabais 10 % et taxes en cents (Vitest) — **US-04, US-05, US-13**. |
| **Mathieu Gosselin** | Interface Parent & Expérience (UX) | Maquettes, catalogue des cours, panier interactif, tunnel de confirmation et espace parent (profils élèves, récapitulatif) — **US-01, US-03, US-06**. |
| **Jean-Simon Cyr** | Remboursements & Espace Admin/Prof | Flux de demande et d'approbation des remboursements, libération des places, espace professeur (listes de présence) et rapports financiers — **US-11, US-12, US-14, US-15**. |
| **Émile Valade** | Authentification, Conformité Loi 25 & Qualité | Configuration Clerk et gestion multi-rôles (`PARENT`, `PROFESSEUR`, `ADMIN`), anonymisation Loi 25, historique des reçus et tests bout en bout — **US-02, US-10, US-16**. |

---

## 10. Technologie choisie

| Couche | Technologie retenue | Justification |
|---|---|---|
| **Front-end & Back-end** | **Next.js (App Router) + TypeScript** | Stack recommandée pour le cours; permet d'unifier les interfaces React, les Server Actions sécurisées et les Route Handlers pour les webhooks Stripe avec un typage strict de bout en bout. |
| **Base de données & ORM** | **PostgreSQL (Neon) + Prisma** | Continuité directe avec le dépôt existant (Option A); Prisma garantit la sécurité des types, les migrations versionnées et les transactions ACID indispensables pour éviter la surréservation des cours. |
| **Authentification** | **Clerk** | Délègue la gestion des mots de passe, sessions et OAuth (Google) hors de nos serveurs, tout en synchronisant l'identifiant unique `clerkId` avec nos rôles internes (`PARENT`, `PROFESSEUR`, `ADMIN`). |
| **Paiement** | **Stripe (Checkout, Subscriptions, Webhooks, Portail client)** | Répond nativement au modèle hybride (paiement unique + prélèvements mensuels automatiques), gère les remboursements via API et réduit notre périmètre PCI DSS au niveau minimal (SAQ A). |
| **Validation & Tests** | **Zod + Vitest** | Zod valide toutes les entrées serveur et variables d'environnement; Vitest assure les tests unitaires critiques sur l'arrondi des taxes en cents et les règles de remboursement. |

---

## 11. Journal d'utilisation de l'IA et configuration de l'agent

- **Journal d'utilisation de l'IA :** Consigné dans `docs/journal-ia.md` (contenant les entrées datées avec membre, outil, demande, ce qui a été gardé, ce qui a été corrigé et la vérification effectuée).
- **Instructions de l'agent :** Le fichier `CLAUDE.md` à la racine du dépôt définit le contexte du projet Studio Pirouette, les commandes (`npm run dev`, `npx prisma validate`, `npx vitest`), les règles métier (`RM-01` à `RM-12`) et l'interdiction stricte de manipuler des secrets ou d'utiliser des flottants pour l'argent.
- **Permissions de sécurité :** Le fichier `.claude/settings.json` bloque explicitement l'accès en lecture aux fichiers sensibles (`"deny": ["Read(./.env)", "Read(./.env.*)"]`).

---

## 12. Qualité de la rédaction, cohérence et traçabilité

- **Traçabilité des identifiants :** Chaque règle métier (`RM-01` à `RM-12`) et exigence non fonctionnelle (`ENF-01` à `ENF-05`) est directement liée aux *user stories* (`US-01` à `US-16`), aux critères d'acceptation et aux modèles Prisma.
- **Convention Git :** Chacun des 5 membres committe régulièrement avec son propre compte selon le format `type: description` (ex. `feat(paiement): US-08 calcul versements mensuels RM-04`).