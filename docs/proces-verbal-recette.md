# Procès-verbal de recette — Phoenix Reboot pour Studio Pirouette

> Rempli **pendant la recette du vendredi 11 décembre 2026**, par le client, avec la firme.
> La firme dépose la version finale dans `docs/proces-verbal-recette.md`. Le client la signe dans Teams d'ici **ce soir, 23 h 59** (clause 9 du contrat).

| **Contrat**                              | F16-11-2026-01, version 1.0 (avenant n° 1 abandonné, non signé)                                                                                                                                                                                                       |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **URL testée**                           | [https://studio-pirouette.vercel.app/](https://studio-pirouette.vercel.app/ "https://studio-pirouette.vercel.app/")                                                                                                                                             |
| **Version testée** (commit ou étiquette) | [9b22593](https://github.com/powemetal/projet-d-etudes-milieu-de-travail-firme-a/commit/9b225932201a232d820feae5563b3a964547ddd0) |
| **Présents (client)**                    | Tout le monde                                                                                                                                                                                                                                                   |
| **Présents (firme)**                     | Tout le monde                                                                                                                                                                                                                                                   |

## 1. Les règles

- Le **client** tient la souris. La firme ne touche pas au clavier, sauf si le client le lui demande.
- Chaque critère d'acceptation du contrat est testé, **un à la fois**, et reçoit un résultat :
  - **Respecté** : le critère est accepté ;
  - **Anomalie** : le critère n'est pas respecté. La firme le corrige avant la livraison finale du 11 décembre.
- Une remarque qui ne correspond à **aucun critère** n'est pas une anomalie : c'est une demande de changement (clause 8). Elle va dans la section 3.

## 2. Les critères d'acceptation

| #   | User story                    | Critère d'acceptation (copié du contrat)                                                                                                                                                                                                                                              | Résultat            | Commentaire du client |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --------------------- |
| 1.1 | US1                           | Étant donné qu'il reste de la place dans le cours choisi, quand j'inscris un enfant associé à mon compte, alors le cours est ajouté au panier en attente de paiement.                                                                                                                 | Respecté            |                       |
| 1.2 | US1                           | Étant donné que le cours choisi n'a plus de place disponible, quand j'essaie d'y inscrire mon enfant, alors un message m'indique que le cours est complet                                                                                                                             | Respecté            |                       |
| 1.3 | US1                           | Étant donné que les profils de mes enfants sont déjà enregistrés dans mon compte parent, quand je sélectionne plusieurs enfants pour les inscrire à des cours (ex. ballet, jazz ou hip-hop), alors leurs informations sont appliquées automatiquement sans que j'aie à les ressaisir. | Respecté            |                       |
| 2.1 | US2                           | Étant donné que les informations de facturation sont valides, quand je procède au paiement, alors une confirmation s'affiche à l'écran et je reçois un courriel contenant le reçu détaillé.                                                                                           | Respecté            |                       |
| 2.2 | US2                           | Étant donné que la transaction est refusée par la passerelle de paiement, quand je tente de payer, alors un message d'erreur m'indique que le paiement a échoué et mon panier demeure accessible.                                                                                     | Respecté            |                       |
| 2.3 | US2                           | Étant donné que j'inscris plus d'un enfant à un ou plusieurs cours, quand j'accède au paiement, alors un rabais multi-enfants de 10 % est appliqué automatiquement sur la facture.                                                                                                    | Respecté            |                       |
| 2.4 | US2                           | Étant donné que le montant total de la facture dépasse le seuil défini (ex. : 500 $), quand je passe à la caisse, alors l'option de fractionner le solde en plusieurs versements mensuels m'est offerte et sélectionnable.                                                            | Respecté            |                       |
| 3.1 | US3                           | Étant donné que je suis connecté en tant qu'administrateur, quand je crée un nouveau cours en y indiquant son nom, sa capacité maximale, le professeur assigné, la plage horaire et la salle choisie, alors le cours est enregistré et disponible dans le catalogue.                  | Respecté            |                       |
| 3.2 | US3                           | Étant donné qu'un cours existe déjà dans le système, quand je modifie le cours, alors les changements sont mis à jour et pris en compte en temps réel.                                                                                                                                | Respecté            |                       |
| A.1 | Avenant n° 1 (s'il y en a un) | Sans objet : avenant abandonné, non signé                                                                                                                                                                                                                                                                                   | Sans objet          |                       |

## 3. Les demandes hors critères

*À ne pas corriger gratuitement. Chacune devient un ticket `demande-client`, puis un avenant ou une phase 2.*

| #   | Demande du client (mot pour mot) | Ticket | Suite proposée par la firme |
| --- | -------------------------------- | ------ | --------------------------- |
| —   | Aucune                           | —      | —                           |

## 4. Les anomalies à corriger

| #   | Critère | Ticket GitHub (`anomalie`) | Responsable (firme) | Corrigée le |
| --- | ------- | -------------------------- | ------------------- | ----------- |
| —   | Aucune  | —                          | —                   | —           |

## 5. La décision du client

Cochez une seule case.

- [ ] **Acceptée** : tous les critères sont respectés.
- [ ] **Acceptée avec réserves** : le MVP est accepté, à condition que les anomalies de la section 4 soient corrigées d'ici le **vendredi 11 décembre**.
- [ ] **Refusée** : une ou plusieurs user stories ne fonctionnent pas. Motif : …

## 6. Les signatures (dans Teams)

Le client copie cette phrase dans le canal firme-client :

> « Je confirme le procès-verbal de recette du contrat F16-11-2026-01, daté du 11 décembre 2026. Décision : [Acceptée / Acceptée avec réserves / Refusée]. — [Nom], [fonction] »

Le chargé de compte de la firme répond :

> « Reçu et confirmé pour Phoenix Reboot. Aucune anomalie n'a été relevée. — Francis Boisvert, chargé de compte »
