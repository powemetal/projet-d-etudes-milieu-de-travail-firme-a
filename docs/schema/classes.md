# Diagramme de classes — Studio Pirouette

Modèle conceptuel et relationnel complet de la plateforme transactionnelle Studio Pirouette, aligné sur `web/prisma/schema.prisma` et les règles métier (`RM-01` à `RM-12`).

```mermaid
classDiagram
    class NomRole {
        <<enumeration>>
        PARENT
        PROFESSEUR
        ADMIN
    }

    class JourSemaine {
        <<enumeration>>
        LUNDI
        MARDI
        MERCREDI
        JEUDI
        VENDREDI
        SAMEDI
        DIMANCHE
    }

    class Saison {
        <<enumeration>>
        AUTOMNE
        HIVER
        PRINTEMPS
        ETE
    }

    class ModePaiement {
        <<enumeration>>
        UNIQUE
        VERSEMENTS_MENSUELS
    }

    class StatutCommande {
        <<enumeration>>
        EN_ATTENTE_PAIEMENT
        PAYEE
        EN_COURS_VERSEMENTS
        EN_RETARD
        ANNULEE
        REMBOURSEE
    }

    class StatutInscription {
        <<enumeration>>
        EN_ATTENTE
        CONFIRMEE
        ANNULEE
        REMBOURSEE
    }

    class StatutPaiement {
        <<enumeration>>
        A_VENIR
        PAYE
        ECHOUE
        REMBOURSE
    }

    class StatutRemboursement {
        <<enumeration>>
        DEMANDEE
        APPROUVEE
        REFUSEE
        REMBOURSEE
    }

    class CompteUtilisateur {
        +String id
        +String clerkId
        +String prenom
        +String nom
        +String courriel
        +String? telephone
        +String? contactUrgenceNom
        +String? contactUrgenceTelephone
        +String? contactUrgenceLien
        +String? stripeCustomerId
        +DateTime? anonymiseLe
        +DateTime creeLe
    }

    class CompteUtilisateurRole {
        +String compteId
        +NomRole role
    }

    class Eleve {
        +String id
        +String compteId
        +String prenom
        +String nom
        +DateTime dateNaissance
        +DateTime consentementLe
    }

    class Professeur {
        +String id
        +String compteId
    }

    class Salle {
        +String id
        +String nom
        +Int capacite
    }

    class Cours {
        +String id
        +String salleId
        +String professeurId
        +String nom
        +String discipline
        +JourSemaine jourSemaine
        +String heureDebut
        +Int dureeMinutes
        +Int nombreCours
        +Int capacite
        +Int prixSessionCents
        +Saison session
        +Int annee
        +DateTime dateDebutSession
    }

    class Commande {
        +String id
        +Int numero
        +String compteId
        +ModePaiement modePaiement
        +StatutCommande statut
        +Int sousTotalCents
        +Int rabaisCents
        +Int tpsCents
        +Int tvqCents
        +Int totalCents
        +String? stripeCheckoutSessionId
        +String? stripeSubscriptionId
        +DateTime? finPeriodeCourante
        +DateTime expireLe
        +DateTime creeLe
    }

    class InscriptionEleve {
        +String id
        +String commandeId
        +String eleveId
        +String coursId
        +String nomCoursSnapshot
        +Int prixInscriptionCents
        +Int rabaisCents
        +Int tpsCents
        +Int tvqCents
        +StatutInscription statut
    }

    class Paiement {
        +String id
        +String commandeId
        +Int montantCents
        +DateTime dateEcheance
        +DateTime? datePaiement
        +StatutPaiement statut
        +String? stripePaymentIntentId
        +String? stripeInvoiceId
    }

    class DemandeRemboursement {
        +String id
        +String commandeId
        +String? inscriptionId
        +String motif
        +Int montantRembourseCents
        +StatutRemboursement statut
        +String? stripeRefundId
        +DateTime creeLe
        +DateTime? traiteLe
    }

    class EvenementWebhook {
        +String id
        +String type
        +DateTime recuLe
    }

    CompteUtilisateur "1" *-- "1..*" CompteUtilisateurRole : détient
    CompteUtilisateur "1" *-- "0..*" Eleve : gère
    CompteUtilisateur "1" -- "0..1" Professeur : est associé à
    CompteUtilisateur "1" -- "0..*" Commande : passe
    Salle "1" -- "0..*" Cours : accueille
    Professeur "1" -- "0..*" Cours : enseigne
    Commande "1" *-- "1..*" InscriptionEleve : contient
    Commande "1" *-- "1..*" Paiement : génère
    Commande "1" -- "0..*" DemandeRemboursement : fait l'objet de
    Eleve "1" -- "0..*" InscriptionEleve : est inscrit via
    Cours "1" -- "0..*" InscriptionEleve : reçoit
```

## Notes d'architecture

- **Montants entiers en cents (`RM-09`, `RM-11`) :** Tous les montants financiers sont stockés en entiers (`Int`) suffixés par `Cents` afin d'éviter toute erreur d'arrondi en virgule flottante.
- **Immuabilité des commandes (`RM-08`) :** `InscriptionEleve` conserve une copie figée du nom du cours (`nomCoursSnapshot`), du tarif unitaire, du rabais et des taxes (TPS/TVQ) au moment de la validation du panier.
- **Idempotence des webhooks (`RM-12`) :** `EvenementWebhook` enregistre l'identifiant unique `evt_...` fourni par Stripe pour empêcher le double traitement d'un même événement.