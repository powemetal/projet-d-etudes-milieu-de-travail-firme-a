# Avenant n° 1 au contrat de développement — Studio Pirouette

| | |
|---|---|
| **Fournisseur** | Phoenix Reboot (Firme A) |
| **Client** | Studio Pirouette, représenté par Mme Charron |
| **Contrat visé** | Contrat de développement de la plateforme d'inscription en ligne Studio Pirouette (clause 8 : modifications de la portée) |
| **Date de présentation** | Jeudi 3 décembre 2026 |
| **Origine de la demande** | Démonstration n° 1 du lundi 30 novembre 2026 (voir le compte rendu envoyé au client) |

---

## 1. Objet de l'avenant

Lors de la démonstration n° 1, Mme Charron a indiqué que le message de confirmation affiché après l'ajout d'un cours au panier est trop petit et difficile à remarquer. Elle a demandé :

> Une confirmation d'ajout au panier plus visible : un panneau qui s'ouvre sur le côté, comme sur Amazon, pour voir la liste de ses inscriptions avant de payer.

Cette fonctionnalité ne fait pas partie des user stories retenues au contrat (US1 Inscription, US2 Paiement, US3 Gestion des cours). Le présent avenant l'ajoute à la portée du contrat.

## 2. Description de la fonctionnalité ajoutée

### US4 — Panneau latéral du panier

En tant que parent, je veux voir clairement ce que je viens d'ajouter à mon panier et la liste de mes inscriptions, sans quitter la page des cours, afin de vérifier mes choix avant de payer.

**Critères d'acceptation** (ils serviront à la recette) :

- [ ] Étant donné que je suis sur la page des cours, quand j'ajoute un cours au panier pour un de mes enfants, alors un panneau s'ouvre sur le côté droit de l'écran et indique clairement le cours ajouté.
- [ ] Étant donné que le panneau est ouvert, quand je le consulte, alors je vois la liste de toutes mes inscriptions en attente : le nom de l'enfant, le cours, le jour et l'heure, ainsi que le sous-total.
- [ ] Étant donné que le panneau est ouvert sur un ordinateur, quand je clique ailleurs sur la page ou que je continue à consulter les cours, alors le panneau reste ouvert à côté de la liste des cours, sans la cacher.
- [ ] Étant donné que le panneau est ouvert, quand j'ajoute un autre cours au panier, alors la liste du panneau se met à jour immédiatement avec ce cours.
- [ ] Étant donné que le panneau est ouvert, quand je clique sur « Voir le panier et payer », alors je suis dirigé vers la page du panier.
- [ ] Étant donné que j'utilise un téléphone cellulaire, quand j'ajoute un cours au panier, alors le panneau s'affiche par-dessus la page, reste lisible et se ferme seulement avec son bouton « Fermer », pour que je puisse revenir aux cours.

### Ce qui ne change pas

- Le calcul du rabais de 10 % pour plusieurs enfants, des taxes et du total reste fait par le système, comme prévu au contrat. Le panneau ne fait qu'afficher ces informations.
- La page du panier et le paiement en ligne (US2) restent tels que prévus au contrat.
- Aucun nouveau renseignement personnel n'est recueilli : le panneau affiche seulement les prénoms et noms des enfants déjà enregistrés dans le compte du parent.

### Hors de cet avenant

- Modifier ou retirer une inscription directement dans le panneau (cela reste possible sur la page du panier).
- Toute autre modification de l'apparence du site.

## 3. Prix

| Élément | Montant |
|---|---|
| Panneau latéral du panier (US4), avant taxes | 650,00 $ |
| TPS (5 %) | 32,50 $ |
| TVQ (9,975 %) | 64,84 $ |
| **Total, taxes incluses** | **747,34 $** |

Ce montant s'ajoute au prix prévu au contrat initial. Il est payable selon les mêmes modalités de paiement que le contrat.

## 4. Échéancier

| Étape | Date |
|---|---|
| Signature de l'avenant | Jeudi 3 décembre 2026 |
| Démonstration n° 2 (avancement du panneau présenté si prêt) | Lundi 7 décembre 2026 |
| Livraison finale, panneau inclus | Vendredi 11 décembre 2026 |

L'ajout de cette fonctionnalité **ne retarde pas** la date de livraison finale prévue au contrat. Les user stories US1, US2 et US3 restent prioritaires : si un imprévu menaçait leur livraison, la firme en avisera le client par écrit dans les 24 heures, avant de poursuivre le travail sur le panneau.

## 5. Autres dispositions

Toutes les autres clauses du contrat initial demeurent inchangées et s'appliquent au présent avenant. En cas de contradiction entre le contrat et cet avenant, l'avenant a préséance pour ce qui concerne la fonctionnalité décrite à la section 2.

Si le client ne signe pas cet avenant, la fonctionnalité n'est pas développée et le contrat initial s'applique tel quel, sans frais.

## 6. Signatures

| Pour Studio Pirouette | Pour Phoenix Reboot |
|---|---|
| Nom : Mme Charron | Nom : Francis Boisvert, chargé de compte |
| Signature : ____________________ | Signature : ____________________ |
| Date : ____________________ | Date : ____________________ |
