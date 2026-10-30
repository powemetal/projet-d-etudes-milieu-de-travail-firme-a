# Phoenix Reboot — Projet pour Studio Pirouette

> Dépôt du projet de session du cours **420-946-MA — Projet d'étude sur le milieu de travail** (Collège de Maisonneuve, automne 2026).
> Remplacez les éléments entre crochets dès la 2ᵉ séance.

## 👥 L'équipe

| Nom | Rôle dans la firme | Utilisateur GitHub |
|---|---|---|
| Françis Boivert | Chargé de compte | [@powemetal](https://github.com/powemetal) |
| Clément Laflamme | Chef de projet | [@clementlaflamme](https://github.com/clementlaflamme) |
| Mathieu Gosselin | Analyste / UX | [@grindy](https://github.com/grindy) |
| Jean-Simon Cyr | Responsable technique | [@jaska28](https://github.com/jaska28) |
| Émille Valade | Responsable conformité | [@Kkiriya](https://github.com/Kkiriya) |

## 🔗 Liens utiles

- **Tableau du projet (GitHub Projects) :** [Tableau](https://github.com/orgs/cmaisonneuve-420-946-a26/projects/2)
- **Canal Teams avec le client :** [Canal](https://teams.microsoft.com/l/chat/19%3Ada668db534be426db1f2b2d3cbb5c49c%40thread.v2/conversations?context=%7B%22contextType%22%3A%22chat%22%7D)
- **Application déployée :** [lien, à partir du sprint 1]

## 📁 Structure du dépôt

```
.github/
  ISSUE_TEMPLATE/          Gabarits de tickets (user story, tâche, bug, demande client)
  pull_request_template.md Gabarit de pull request
docs/
  charte-equipe.md         Charte d'équipe (S1)
  politique-ia.md          Politique d'usage de l'IA de la firme (S10)
  livraison.md             Documentation de livraison (S14)
  retrospectives/          Une page par rétrospective
scripts/
  creer_etiquettes.py      Crée les étiquettes du projet dans le dépôt
web/                       Application Next.js (créée au sprint 0)
CONTRIBUTING.md            Notre façon de travailler : branches, commits, pull requests
```

## 🚀 Démarrage (sprint 0)

1. **Remplir ce README** (équipe, liens) et la [charte d'équipe](docs/charte-equipe.md).
2. **Créer les étiquettes** du projet (si l'enseignant ne l'a pas déjà fait) :
   ```bash
   python scripts/creer_etiquettes.py --repo [organisation]/[depot]
   ```
3. **Copier le tableau modèle** GitHub Projects de l'organisation et le lier à ce dépôt.
4. **Saisir les user stories** validées par le client, une par ticket, avec le gabarit *User story*.
5. **Créer l'application** Next.js dans le dossier `web/` :
   ```bash
   npx create-next-app@latest web
   ```
6. **Lire le [CONTRIBUTING.md](CONTRIBUTING.md)** : tout le monde travaille de la même façon.

## ⚖️ Règles d'or

- **Aucune donnée réelle.** Uniquement des données fictives, même en test (Loi 25).
- **Aucun secret dans le dépôt.** Clés, mots de passe et chaînes de connexion vont dans `.env.local`, qui n'est jamais versionné.
- **Aucune fusion dans `main` sans pull request révisée** par un coéquipier.
- **Tout est un ticket**, y compris les tâches non techniques : entrevue, mandat, contrat, présentation.
- **Le client ne voit pas GitHub.** Ses demandes arrivent dans Teams, et c'est la firme qui les traduit en tickets avec l'étiquette `demande-client`.
- **Licence :** la propriété intellectuelle du code est déterminée par le **contrat** signé avec le client. Ajoutez le fichier `LICENSE` approprié une fois le contrat signé.
