# Scénario de la démo 1 — Firme A pour Studio Pirouette

> À remplir par la firme avant la démo du **lundi 30 novembre 2026**. Déposez-le dans `docs/scenario-demo-1.md`.
> Ce document n'est pas montré au client : c'est votre plan de match.

| | |
|---|---|
| **Durée de la démo** | 15 minutes, puis 10 minutes d'échanges |
| **URL de l'application déployée** | https://studio-pirouette.vercel.app/ |
| **Plan B** (vidéo ou captures d'écran) | <span style="color: red">Lien : --A FAIRE </span> | 

## 1. Les rôles

| Rôle | Qui | Ce qu'il fait |
|---|---|---|
| **Animateur** (le chargé de compte) | Francis Boisvert | Ouvre, raconte le scénario, gère les questions, ferme |
| **Pilote** | Clément Laflamme | Tient la souris et le clavier. Ne parle pas, sauf si on le lui demande |
| **Preneur de notes** | Mathieu Gosselin | Note toute la rétroaction et toutes les demandes du client, mot pour mot |
| **Gardien du temps** | Jean-Simon Cyr | Fait un signe discret à 5 minutes et à 1 minute de la fin |

## 2. L'ouverture (2 minutes)

- **Ce que nous avons promis pour ce sprint** Une démonstration de l'avancement des user stories sélectionnées.
- **Ce que nous allons vous montrer aujourd'hui** : Nous ferons la démonstration de l'inscription d'un enfant a un cours.
- **Ce que nous attendons de vous** : « Arrêtez-nous à tout moment. Ce qui nous intéresse, c'est votre réaction. Nous voulons valider que le produit correspond à ce que vous imaginiez.»

## 3. Le scénario (10 minutes)

*Une histoire, pas une visite des écrans. Un personnage réel du client, une situation précise.*

**Le personnage et la situation :** « Mélanie Roy, connectée au site depuis son ordinateur personnel. Elle veut inscrire ajouter son deuxième enfant à son compte et inscrire ses enfants à un cours de danse. »

| # | Ce que fait le personnage | Ce que l'on voit à l'écran | User story et critère démontré |
|---|---|---|---|
| 1 | Mélanie ajoute sa deuxième fille - Marie-Claude Roy - dans son compte | Espace client et formulaire d'ajout d'un enfant | US1 CA #3 |
| 2 | Mélanie choisi son premier enfant Megane Roy et le cours de Jazz sur la page des cours, mais celui-ci est complet | La page Cours (choix de l'enfant « Mégane Roy »), le bouton « Complet » désactivé sur le cours de Jazz | US1 CA #2 |
| 3 | Mélanie inscrit alors Megane au cours de Hip-Hop et puis elle choisit Marie-Claude pour l'inscrire au cours de Ballet | Le bouton « Ajouter » de chaque cours, le message « ajouté au panier » et le compteur du panier dans l'entête | US1 CA #1 et 3 |
| 4 | Mélanie va ensuite sur son panier pour payer le cours de ses enfants | Le panier affiche les cours choisis avec l'enfant associé au bon cours (jour et heure), le rabais de 10 % pour plusieurs enfants, les taxes et le total, sans avoir besoin de retaper les informations des enfants | US1 CA #3 |
| 5 | Mélanie paye puis vois dans son espace client que ses enfants sont inscrits a leur cours | « Passer à la caisse » affiche la page de confirmation (places réservées jusqu'à HH h MM, paiement en ligne bientôt disponible). L'espace client montre un enfant en Hip-Hop et un autre en Ballet, avec le statut « Réservée jusqu'à HH h MM, paiement à venir » | US1 |

**Données de démonstration** (fictives et réalistes : de vrais noms inventés, pas « test test ») :

- Compte parent : Mélanie Roy (compte Clerk créé pour la démo, courriel fictif).
- Enfants : Mégane Roy, créée dans le compte avant la démo ; Marie-Claude Roy, ajoutée en direct à l'étape 1.
- Cours (données du seed) : Jazz (complet : ses 4 places sont prises), Hip-Hop débutant et Ballet enfant (places disponibles).
- Préparation : lancer le seed sur la base de production, puis créer le compte de démo et Mégane (le seed efface toutes les données).

## 4. Ce qui n'est pas terminé (1 minute)

*Dites-le avant que le client le découvre.*

- Le système de paiement n'est pas en place, pour le moment on le bypass : « Passer à la caisse » réserve les places pendant 30 minutes, sans paiement.
- Le système d'administration pour ajouter un cours, on utilise présentement des données factices.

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
