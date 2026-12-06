# Scénario de la démo 1 — Firme A pour Studio Pirouette

> À remplir par la firme avant la démo du **lundi 7 decembre 2026**. Déposez-le dans `docs/scenario-demo-1.md`.
> Ce document n'est pas montré au client : c'est votre plan de match.

| | |
|---|---|
| **Durée de la démo** | 15 minutes, puis 10 minutes d'échanges |
| **URL de l'application déployée** | https://studio-pirouette.vercel.app/ |
| **Plan B** (vidéo ou captures d'écran) | <span style="color: red">A FAIRE </span> | 

## 1. Les rôles

| Rôle | Qui | Ce qu'il fait |
|---|---|---|
| **Animateur** (le chargé de compte) | Francis Boisvert | Ouvre, raconte le scénario, gère les questions, ferme |
| **Pilote** | Clément Laflamme | Tient la souris et le clavier. Ne parle pas, sauf si on le lui demande |
| **Preneur de notes** | Mathieu Gosselin | Note toute la rétroaction et toutes les demandes du client, mot pour mot |
| **Gardien du temps** | Jean-Simon Cyr | Fait un signe discret à 5 minutes et à 1 minute de la fin |

## 2. L'ouverture (2 minutes)

- **Ce que nous avons promis pour ce sprint** Une démonstration finale des user stories au contrat. Principalement les deux user stories qui n'ont pas été présentées à la démo du 30 novembre.
- **Ce que nous allons vous montrer aujourd'hui** : Nous ferons la démonstration d'un paiement étalé et de la gestion de cours par le compte administrateur.
- **Ce que nous attendons de vous** : « Arrêtez-nous à tout moment. Ce qui nous intéresse, c'est votre réaction. Nous voulons valider que le produit correspond à ce que vous imaginiez.»

## 3. Le scénario (10 minutes)

*Une histoire, pas une visite des écrans. Un personnage réel du client, une situation précise.*

**Le personnage et la situation :** « Patrick Nguyen est au bureau et doit ajouter un nouveau cours à l'offre de services de l'école et faire des changements au cours de Jazz. Il se connecte avec son ordinateur à son compte administrateur. »

| # | Ce que fait le personnage | Ce que l'on voit à l'écran | User story et critère démontré |
|---|---|---|---|
| 1 | Patrick se connecte à son compte adminsitrateur | Connexion, affichage du lien Admin en haut à gauche | US3 |
| 2 | Patrick entre dans l'espace Admin | Page Admin | US3 |
| 3 | Patrick ajoute le cours de Breakdance puis valide sa disponibilité sur la page Cours. | Bouton d'ajout de cours. Formulaire d'ajout. Page des Cours affiche le nouveau cours | US3 CA #1 |
| 4 | Patrick modifie ensuite le cours de Jazz | La page admin, le déroulé d'un cours, bouton modifier, formulaire de modification de cours   | US3 CA #2 |
| 5 | Patrick valide ses changements sur la page des Cours | La page cours à jour | US3 CA #2 |  


**Le personnage et la situation :** « Francis Francoeur, connectée au site depuis son ordinateur personnel. Elle veut inscrire ses enfants à plusieurs cours. Malgré le rabais fratrie, son paiement excède 500$. Elle choisit de payer en plusieurs versements. »

| # | Ce que fait le personnage | Ce que l'on voit à l'écran | User story et critère démontré |
|---|---|---|---|
| 1 | Francis choisit son enfant et ajoute tous les cours disponibles | Dropdown de choix d'élève, page des cours | US1 CA #1 |
| 2 | Francis va ensuite voir son panier d'achat et le passe en revue | Le panier affiche les cours choisis avec l'enfant associé, les taxes et le total, sans avoir besoin de retaper les informations de l'enfant, ainsi qu'un choix de mode de paiement | US1 CA #3, US2 CA #3-4 |
| 3 | Francis tente de payer mais échoue, sa carte n'a pas les fonds (4000 000 0000 9995) | La page de Stripe donne une erreur, Retour du navigateur ramène au panier avec un paiement en cours qu'on peut reprendre | US2 CA #2 |
| 4 | Francis paye avec une carte valide (4242 4242 4242 4242) et en 3 versements | Récapitulatif de la commande sur le site avec le premier versement affiché payé | US2 CA #1 |

**Données de démonstration** (fictives et réalistes : de vrais noms inventés, pas « test test ») :

- Compat admin : Patrick Nguyen (compte Clerk a créer pour la démo, courriel fictif)
- Compte parent : Francis Roy (compte Clerk créé pour la démo, courriel fictif).
- Enfants : Mégane Roy, Marie-Claude Roy à créer.
- Cours (données du seed) : Jazz (complet : ses 4 places sont prises), Hip-Hop débutant et Ballet enfant (places disponibles).
- Cours à créer : Breakdance, 150.00$.
- Préparation : lancer le seed sur la base de production, puis créer le compte de démo et Mégane (le seed efface toutes les données).

## 4. Ce qui n'est pas terminé (1 minute)

*Dites-le avant que le client le découvre.*

- Le panneau style "Amazon" n'a pas été fait pusique l'avenant n'a pas été signé dans les délais.

## 5. Les questions au client (2 minutes et plus)

1. « Qu'est-ce qui correspond à ce que vous imaginiez ? »
2. « Qu'est-ce qui vous surprend, ou qui vous dérange ? »
3. « Si vous l'utilisiez demain matin, qu'est-ce qui vous manquerait en premier ? »

## 6. Si ça plante

- **Phrase de secours :** « Nous avons un problème à cet endroit. Je le note, et je vous montre la suite avec notre enregistrement. »
- On ne débogue jamais devant le client.

## 7. Si le client fait une nouvelle demande

« C'est une très bonne idée. Je la note. Nous l'analysons et nous vous revenons par écrit, avec son effet sur le prix et l'échéancier. »

On ne dit ni oui ni non pendant la démo. La demande devient un ticket `demande-client`, puis, si elle change la portée, un avenant (clause 8 du contrat).

## 8. Après la démo

- [ ] Compte rendu au client dans Teams, dans les 24 heures : ce qui a été montré, la rétroaction, les décisions, les demandes, les prochaines étapes
- [ ] Chaque demande du client est un ticket `demande-client`
- [ ] Rétrospective du sprint 1 : `docs/retrospectives/sprint-1.md`
