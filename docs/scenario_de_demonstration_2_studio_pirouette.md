# Scénario de démonstration — Studio Pirouette (10 minutes)

## Données de démonstration (Préparation)

* **Compte Admin :** Patrick Nguyen (courriel fictif, ex. `patrick.nguyen@studiopirouette.ca`)

* **Compte Parent :** Francis Francoeur (courriel fictif, ex. `francis.francoeur@courriel.ca`)

* **Enfant à créer :** Fannie Francoeur

* **Cours initiaux (Seed) :** Jazz (complet : 4/4 places), Hip-Hop débutant (places libres), Ballet enfant (places libres)

* **Cours à créer :** Breakdance (150,00 \$)

* **Cartes Stripe :**

  * Carte refusée (fonds insuffisants) : `4000 0000 0000 9995`

  * Carte valide : `4242 4242 4242 4242`

## Histoire 1 : L'arrivée de la nouvelle session (Patrick Nguyen)

Il est huit heures trente, un lundi matin, dans les bureaux de Studio Pirouette. Café à la main, Patrick Nguyen s’installe devant son ordinateur. La nouvelle session approche à grands pas et le téléphone n’arrête pas de sonner : les parents réclament un cours de Breakdance pour les jeunes, et les places pour le cours de Jazz se sont envolées trop vite.

Patrick ouvre le site de l’école et se connecte à son compte administrateur.

> **🛑 PAUSE — Connexion au compte administrateur de Patrick Nguyen, puis cliquer sur le lien « Admin » en haut à gauche.**

Dès qu’il est authentifié, un accès discret mais bien visible apparaît en haut à gauche de son écran : son espace **Admin**. Il clique dessus et entre dans les coulisses de son école.

Sa première mission est simple : répondre à la demande des parents. Il clique sur le bouton d’ajout de cours, remplit les détails pour le nouveau cours de **Breakdance** à 150 \$ et valide. Curieux de voir le résultat avec les yeux d’un visiteur, il bascule sur la page publique des cours : le Breakdance est déjà là, prêt à accueillir ses premiers élèves.

> **🛑 PAUSE — Cliquer sur le bouton d'ajout de cours, créer le cours « Breakdance » à 150,00 \$, sauvegarder, puis aller vérifier sa présence sur la page publique « Cours ».**

Il retourne ensuite dans son espace administratif pour s'occuper du cours de **Jazz**, qui affiche complet avec ses 4 places déjà prises. Devant l'engouement, Patrick décide d'agrandir le groupe. Il ouvre le détail du cours, clique sur *Modifier*, augmente la capacité pour libérer de nouvelles places et sauvegarde. Un dernier passage sur la page publique des cours lui confirme que tout est à jour et que des places en Jazz sont de nouveau disponibles. En quelques minutes, sans appel technique ni casse-tête, l'offre de Studio Pirouette est prête pour la rentrée.

> **🛑 PAUSE — Retourner dans « Admin », ouvrir le cours « Jazz », cliquer sur « Modifier » pour ajouter des places disponibles, sauvegarder, puis valider sur la page publique « Cours ».**

## Histoire 2 : L'inscription de la rentrée (Francis Francoeur)

Plus tard en soirée, l'ambiance est beaucoup plus calme dans le salon de Francis Francoeur. Sa fille Fannie est couchée, et Francis profite d'un moment tranquille devant son ordinateur personnel pour régler la logistique de la rentrée. Fannie est une très grande fan de danse : cette session-ci, elle ne veut faire aucun compromis, elle veut s'inscrire à absolument tous les cours offerts par l'école.

Francis se connecte à son espace parent sur le site de Studio Pirouette et se rend sur la page des cours.

> **🛑 PAUSE — Se déconnecter de Patrick, puis se connecter au compte parent de Francis Francoeur et aller sur la page « Cours ».**

Bonne nouvelle : grâce à l'ajustement fait plus tôt dans la journée, il reste maintenant de la place en Jazz, en plus des autres disciplines. À l'aide du menu déroulant en haut de la page, Francis sélectionne **Fannie** et ajoute à son panier absolument tous les cours disponibles : Jazz, Hip-Hop débutant, Ballet enfant, ainsi que le tout nouveau cours de Breakdance.

> **🛑 PAUSE — Sélectionner « Fannie » dans le menu déroulant et ajouter tous les cours disponibles au panier.**

Francis ouvre ensuite son panier d’achat pour passer sa commande en revue. Tout est clair : chaque cours est bien associé à Fannie, et il n'a eu à retaper aucune information personnelle. Le calcul des taxes s'est fait automatiquement, et avec la totalité des cours ajoutés d’un seul coup, la facture dépasse largement les 500 \$. Heureusement, il n’a pas à tout débourser ce soir : il sélectionne l’option de paiement en trois versements.

> **🛑 PAUSE — Ouvrir le panier, vérifier les cours associés à Fannie, le total de plus de 500 \$, et choisir le paiement en 3 versements.**

Arrivé sur la page sécurisée de Stripe, Francis tente sa chance et entre les numéros de sa propre carte de crédit… mais comme elle est souvent pleine, sans grande surprise, la transaction est refusée pour fonds insuffisants.

> **🛑 PAUSE — Entrer la carte refusée (`4000 0000 0000 9995`), valider l'erreur Stripe, puis cliquer sur le bouton « Retour » du navigateur.**

Plutôt que de devoir tout recommencer à zéro, il clique simplement sur le bouton *Retour* de son navigateur. Soulagement : son panier est toujours là, intact, avec un bouton prêt à reprendre le paiement en cours. Ni vu ni connu, Francis va discrètement subtiliser la carte de crédit de sa femme dans son portefeuille, relance la transaction, entre les numéros de cette carte bien garnie et confirme.

> **🛑 PAUSE — Cliquer pour reprendre le paiement, entrer la carte valide (`4242 4242 4242 4242`) et confirmer.**

En quelques secondes, il est redirigé vers le récapitulatif de sa commande sur le site : le premier des trois versements est indiqué comme payé, et la grande fan de danse Fannie est officiellement inscrite à tous ses cours pour la session.

---

## Conclusion : Validation des User Stories et Critères d'Acceptation

Ceci vient remplir l'ensemble des critères d'acceptation définis pour cette démonstration :

* **US3 (Administration des cours) :** Patrick Nguyen s'est connecté de façon sécurisée à son espace administrateur, a créé un nouveau cours (**CA #1**) et a modifié un cours existant (**CA #2**), le tout reflété en temps réel sur la page publique des cours.
* **US1 (Inscription et panier) :** Francis Francoeur a pu sélectionner son enfant via le menu déroulant et ajouter plusieurs cours disponibles (**CA #1**), puis réviser son panier avec l'association élève-cours et le calcul automatique des taxes sans ressaisie d'informations (**CA #3**).
* **US2 (Paiement et gestion d'erreurs) :** Le panier dépassant 500 \$ a permis l'option de paiement en 3 versements (**CA #3 et #4**), l'échec de paiement sur Stripe a permis de revenir au panier et de reprendre la transaction sans perte de données (**CA #2**), et le paiement final a confirmé l'inscription avec le premier versement affiché comme payé (**CA #1**).