import type Stripe from "stripe"

// RM-02 : Stripe exige qu'une session Checkout expire au moins 30 minutes après
// sa création. Une minute de plus absorbe le délai réseau et l'écart d'horloge.
export const DUREE_SESSION_STRIPE_S = 31 * 60

// La réservation locale dure un peu plus longtemps que la session Stripe : un
// paiement réussi à la dernière seconde ne trouve pas sa commande déjà annulée
// si le webhook arrive avec un léger retard.
export const MARGE_WEBHOOK_MS = 2 * 60 * 1000

export type Expirations = {
  // Valeur de `expires_at` pour Stripe (secondes Unix).
  expiresAtStripe: number
  // Nouvelle valeur de Commande.expireLe.
  expireLe: Date
}

export function calculerExpirations(maintenantMs: number): Expirations {
  const expiresAtStripe = Math.floor(maintenantMs / 1000) + DUREE_SESSION_STRIPE_S
  return { expiresAtStripe, expireLe: new Date(expiresAtStripe * 1000 + MARGE_WEBHOOK_MS) }
}

export type CommandeAFacturer = {
  totalCents: number
  tpsCents: number
  tvqCents: number
  inscriptions: {
    nomCoursSnapshot: string
    prixInscriptionCents: number
    rabaisCents: number
  }[]
}

type LigneCheckout = Stripe.Checkout.SessionCreateParams.LineItem

function ligne(nom: string, montantCents: number, description?: string): LigneCheckout {
  return {
    quantity: 1,
    price_data: {
      currency: "cad",
      unit_amount: montantCents,
      product_data: description ? { name: nom, description } : { name: nom },
    },
  }
}

// Lignes affichées sur Stripe Checkout, à partir des montants figés de la
// commande (RM-08, RM-09). Stripe refuse les lignes négatives : chaque
// inscription est donc facturée après son rabais, puis la TPS et la TVQ
// s'ajoutent en lignes distinctes. Le nom de l'élève n'est pas transmis
// (Loi 25 : seul le courriel du parent va chez Stripe).
export function construireLignesCheckout(commande: CommandeAFacturer): LigneCheckout[] {
  const lignes = commande.inscriptions.map((i) =>
    ligne(
      i.nomCoursSnapshot,
      i.prixInscriptionCents - i.rabaisCents,
      i.rabaisCents > 0 ? "Rabais fratrie de 10 % inclus" : undefined,
    ),
  )
  lignes.push(ligne("TPS (5 %)", commande.tpsCents), ligne("TVQ (9,975 %)", commande.tvqCents))

  // Garde-fou : Stripe doit facturer exactement le total enregistré.
  const somme = lignes.reduce((a, l) => a + (l.price_data?.unit_amount ?? 0), 0)
  if (somme !== commande.totalCents) {
    throw new Error(
      `Montants incohérents : lignes ${somme} cents, commande ${commande.totalCents} cents.`,
    )
  }
  return lignes
}

// #70 : ligne mensuelle de l'abonnement Stripe (3 versements). Une seule ligne,
// taxes incluses (décision du membre) : le détail des taxes reste dans la
// commande. Checkout facture le premier versement; l'échéancier (voir
// echeancier.serveur.ts) ajuste la dernière échéance et arrête l'abonnement.
export function construireLigneVersement(
  numero: string,
  versementsCents: number[],
): LigneCheckout {
  return {
    quantity: 1,
    price_data: {
      currency: "cad",
      unit_amount: versementsCents[0],
      recurring: { interval: "month" },
      product_data: {
        name: `Versement mensuel — Commande ${numero}`,
        description: `${versementsCents.length} versements, TPS et TVQ incluses`,
      },
    },
  }
}
