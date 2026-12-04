# Procès-verbal de recette — Studio Pirouette

|                                   |                                                                      |
| --------------------------------- | -------------------------------------------------------------------- |
| **Contrat visé**                  | F16-11-2026-01, version 1.0, du lundi 16 novembre 2026 (clause 9)    |
| **Firme**                         | Phoenix Reboot, représentée par Francis Boisvert, chargé de compte   |
| **Client**                        | Studio Pirouette, représenté par Isabelle Charron, directrice        |
| **Date de la recette**            | Lundi 7 décembre 2026 (démonstration n° 2)                           |
| **URL de l'application déployée** | https://studio-pirouette.vercel.app/                                 |
| **Portée**                        | US1 Inscription, US2 Paiement, US3 Gestion des cours                 |

L'avenant n° 1 (US4, panneau latéral du panier) n'a pas été signé dans le délai prévu. Selon sa section 5, la fonctionnalité n'est pas développée et le contrat initial s'applique tel quel. US4 ne fait donc pas partie de cette recette.

---

## 1. Comment remplir ce procès-verbal

- Le client teste chaque critère d'acceptation de la fiche de validation, recopié mot pour mot ci-dessous, sur l'application déployée.
- Pour chaque critère, il coche **Accepté** ou **Anomalie** et peut ajouter un commentaire.
- Un critère respecté est accepté. Un critère non respecté est une **anomalie**, que la firme corrige avant la livraison finale du vendredi 11 décembre 2026 (clause 9).
- Une demande qui ne correspond à aucun critère d'acceptation n'est pas une anomalie : c'est une demande de changement (clause 8). Elle est notée à la section 4, sans effet sur la recette.

---

## 2. Résultats par critère

### US1 — Inscription

En tant que parent, je veux inscrire un ou plusieurs enfants à leurs cours en ligne, afin d'éviter une file d'attente au secrétariat.

| #     | Critère d'acceptation | Accepté | Anomalie | Commentaire |
| ----- | --------------------- | :-----: | :------: | ----------- |
| 1.1 | Étant donné qu'il reste de la place dans le cours choisi, quand j'inscris un enfant associé à mon compte, alors le cours est ajouté au panier en attente de paiement. | ☐ | ☐ | |
| 1.2 | Étant donné que le cours choisi n'a plus de place disponible, quand j'essaie d'y inscrire mon enfant, alors un message m'indique que le cours est complet | ☐ | ☐ | |
| 1.3 | Étant donné que les profils de mes enfants sont déjà enregistrés dans mon compte parent, quand je sélectionne plusieurs enfants pour les inscrire à des cours (ex. ballet, jazz ou hip-hop), alors leurs informations sont appliquées automatiquement sans que j'aie à les ressaisir. | ☐ | ☐ | |

### US2 — Paiement

En tant que parent, je veux payer en ligne les inscriptions aux cours choisis, afin de confirmer la participation de mes enfants.

| #     | Critère d'acceptation | Accepté | Anomalie | Commentaire |
| ----- | --------------------- | :-----: | :------: | ----------- |
| 2.1 | Étant donné que les informations de facturation sont valides, quand je procède au paiement, alors une confirmation s'affiche à l'écran et je reçois un courriel contenant le reçu détaillé. | ☐ | ☐ | |
| 2.2 | Étant donné que la transaction est refusée par la passerelle de paiement, quand je tente de payer, alors un message d'erreur m'indique que le paiement a échoué et mon panier demeure accessible. | ☐ | ☐ | |
| 2.3 | Étant donné que j'inscris plus d'un enfant à un ou plusieurs cours, quand j'accède au paiement, alors un rabais multi-enfants de 10 % est appliqué automatiquement sur la facture. | ☐ | ☐ | |
| 2.4 | Étant donné que le montant total de la facture dépasse le seuil défini (ex. : 500 $), quand je passe à la caisse, alors l'option de fractionner le solde en plusieurs versements mensuels m'est offerte et sélectionnable. | ☐ | ☐ | |

Note sur le critère 2.1 : l'application fonctionne avec le mode test de Stripe, qui n'envoie pas les reçus automatiquement. Pendant la recette, le reçu Stripe est envoyé depuis le tableau de bord Stripe à l'adresse du parent de démonstration (voir `docs/scenario-demo-2.md`). En mode réel, Stripe l'envoie de lui-même.

### US3 — Gestion des cours

En tant qu'administrateur au Studio Pirouette, je veux créer et gérer les cours donnés afin de définir la capacité d'un cours et attribuer un professeur.

| #     | Critère d'acceptation | Accepté | Anomalie | Commentaire |
| ----- | --------------------- | :-----: | :------: | ----------- |
| 3.1 | Étant donné que je suis connecté en tant qu'administrateur, quand je crée un nouveau cours en y indiquant son nom, sa capacité maximale, le professeur assigné, la plage horaire et la salle choisie, alors le cours est enregistré et disponible dans le catalogue. | ☐ | ☐ | |
| 3.2 | Étant donné qu'un cours existe déjà dans le système, quand je modifie le cours, alors les changements sont mis à jour et pris en compte en temps réel. | ☐ | ☐ | |

---

## 3. Bilan

| User story            | Critères acceptés | Anomalies |
| --------------------- | :---------------: | :-------: |
| US1 Inscription       |       / 3         |           |
| US2 Paiement          |       / 4         |           |
| US3 Gestion des cours |       / 2         |           |
| **Total**             |     **/ 9**       |           |

**Anomalies à corriger avant la livraison finale (vendredi 11 décembre 2026) :**

| Critère | Description de l'anomalie | Ticket GitHub |
| ------- | ------------------------- | ------------- |
|         |                           |               |

---

## 4. Demandes de changement notées pendant la recette

Ces demandes ne correspondent à aucun critère d'acceptation. Elles ne sont pas des anomalies et ne changent pas le résultat de la recette. Si le client souhaite y donner suite, elles suivent la clause 8 du contrat.

| # | Demande du client | Suite proposée |
| - | ----------------- | -------------- |
|   |                   |                |

---

## 5. Signatures

Les parties signent **par écrit dans Teams**, comme pour le contrat (clause 17). Le chargé de compte publie le procès-verbal rempli (lien vers la version dans `main`) dans le canal client. La décideuse du client répond, puis le chargé de compte :

> « J'accepte le procès-verbal de recette du contrat F16-11-2026-01, du 7 décembre 2026. — [Nom], [fonction] »

La signature du procès-verbal par le client déclenche le paiement « À la recette » de 1 530 $ (clause 5). Les anomalies notées à la section 3 sont corrigées sans frais avant la livraison finale.

|                                | Firme | Client |
| ------------------------------ | ----- | ------ |
| **Signé par**                  |       |        |
| **Fonction**                   |       |        |
| **Date et heure**              |       |        |
| **Lien vers le message Teams** |       |        |

- [ ] Procès-verbal relu par un coéquipier et mergé dans `main` avant la démo
- [ ] Résultats notés pendant la recette et version remplie mergée dans `main`
- [ ] Signature du client reçue dans Teams
- [ ] Signature de la firme publiée dans Teams
- [ ] Un ticket ouvert pour chaque anomalie
