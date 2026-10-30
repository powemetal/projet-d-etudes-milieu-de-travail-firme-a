# Dossier de découverte — Firme Pheonix Reboot pour Studio Pirouette

> **Livrable d'équipe (J1)** : 10 %, avec la fiche de validation signée le lundi 2 novembre.
> **Remise :** ce fichier, dans `docs/` de votre dépôt, à la date annoncée par l'enseignant.
> **Sources :** vos deux comptes rendus (`docs/compte-rendu-entrevue-1.md` et `docs/compte-rendu-entrevue-2.md`). Chaque affirmation importante doit pouvoir s'appuyer sur ce que le client a **dit** ou **montré**.

| | |
|---|---|
| **Firme** | Pheonix Reboot |
| **Client** | Studio Pirouette |
| **Entrevues** | Découverte : lundi 26 octobre · Suivi : vendredi 30 octobre |
| **Chargé de compte** | Francis Boisvert |

---

## 1. Résumé (5 lignes au maximum)

*Qui est le client, quel est son vrai problème, et ce que nous proposons de régler en priorité.* 

    Le client est une école de danse située à Laval. Leur vrai problème est qu'ils doivent gérer les inscriptions et les horaires manuellement et téléphoner ou envoyer des courriels à chaque changement d'horaire. Ils voudraient gérer les inscriptions et paiements en ligne. Nous proposons de régler en priorité l'automatisation des inscriptions, le contrôle des places disponibles, le paiement en ligne avec options de versements, et l'accès sécurisé aux fiches médicales des élèves pour le personnel.

---

## 2. La situation actuelle

*Comment ça se passe aujourd'hui, étape par étape, avec quels outils ?*

| Étape | Qui | Outil | Problème observé |
|---|---|---|---|
| 1. | Clients/Administration | Téléphone / En personne | Les inscriptions sont faites à l'ancienne ; cela crée d'énormes files d'attente et de la désorganisation. |
| 2. | Clients/Administration | Carte de crédit/Cash/Chèque | Le paiement des clients est effectué manuellement en se déplaçant à l'établissement. |
| 3. | Clients/Administration | Courriel/Téléphone | Lors d'un changement à l'horaire, les clients sont contactés un par un, ce qui est long à faire. |
| 4. | Administration | Papier | Les données des cours (élèves, fiches médicales, présences) sont gérées sur papier et gardées à l'interne, ce qui engendre des erreurs. |

---

## 3. Les parties prenantes

| Personne | Rôle | Décide ? Utilise ? Est touchée ? | Ce qu'elle veut | Ce qui l'inquiète |
|---|---|---|---|---|
| Isabelle Charron | Directrice | Décide | Une image moderne/soignée, répartition des cours sans surplus, paiements en ligne. | [Info manquante] |
| Patrick Nguyen | Adjoint administratif | Décide / Utilise | Un système fluide, un suivi facile des inscriptions et paiements. | Les remboursements et les cas particuliers. |
| Mélanie Roy | Mère (Parent) | Est touchée / Utilise | [Info manquante] | La sécurité des informations personnelles de ses enfants. |
| Coralie Lemieux | Professeur de ballet | Utilise | La liste de présence, les informations sur la condition médicale et les allergies des élèves. | [Info manquante] |

**Qui a le dernier mot (budget, signature) :** Isabelle Charron

---

## 4. Les besoins

*Formulés du point de vue du client, sans solution technique. Une preuve par besoin : une citation, un fait, un chiffre.*

| # | Besoin | Pour qui | Preuve (citation ou fait) | Priorité |
|---|---|---|---|---|
| B1 | S'inscrire et gérer les places disponibles | Administration / Clients | Des classes sont débordées et d’autres non. Mme Charron veut comptabiliser combien de personnes sont inscrites | Essentiel |
| B2 | Payer en ligne avec versements et rabais | Clients | Possibilité d'avoir des paiements en ligne et paiement en plusieurs versements. Rabais de 10% à partir du deuxième enfant | Essentiel |
| B3 | Accéder aux fiches médicales des élèves | Professeurs | Coralie veut une liste de présences et une fiche médicale (allergies, conditions) pour chaque élève en format numérique | Essentiel |
| B4 | Simplifier la communication avec la clientèle | Administration | L'administration désire un portail de message entre école et parents | Important |
| B5 | Vendre des billets, costumes et afficher des photos | Clients / Administration | Mme Charron aimerait implémenter l'achat de billets en ligne pour les événements et une galerie de photos pour les spectacles | Plus tard |

---

## 5. Les contradictions et notre arbitrage

| Contradiction | Qui veut quoi | Notre proposition | Pourquoi |
|---|---|---|---|
| [Aucune contradiction mentionnée] | [Info manquante] | [Info manquante] | [Info manquante] |

---

## 6. Les contraintes

| Type | Ce que nous savons | Source |
|---|---|---|
| Budget | 6000$ pour le projet. | 1re rencontre (Financement) |
| Échéance | 15 décembre pour l’ouverture de la session d’hiver. | 2e rencontre (Question 8) |
| Outils déjà en place | Fonctionnement actuel entièrement basé sur du papier, téléphone et courriels. | 1re rencontre (Data / Inscriptions) |
| Utilisateurs (appareils, aisance) | Niveau moyen. Capables de faire des paiements. Les clients ont tous accès à un téléphone portable. | 1re rencontre (Technologie / Clientèle) |
| Lois, permis, obligations | Protection des données personnelles (médicales et bancaires). | 2e rencontre (Inquiétudes de Mélanie Roy) |

### Renseignements personnels (Loi 25)

| Renseignement | Vraiment nécessaire ? | Pourquoi | Ce que nous proposons |
|---|---|---|---|
| Allergies et conditions médicales | Oui | Nécessaire pour la sécurité physique des enfants pendant les cours. | Restreindre l'accès à ces informations de façon stricte aux professeurs concernés et à l'administration. |
| Données de cartes de crédit | Oui (pour versements récurrents) | Mme Charron veut « garder les cartes de crédit des parents en mémoire et pouvoir les facturer de façon récurrente ». | Ne pas sauvegarder les numéros sur les serveurs de l'app, mais utiliser un service tiers de paiement sécurisé (Stripe) |

---

## 7. Nos hypothèses à valider

| Hypothèse | Comment la valider | Quand |
|---|---|---|
| L'application sera consulté à partir d'ordinateurs et de téléphones intelligents | Demander à  l'administration, aux professeurs et aux parents sur quels appareils ils pensent utiliser l'application | Lundi 2 novembre |
| Le rabais de 10% pour le 2e enfant s'applique automatiquement sur le total de la facture lors du paiement. | Clarifier les conditions d'application du rabais | Lundi 2 novembre |

---

## 8. Proposition de portée pour le MVP

*À valider avec le client lundi 2 novembre. Trois user stories au maximum.*

| # | User story | Besoin couvert |
|---|---|---|
| US1 | En tant que parent, je veux inscrire mes enfants et payer en ligne (avec versements) afin de garantir leur place sans me déplacer au studio. | B1, B2 |
| US2 | En tant que professeur, je veux consulter la liste de mes élèves et leurs allergies à partir du système afin d'assurer leur sécurité en classe. | B3 |
| US3 | En tant qu'administrateur, je veux visualiser les inscriptions en temps réel afin d'éviter les surplus et gérer la liste d'attente automatiquement. | B1 |

**Hors portée (phase 2 ou backlog), et pourquoi :**

- Galerie de photos pour les spectacles, boutique de costumes et achat de billets pour événements.
- **Pourquoi :** L'échéance du 15 décembre est extrêmement courte. L'urgence est de réussir la période d'inscription pour la session d'hiver. Les événements et achats de costumes peuvent être déployés dans une seconde itération.

---

## 9. Les risques

| Risque | Probabilité (faible / moyenne / élevée) | Ce que nous ferons |
|---|---|---|
| Craintes des parents face à la sécurité de leurs données personnelles et celles de leur enfant | Moyenne | Mettre en évidence les protocoles de sécurité et la protection des informations (ex: chiffrement, politique claire). |
| Délai très serré pour livrer l'application d'ici le 15 décembre. | Élevée | Prioriser rigoureusement les besoins essentiels (Inscriptions, Paiements, Listes) et reporter tout le reste. |

---

## 10. Les questions encore ouvertes

1. Est-ce que les parents déjà clients devront se créer un compte à partir de zéro, ou avons-nous un fichier (Excel) à importer dans le nouveau système ?
2. Comment gère-t-on exactement les "remboursements et cas particuliers" soulevés par Patrick Nguyen dans l'application ?

---

## 11. Contributions

| Membre | Sections rédigées | Sections relues |
|---|---|---|
| Francis Boisvert | 1, 2, 3 | Toutes |
| Clément Laflamme | 3, 4, 5, 6, 7, 8, 9, 10 | Toutes |
| Mathieu Gosselin | | Toutes |
| Jean-Simon Cyr | | Toutes |
| Émile Valade | | Toutes |

- [x] Tous les membres ont relu le dossier
- [x] Les deux comptes rendus sont dans `docs/`
- [x] Le ticket « Dossier de découverte » est fermé
