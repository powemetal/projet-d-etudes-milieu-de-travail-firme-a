# Avenant n° 1 au contrat de services — Studio Pirouette

| | |
|---|---|
| **Numéro de l'avenant** | F16-11-2026-01-A1, version 1.1 |
| **Révision** | Version 1.1 du jeudi 3 décembre 2026 : prix ramené de 650 $ à 500 $ avant taxes à la demande du client (réponse d'Isabelle Charron à la version 1.0), critères d'acceptation inchangés |
| **Statut** | **Non signé, abandonné le vendredi 4 décembre 2026.** Le client n'a pas signé dans le délai prévu. Selon la section 5, US4 n'est pas développée et le contrat initial s'applique tel quel, sans frais (ticket #131). |
| **Firme** | Phoenix Reboot (Firme A), représentée par Francis Boisvert, chargé de compte |
| **Client** | Studio Pirouette, représenté par Isabelle Charron, directrice |
| **Contrat visé** | Contrat de services F16-11-2026-01, version 1.0, du lundi 16 novembre 2026 (clause 8 : les demandes de changement) |
| **Date de présentation** | Jeudi 3 décembre 2026 |
| **Origine de la demande** | Démonstration n° 1 du lundi 30 novembre 2026, demande consignée par écrit dans le compte rendu publié dans le canal Teams firme-client |
| **Réponse de la firme** | Mercredi 2 décembre 2026, dans le délai de 48 h prévu à la clause 8 |

---

## 1. Objet de l'avenant

Lors de la démonstration n° 1, Isabelle Charron a indiqué que le message de confirmation affiché après l'ajout d'un cours au panier est trop petit et difficile à remarquer. Elle a demandé :

> Une confirmation d'ajout au panier plus visible : un panneau qui s'ouvre sur le côté, comme sur Amazon, pour voir la liste de ses inscriptions avant de payer.

Cette fonctionnalité ne fait pas partie des user stories retenues au contrat (clause 3 : US1 Inscription, US2 Paiement, US3 Gestion des cours). Le présent avenant l'ajoute à la portée du contrat sous le nom US4.

En plus de la demande du client, les critères de la section 2 prévoient le retrait d'une inscription directement dans le panneau et la fermeture du panneau quand on quitte la page des cours ou que le panier est vide. Ces ajouts sont inclus dans le prix de la section 3.

En signant cet avenant, le client confirme par écrit sa demande, comme l'exige la clause 8.

## 2. Description de la fonctionnalité ajoutée

### US4 — Panneau latéral du panier

| # | User story (titre) | Ticket GitHub | Critères d'acceptation |
|---|---|---|---|
| US4 | Panneau latéral du panier | #127 | Ci-dessous |

En tant que parent, je veux voir clairement ce que je viens d'ajouter à mon panier et la liste de mes inscriptions, sans quitter la page des cours, afin de vérifier mes choix avant de payer.

**Critères d'acceptation** (ils serviront à la recette de US4, voir la section 4) :

- [ ] Étant donné que je suis sur la page des cours, quand j'ajoute un cours au panier pour un de mes enfants, alors un panneau s'ouvre sur le côté droit de l'écran et indique clairement le cours ajouté.
- [ ] Étant donné que le panneau est ouvert, quand je le consulte, alors je vois la liste de toutes mes inscriptions en attente : le nom de l'enfant, le cours, le jour et l'heure, ainsi que le sous-total.
- [ ] Étant donné que le panneau est ouvert, quand je navigue sur une autre page que celle des cours, alors le panneau se referme.
- [ ] Étant donné que le panneau est ouvert, quand je clique sur « Retirer » à côté d'une inscription, alors le site me demande de confirmer le retrait.
- [ ] Étant donné que le site me demande de confirmer le retrait, quand je confirme, alors l'inscription disparaît du panneau et le sous-total se met à jour immédiatement.
- [ ] Étant donné que le site me demande de confirmer le retrait, quand j'annule, alors l'inscription reste dans mon panier.
- [ ] Étant donné que le panneau est ouvert, quand je retire la dernière inscription de mon panier, alors le panneau se referme.
- [ ] Étant donné que le panneau est ouvert sur un ordinateur, quand je clique ailleurs sur la page ou que je continue à consulter les cours, alors le panneau reste ouvert à côté de la liste des cours, sans la cacher.
- [ ] Étant donné que le panneau est ouvert, quand j'ajoute un autre cours au panier, alors la liste du panneau se met à jour immédiatement avec ce cours.
- [ ] Étant donné que le panneau est ouvert, quand je clique sur « Voir le panier et payer », alors je suis dirigé vers la page du panier.
- [ ] Étant donné que j'utilise un téléphone cellulaire, quand j'ajoute un cours au panier, alors le panneau s'affiche par-dessus la page, reste lisible et ne se ferme pas si je touche la page derrière lui ; je le ferme avec son bouton « Fermer » pour revenir aux cours.

### Ce qui ne change pas

- Le calcul du rabais de 10 % pour plusieurs enfants, des taxes et du total reste fait par le système, comme prévu au contrat. Le panneau ne fait qu'afficher ces informations.
- La page du panier et le paiement en ligne (US2) restent tels que prévus au contrat.
- Le paiement en plusieurs versements mensuels, prévu à US2 dans la fiche de validation, reste inclus au contrat, sans frais supplémentaires. Le panneau ne le remplace pas et ne retarde pas sa livraison. Le choix entre le paiement unique et les versements se fait toujours au moment de passer à la caisse, pas dans le panneau.
- Aucun nouveau renseignement personnel n'est recueilli : le panneau affiche seulement les prénoms et noms des enfants déjà enregistrés dans le compte du parent.

### Hors de cet avenant

- Toute autre modification de l'apparence du site.

## 3. Prix

| Élément | Montant |
|---|---|
| Panneau latéral du panier (US4), avant taxes | 500,00 $ |
| TPS (5 %) | 25,00 $ |
| TVQ (9,975 %) | 49,88 $ |
| **Total, taxes incluses** | **574,88 $** |

Ce montant s'ajoute au prix prévu au contrat initial (4 500 $ avant taxes), pour un nouveau total de 5 000 $ avant taxes, sous le budget plafond de 6 000 $ (clause 5).

**Paiement :** un seul versement de 574,88 $, payable à l'acceptation de US4 (section 4). Le calendrier des trois versements du contrat initial ne change pas.

## 4. Échéancier

| Étape | Date |
|---|---|
| Signature de l'avenant | Jeudi 3 décembre 2026 |
| Démonstration n° 2 et recette de US1, US2 et US3 (avancement du panneau présenté si prêt) | Lundi 7 décembre 2026 |
| Livraison finale, panneau inclus, et recette de US4 | Vendredi 11 décembre 2026 |

L'ajout de cette fonctionnalité **ne retarde pas** la date de livraison finale prévue au contrat. Les user stories US1, US2 et US3 restent prioritaires : si un imprévu menaçait leur livraison, la firme en informe le client par écrit **dès qu'elle en a connaissance** (clause 6), avant de poursuivre le travail sur le panneau.

**Recette de US4.** US4 n'est pas évaluée à la recette du 7 décembre et son état ce jour-là ne peut pas servir à refuser la recette de US1, US2 et US3. Le client teste US4 à la livraison finale selon les critères de la section 2 et note le résultat dans un procès-verbal. Les règles de la clause 9 s'appliquent : un critère non respecté est une anomalie que la firme corrige dans le délai de garantie de la clause 14, et sans réponse du client dans les 3 jours suivant la livraison finale, US4 est réputée acceptée.

## 5. Autres dispositions

Toutes les autres clauses du contrat initial demeurent inchangées et s'appliquent au présent avenant. En particulier, US4 est couverte par la garantie de la clause 14 au même titre que US1, US2 et US3, et la limite de responsabilité de la firme reste fixée à 4 500 $. En cas de contradiction entre le contrat et cet avenant, l'avenant a préséance pour ce qui concerne la fonctionnalité décrite à la section 2.

Si le client ne signe pas cet avenant, la fonctionnalité n'est pas développée et le contrat initial s'applique tel quel, sans frais.

## 6. Signatures

Comme le contrat (clause 17), l'avenant se signe **par écrit dans Teams**. Le chargé de compte publie l'avenant (lien vers la version fusionnée dans `main`) dans le canal client. La décideuse du client répond, puis le chargé de compte :

> « J'accepte l'avenant F16-11-2026-01-A1, version 1.1, au contrat F16-11-2026-01. — [Nom], [fonction] »

| | Firme | Client |
|---|---|---|
| **Signé par** | Non signé (avenant abandonné) | Non signé (avenant abandonné) |
| **Fonction** | Chargé de compte | Directrice |
| **Date et heure** | | |
| **Lien vers le message Teams** | | |

> **Avenant abandonné.** Faute de signature du client dans le délai prévu, cet avenant n'est jamais entré en vigueur. Il est conservé comme trace de la négociation (demande de changement de la démo 1, clause 8).

Après la signature, l'avenant ne se modifie plus. Tout autre changement passe par un nouvel avenant (clause 8).
