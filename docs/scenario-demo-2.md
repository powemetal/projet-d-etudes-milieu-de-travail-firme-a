# Scénario de la démo 2 et de la recette — Firme A pour Studio Pirouette

> À remplir par la firme avant la démo et la recette du **lundi 7 décembre 2026** (US1, US2 et US3, contrat clause 9).
> Ce document n'est pas montré au client : c'est votre plan de match.

| | |
|---|---|
| **Durée de la démo** | À définir |
| **URL de l'application déployée** | https://studio-pirouette.vercel.app/ |
| **Plan B** (vidéo ou captures d'écran) | Lien : à faire |

## 1. Les rôles

*À remplir avec l'équipe.*

| Rôle | Qui | Ce qu'il fait |
|---|---|---|
| **Animateur** (le chargé de compte) | | Ouvre, raconte le scénario, gère les questions, ferme |
| **Pilote** | | Tient la souris et le clavier |
| **Preneur de notes** | | Note la rétroaction et les résultats de la recette, mot pour mot |
| **Gardien du temps** | | Signale 5 minutes et 1 minute avant la fin |

## 2. L'ouverture

*À remplir avec l'équipe.*

## 3. Le scénario

*À remplir avec l'équipe : une histoire qui parcourt chaque critère d'acceptation de US1, US2 et US3 (fiche de validation).*

### Démontrer le reçu par courriel (US2, critère 1)

> « Étant donné que les informations de facturation sont valides, quand je procède au paiement, alors une confirmation s'affiche à l'écran et je reçois un courriel contenant le reçu détaillé. »

**Pourquoi une manipulation manuelle :** Stripe est en mode test (aucun vrai paiement). En mode test, Stripe n'envoie pas les reçus par courriel automatiquement, même quand les réglages de reçus sont activés. On envoie donc le **vrai courriel de reçu de Stripe** à la main, depuis le Dashboard, pendant la démo (décision du ticket #73).

**Préparation (avant lundi, puis le matin même) :**

1. Une **boîte courriel de démonstration** contrôlée par l'équipe, ouverte dans un onglet. C'est le courriel du compte parent fictif. Aucune adresse réelle d'un client ou d'une famille.
2. Le **Dashboard Stripe en mode test** ouvert dans un autre onglet, sur **Paiements**.
3. Une **répétition complète** : un paiement test, puis l'envoi du reçu, puis la réception du courriel. Noter le délai de réception.

**Pendant la démo :**

| # | Ce que fait le pilote | Ce que l'on voit à l'écran |
|---|---|---|
| 1 | Paie le panier avec la carte de test `4242 4242 4242 4242` (date future, CVC quelconque) | La page de confirmation de la commande s'affiche (première moitié du critère) |
| 2 | Dans le Dashboard Stripe, **Paiements**, ouvre le paiement qui vient d'être fait | Le paiement réussi, au montant de la commande |
| 3 | Clique **« Envoyer le reçu »**, vérifie l'adresse du parent fictif, puis envoie | Stripe confirme l'envoi |
| 4 | Ouvre la boîte courriel de démonstration | Le courriel de Stripe avec le reçu détaillé : lignes de cours, TPS, TVQ et total (deuxième moitié du critère) |

**À dire au client :** « En production, avec de vrais paiements, ce courriel part tout seul dès que le paiement est accepté. Ici, nous sommes en mode test, donc nous déclenchons l'envoi à la main. »

**Paiement en 3 versements :** le reçu Stripe montre une seule ligne, « Versement mensuel », taxes incluses. Le détail (cours, rabais, TPS et TVQ) est sur la page de confirmation et dans « Mes commandes ». Le dire si le client pose la question.

**Plan B :** si le courriel tarde, montrer « Mon espace client → Mes commandes → **Voir le reçu** », qui ouvre le même reçu Stripe détaillé.

## 4. Ce qui n'est pas terminé

*À remplir avec l'équipe. Dites-le avant que le client le découvre.*

## 5. Les questions au client

*À remplir avec l'équipe.*

## 6. Si ça plante

- **Phrase de secours :** « Nous avons un problème à cet endroit. Je le note, et je vous montre la suite avec notre enregistrement. »
- On ne débogue jamais devant le client.

## 7. Si le client fait une nouvelle demande

« C'est une très bonne idée. Je la note. Nous l'analysons et nous vous revenons par écrit, avec son effet sur le prix et l'échéancier. »

On ne dit ni oui ni non pendant la démo. La demande devient un ticket `demande-client`, puis, si elle change la portée, un avenant (clause 8 du contrat).

## 8. Après la démo

- [ ] Procès-verbal de recette signé par le client (contrat, clause 9)
- [ ] Compte rendu au client dans Teams, dans les 24 heures
- [ ] Chaque demande du client est un ticket `demande-client`
- [ ] Rétrospective du sprint 2 : `docs/retrospectives/sprint-2.md`
