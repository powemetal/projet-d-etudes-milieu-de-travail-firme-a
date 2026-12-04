// Test des 3 versements mensuels avec une horloge de test Stripe (US-08, #70, RM-04).
// Stripe en mode TEST seulement, depuis web/ :
//   npx tsx scripts/test-versements-horloge.ts
// Reproduit ce que fait Checkout (abonnement au montant du premier versement),
// applique convertirEnEcheancier comme le webhook, puis avance l'horloge de
// 3 mois : 3 factures payées (dernière ajustée au cent), puis abonnement arrêté.
// L'horloge et tout ce qui y est rattaché sont supprimés à la fin.
import "dotenv/config"
import { convertirEnEcheancier } from "@/lib/echeancier.serveur"
import { stripe } from "@/lib/stripe"
import { calculerEcheances, repartirVersements } from "@/lib/versements"

const TOTAL_CENTS = 62_087 // exemple du cahier § 3.2
const s = stripe()

function verifier(condition: boolean, message: string): void {
  if (!condition) throw new Error(`ÉCHEC : ${message}`)
  console.log(`  ✓ ${message}`)
}

async function avancer(horlogeId: string, date: Date): Promise<void> {
  await s.testHelpers.testClocks.advance(horlogeId, { frozen_time: Math.floor(date.getTime() / 1000) })
  for (;;) {
    const horloge = await s.testHelpers.testClocks.retrieve(horlogeId)
    if (horloge.status === "ready") return
    if (horloge.status === "internal_failure") throw new Error("Horloge de test en échec.")
    await new Promise((r) => setTimeout(r, 2000))
  }
}

async function principal(): Promise<void> {
  const versements = repartirVersements(TOTAL_CENTS)
  console.log(`Versements attendus : ${versements.join(", ")} cents`)

  const debut = new Date()
  const horloge = await s.testHelpers.testClocks.create({
    frozen_time: Math.floor(debut.getTime() / 1000),
    name: "Studio Pirouette — test versements",
  })
  try {
    const client = await s.customers.create({
      email: "test-versements@exemple.test",
      test_clock: horloge.id,
      payment_method: "pm_card_visa",
      invoice_settings: { default_payment_method: "pm_card_visa" },
    })
    const produit = await s.products.create({ name: "Versement mensuel — test" })
    const abonnement = await s.subscriptions.create({
      customer: client.id,
      items: [
        {
          price_data: {
            currency: "cad",
            product: produit.id,
            unit_amount: versements[0],
            recurring: { interval: "month" },
          },
        },
      ],
    })
    verifier(abonnement.status === "active", "abonnement actif après le premier versement")

    const echeancier = await convertirEnEcheancier(abonnement.id, versements)
    const encore = await convertirEnEcheancier(abonnement.id, versements)
    verifier(encore === echeancier, "un second appel réutilise le même échéancier (webhook renvoyé)")

    // Un jour après chaque échéance suivante, puis un mois après la dernière.
    const echeances = calculerEcheances(debut)
    const jour = 24 * 60 * 60 * 1000
    for (const date of [...echeances.slice(1), new Date(echeances[2].getTime() + 31 * jour)]) {
      await avancer(horloge.id, new Date(date.getTime() + jour))
    }

    const factures = await s.invoices.list({ subscription: abonnement.id, limit: 10 })
    const payees = factures.data
      .filter((f) => f.status === "paid")
      .sort((a, b) => a.created - b.created)
      .map((f) => f.amount_paid)
    verifier(
      JSON.stringify(payees) === JSON.stringify(versements),
      `3 factures payées : ${payees.join(", ")} cents`,
    )
    const fin = await s.subscriptions.retrieve(abonnement.id)
    verifier(fin.status === "canceled", "abonnement arrêté après le 3e versement (aucune reconduction)")
    console.log("Test des versements réussi.")
  } finally {
    await s.testHelpers.testClocks.del(horloge.id)
  }
}

principal().catch((erreur) => {
  console.error(erreur)
  process.exit(1)
})
