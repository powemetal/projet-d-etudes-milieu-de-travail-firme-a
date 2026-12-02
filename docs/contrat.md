# Contrat de services — Firme Phoenix Reboot et Studio Pirouette

> **À rédiger par la firme (responsable conformité), à négocier avec le client, puis à faire signer dans Teams.**
> Fait partie du livrable J2 (10 %), avec le mandat, la soumission et l'avenant.
> Déposez-le dans `docs/contrat.md` de votre dépôt, par une pull request révisée.
>
> _Document pédagogique : ce contrat est fictif et n'a aucune valeur juridique. Les montants sont simulés._

**Comment utiliser ce gabarit**

- Remplacez tout ce qui est entre crochets.
- Là où vous voyez **Choisir :**, gardez une seule option et supprimez les autres. Chaque choix se négocie avec le client.
- Aucune clause ne se supprime. Si une clause ne s'applique pas, écrivez pourquoi.
- Le contrat doit rester cohérent avec votre fiche de validation, votre mandat et votre soumission.

|                       |                        |
| --------------------- | ---------------------- |
| **Numéro du contrat** | F16-11-2026-01         |
| **Version**           | 1.0                    |
| **Date de signature** | Lundi 16 novembre 2026 |

---

## 1. Les parties

**La firme :** Phoenix Reboot, représentée par Francis Boisvert, chargé de compte.

**Le client :** Studio Pirouette, représenté par Isabelle Charron, directrice.

Chaque partie désigne **une seule personne-ressource**. Toute communication officielle passe par ces deux personnes, dans le canal Teams firme-client.

|                                 | Firme            | Client           |
| ------------------------------- | ---------------- | ---------------- |
| **Personne-ressource**          | Francis Boisvert | Isabelle Charron |
| **Remplaçant en cas d'absence** | Clément Laflamme | Patrick Nguyen   |

## 2. L'objet du contrat

_En deux ou trois phrases : le problème du client et ce que la firme va livrer pour y répondre. Reprenez les mots du client._

Le client gère manuellement les horaires, les paiements, et les données des cours, ce qui engendre des erreurs. La firme livrera un site web offrant des outils facilitant la gestion de ces 3 points.

## 3. La portée

La firme livre un produit minimum viable (MVP) qui couvre **les trois user stories** approuvées dans la fiche de validation du 2 novembre 2026 (`docs/fiche-validation.md`).

| #   | User story (titre) | Ticket GitHub | Critères d'acceptation      |
| --- | ------------------ | ------------- | --------------------------- |
| US1 | Inscription        | #23           | Voir la fiche de validation |
| US2 | Paiement           | #24           | Voir la fiche de validation |
| US3 | Gestion des cours  | #25           | Voir la fiche de validation |

Les critères d'acceptation de la fiche de validation font partie du contrat. Ce sont eux qui servent à la recette.

**Hors portée.** Les éléments suivants ne font pas partie du contrat :

- Gestion des allergies et des conditions médicales des élèves
- Gestion avancée des horaires et des disponibilités des enseignants
- Système de communicationautomatique avec la clientèle

Tout ce qui n'est pas écrit dans la portée est hors portée.

## 4. Les livrables et l'échéancier

| Jalon             | Date                      | Ce que la firme remet                                   | Ce que le client fait                                                              |
| ----------------- | ------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Démo 1            | Lundi 30 novembre 2026    | Inscription, paiement et gestion des cours fonctionnels | Assiste à la démo et donne sa rétroaction                                          |
| Démo 2 et recette | Lundi 7 décembre 2026     | MVP déployé à une URL accessible                        | Teste le MVP selon les critères d'acceptation et signe le procès-verbal de recette |
| Livraison finale  | Vendredi 11 décembre 2026 | MVP corrigé et documentation de livraison               | Confirme la réception                                                              |

La documentation de livraison comprend : le guide d'utilisation, la procédure d'installation, la liste des licences des dépendances et les limites connues.

## 5. Le prix et le paiement

|                              |                          |
| ---------------------------- | ------------------------ |
| **Prix total**               | 4500 $ (avant taxes)     |
| **Budget plafond du client** | 6000 $                   |
| **Type de prix**             | _One shot_, 3 versements |

_Le prix doit correspondre à votre soumission. S'il a changé pendant la négociation, expliquez pourquoi à l'annexe A._

**Calendrier des paiements :**

| Paiement        | Montant | Condition                      |
| --------------- | ------- | ------------------------------ |
| À la signature  | 1485$   | Contrat signé                  |
| Après la démo 1 | 1485$   | Démo tenue                     |
| À la recette    | 1530$   | Procès-verbal de recette signé |

**Ce qui n'est pas inclus dans le prix :** hébergement après la livraison, nom de domaine, maintenance

## 6. Les obligations de la firme

La firme s'engage à :

- livrer les trois user stories selon les critères d'acceptation et l'échéancier ;
- informer le client de tout retard ou problème **dès qu'elle en a connaissance**, par écrit ;
- envoyer un compte rendu écrit après chaque rencontre, dans un délai de 24 h ;
- utiliser uniquement des données fictives pendant le développement et les tests ;
- donner une formation pour utiliser le site web après la livraison

## 7. Les obligations du client

Le client s'engage à :

- répondre aux messages de la firme **dans un délai de 48 heures** ;
- assister aux deux démos ;
- nous laisser le soin de choisir le logo et descriptions nécessaires pour le site ;
- approuver ou refuser les livrables en se basant sur les critères d'acceptation ;

Si le client ne répond pas dans le délai prévu, la firme poursuit avec son hypothèse la plus raisonnable et la consigne par écrit.

## 8. Les demandes de changement

Toute demande qui modifie la portée, le prix ou l'échéancier passe par un **avenant** écrit, signé par les deux parties avant le début du travail.

1. Le client fait sa demande par écrit dans le canal Teams.
2. La firme répond dans un délai de 48 h avec son effet sur le prix, sur l'échéancier et sur les user stories déjà prévues.
3. Les deux parties signent l'avenant, ou la demande est reportée à une phase ultérieure.

Aucun changement n'est accepté verbalement.

## 9. La recette et l'acceptation

- La recette a lieu le 7 décembre 2026. Le client teste chaque critère d'acceptation et note le résultat dans le procès-verbal de recette.
- Un critère respecté est accepté. Un critère non respecté est une **anomalie**, que la firme corrige avant la livraison finale.
- Une demande qui ne correspond à aucun critère d'acceptation n'est pas une anomalie : c'est une demande de changement (clause 8).
- Sans réponse du client dans un délai de 3 jours après la livraison finale, les livrables sont réputés acceptés.

## 10. La propriété intellectuelle

Au paiement complet, le client devient propriétaire du code écrit pour ce projet.

Dans les deux cas :

- la firme conserve ses outils, ses méthodes et son code générique réutilisable ;
- les composants open source restent soumis à leur propre licence. La firme en remet la liste à la livraison et n'utilise aucune licence incompatible avec l'usage prévu par le client ;
- la firme garantit que le code livré ne copie pas le code, les contenus ou le design d'un tiers sans autorisation ;
- la firme peut citer le client et montrer le projet dans son portfolio.

## 11. La confidentialité

Chaque partie garde confidentiels les renseignements de l'autre qu'elle apprend pendant le projet : courriel, adresse postale, nom, conditions médicales. Cette obligation se poursuit pendant 2 ans après la fin du contrat.

Elle ne couvre pas ce qui est déjà public ni ce que la loi oblige à divulguer.

## 12. Les renseignements personnels (Loi 25)

_Reprenez la ligne « Renseignements personnels recueillis » de chaque user story de votre fiche de validation._

| Renseignement recueilli par le MVP                                                    | À quoi il sert                          | Qui y a accès                                 | Durée de conservation                                           |
| ------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------- | --------------------------------------------------------------- |
| Prénom et nom de l'enfant                                                             | Enregistrer les noms dans le sytème     | Administration, professeurs assignés au cours | Durée du cours pour le prof, indéfiniment pour l'administration |
| Nom et prénom du parent, nom et prénom de l'enfant, adresse postale, adresse courriel | Pour effectuer une transaction bancaire | Le service tiers de paiement                  | 10 ans                                                          |
| Noms des professeurs                                                                  | Afficher leur nom dans l'horaire        | Élève et administration                       | Durée du cours pour l'élève, indéfiniment pour l'administration |

- **Responsable de la protection des renseignements personnels chez le client :** Isabelle Charron, Directrice
- **Responsable conformité de la firme :** Émile Valade
- La firme recueille seulement les renseignements nécessaires aux trois user stories.
- Le consentement est obtenu ainsi : formulaire de consentement.
- Les données sont hébergées chez Neon, dans la Virginie du Nord, É.U.
- Pendant le projet, **aucune donnée réelle** n'est utilisée. Le client ne transmet à la firme aucun renseignement sur ses vrais clients.
- En cas d'incident de confidentialité, la partie qui le constate avise l'autre par écrit dans un délai de 24 h. Les parties se partagent ainsi la suite : évaluation du risque, registre des incidents, avis à la Commission d'accès à l'information et aux personnes touchées.

## 13. L'usage de l'intelligence artificielle

- La firme peut utiliser des outils d'IA pour l'aider à écrire le code et les documents.
- Aucune des parties ne verse de renseignements personnels ou confidentiels dans un outil d'IA public.
- La firme révise tout ce qu'un outil d'IA produit et en reste responsable.
- La politique d'usage de l'IA de la firme (`docs/politique-ia.md`) sera remise au client le 20 novembre 2026 et s'ajoutera au contrat.

## 14. La garantie et la responsabilité

- La firme corrige sans frais les anomalies signalées dans un délai de 3 jours après la livraison finale.
- La garantie ne couvre pas : les modifications faites par le client ou par un tiers, les nouvelles fonctionnalités, les pannes de l'hébergeur.
- La responsabilité de la firme est limitée à 4500$.

## 15. La fin du contrat

- Le contrat se termine à l'acceptation de la livraison finale.
- Une partie peut y mettre fin avant, par écrit, avec un préavis de 5 jours, si l'autre ne respecte pas ses obligations et ne corrige pas la situation.
- Dans ce cas, le client paie le travail fait jusqu'à cette date, et la firme remet ce qui est terminé.

## 16. Les différends

En cas de désaccord, les parties suivent ces étapes dans l'ordre :

1. une discussion entre les deux personnes-ressources ;
2. une rencontre entre le chef de projet de la firme et le décideur du client ;
3. une médiation par l'enseignant.

Le contrat est régi par les lois du Québec.

---

## 17. Les signatures

Les parties signent **par écrit dans Teams**. Le chargé de compte publie le contrat (lien vers la version fusionnée dans `main`) dans le canal client. Le décideur du client répond, puis le chargé de compte :

> « J'accepte le contrat F16-11-2026-01, version 1.0, du 16 novembre 2026. — [Nom], [fonction] »

|                                | Firme | Client |
| ------------------------------ | ----- | ------ |
| **Signé par**                  |       |        |
| **Fonction**                   |       |        |
| **Date et heure**              |       |        |
| **Lien vers le message Teams** |       |        |

- [ ] Contrat relu par un coéquipier et fusionné dans `main` par une pull request
- [ ] Signature du client reçue dans Teams
- [ ] Signature de la firme publiée dans Teams
- [ ] Ticket « Contrat » fermé

Après la signature, le contrat ne se modifie plus. Tout changement passe par un avenant (clause 8).

---

## Annexe A — Journal de la négociation

_À remplir pendant la négociation. Notez chaque point discuté, même ceux où vous n'avez rien cédé. Ce journal sert à l'évaluation du J2._

| #   | Clause | Ce que la firme proposait | Ce que le client demandait              | Ce qui a été convenu | Pourquoi                                                                                                     |
| --- | ------ | ------------------------- | --------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | 5      | 4500$                     | 4000$                                   | 4500$                | Car nous avons respecté le budget du client et avons rempli les trois fonctionnalités principales            |
| 2   | 6      | Rien                      | Une formation pour utiliser le site web | Formation            | Car les clients ne sont pas très à l'aise avec l'informatique et ont cédé sur le prix                        |
| 3   | 3      | 3 user stories            | 4 user stories                          | 3 user stories       | Les fonctionnalités supplémentaires demandées n'étaient pas nécessaire au MVP et allaient retarder la remise |

## Annexe B — Documents liés

| Document                      | Emplacement                |
| ----------------------------- | -------------------------- |
| Fiche de validation approuvée | `docs/fiche-validation.md` |
| Politique d'usage de l'IA     | `docs/politique-ia.md`     |
