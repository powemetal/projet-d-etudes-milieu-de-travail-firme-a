import type Stripe from "stripe"
import { stripe } from "@/lib/stripe"

// #70, RM-04 : l'abonnement créé par Checkout facture chaque mois le premier
// versement, sans fin. On le convertit en échéancier (subscription schedule) :
// les versements au même montant, puis la dernière échéance ajustée au cent
// près, puis l'abonnement s'arrête seul (aucune reconduction).
// Sans effet de bord si on le rappelle (webhook renvoyé par Stripe).
export async function convertirEnEcheancier(
  subscriptionId: string,
  versementsCents: number[],
): Promise<string> {
  const s = stripe()
  const abonnement = await s.subscriptions.retrieve(subscriptionId)
  const existant =
    typeof abonnement.schedule === "string" ? abonnement.schedule : abonnement.schedule?.id
  const echeancier = existant
    ? await s.subscriptionSchedules.retrieve(existant)
    : await s.subscriptionSchedules.create(
        { from_subscription: subscriptionId },
        { idempotencyKey: `echeancier-${subscriptionId}` },
      )

  const prix = abonnement.items.data[0].price
  const produit = typeof prix.product === "string" ? prix.product : prix.product.id
  await s.subscriptionSchedules.update(echeancier.id, {
    end_behavior: "cancel",
    proration_behavior: "none",
    phases: construirePhases(echeancier.phases[0].start_date, prix.id, produit, versementsCents),
  })
  return echeancier.id
}

type Phase = Stripe.SubscriptionScheduleUpdateParams.Phase

// Phases de l'échéancier : la première garde sa date de début (celle du premier
// versement, déjà payé). Exportée pour les tests.
export function construirePhases(
  debut: number,
  prixId: string,
  produitId: string,
  versementsCents: number[],
): Phase[] {
  const premier = versementsCents[0]
  const dernier = versementsCents[versementsCents.length - 1]
  const mois = (n: number) => ({ interval: "month" as const, interval_count: n })

  if (versementsCents.slice(1).every((v) => v === premier)) {
    return [
      { items: [{ price: prixId, quantity: 1 }], start_date: debut, duration: mois(versementsCents.length) },
    ]
  }
  return [
    {
      items: [{ price: prixId, quantity: 1 }],
      start_date: debut,
      duration: mois(versementsCents.length - 1),
    },
    {
      items: [
        {
          price_data: {
            currency: "cad",
            product: produitId,
            unit_amount: dernier,
            recurring: { interval: "month" },
          },
          quantity: 1,
        },
      ],
      duration: mois(1),
    },
  ]
}
