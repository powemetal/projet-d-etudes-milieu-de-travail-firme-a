// Test des versements mensuels avec une horloge de test Stripe (US-08 #70, US-09 #71).
// Stripe en mode TEST seulement, depuis web/ :
//   npx tsx scripts/test-versements-horloge.ts
// Reproduit ce que fait Checkout (abonnement au montant du premier versement),
// applique convertirEnEcheancier comme le webhook, puis avance l'horloge de
// 3 mois : 3 factures payées (dernière ajustée au cent), puis abonnement arrêté.
// Scénario 2 (RM-05) : le 2e versement est refusé; l'abonnement doit rester en
// souffrance (past_due), pas être annulé, après les nouvelles tentatives de Stripe.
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

const JOUR_MS = 24 * 60 * 60 * 1000
const versements = repartirVersements(TOTAL_CENTS)

// Ce que fait Checkout : client avec une carte valide, abonnement au montant
// du premier versement (payé), puis conversion en échéancier comme le webhook.
async function creerAbonnement(horlogeId: string) {
  const client = await s.customers.create({
    email: "test-versements@exemple.test",
    test_clock: horlogeId,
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
  return { client, abonnement }
}

async function avecHorloge(nom: string, scenario: (horlogeId: string, debut: Date) => Promise<void>) {
  console.log(`\n${nom}`)
  const debut = new Date()
  const horloge = await s.testHelpers.testClocks.create({
    frozen_time: Math.floor(debut.getTime() / 1000),
    name: `Studio Pirouette — ${nom}`,
  })
  try {
    await scenario(horloge.id, debut)
  } finally {
    await s.testHelpers.testClocks.del(horloge.id)
  }
}

async function scenarioTroisVersements(horlogeId: string, debut: Date): Promise<void> {
  const { abonnement } = await creerAbonnement(horlogeId)
  {
    const echeancier = await convertirEnEcheancier(abonnement.id, versements)
    const encore = await convertirEnEcheancier(abonnement.id, versements)
    verifier(encore === echeancier, "un second appel réutilise le même échéancier (webhook renvoyé)")

    // Un jour après chaque échéance suivante, puis un mois après la dernière.
    const echeances = calculerEcheances(debut)
    for (const date of [...echeances.slice(1), new Date(echeances[2].getTime() + 31 * JOUR_MS)]) {
      await avancer(horlogeId, new Date(date.getTime() + JOUR_MS))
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
  }
}

async function scenarioVersementRefuse(horlogeId: string, debut: Date): Promise<void> {
  const { client, abonnement } = await creerAbonnement(horlogeId)
  await convertirEnEcheancier(abonnement.id, versements)
  // Carte acceptée à l'enregistrement, mais refusée aux prélèvements suivants.
  const carteRefusee = await s.paymentMethods.attach("pm_card_chargeCustomerFail", {
    customer: client.id,
  })
  await s.customers.update(client.id, {
    invoice_settings: { default_payment_method: carteRefusee.id },
  })

  const echeances = calculerEcheances(debut)
  // La facture de renouvellement reste un brouillon une heure; Stripe la
  // finalise et tente le prélèvement à l'avance suivante de l'horloge.
  await avancer(horlogeId, new Date(echeances[1].getTime() + JOUR_MS))
  await avancer(horlogeId, new Date(echeances[1].getTime() + 2 * JOUR_MS))
  const factures = await s.invoices.list({ subscription: abonnement.id, limit: 10 })
  const deuxieme = factures.data.find((f) => f.billing_reason === "subscription_cycle")
  verifier(deuxieme?.status === "open", "2e versement refusé : facture impayée (invoice.payment_failed)")
  verifier(
    (await s.subscriptions.retrieve(abonnement.id)).status === "past_due",
    "abonnement en souffrance (past_due) pendant les nouvelles tentatives",
  )

  // Après toutes les nouvelles tentatives de Stripe (jusqu'à environ 3 semaines).
  await avancer(horlogeId, new Date(echeances[1].getTime() + 25 * JOUR_MS))
  const statut = (await s.subscriptions.retrieve(abonnement.id)).status
  if (statut === "canceled") {
    throw new Error(
      "ÉCHEC : Stripe annule l'abonnement après les tentatives. Dashboard Stripe → " +
        "Billing → Revenue recovery → Retries : choisir de laisser l'abonnement en souffrance " +
        "(past due) au lieu de l'annuler (RM-05, RM-06).",
    )
  }
  verifier(true, `après les nouvelles tentatives, l'abonnement n'est pas annulé (statut : ${statut})`)
}

async function principal(): Promise<void> {
  console.log(`Versements attendus : ${versements.join(", ")} cents`)
  await avecHorloge("3 versements payés", scenarioTroisVersements)
  await avecHorloge("2e versement refusé", scenarioVersementRefuse)
  console.log("\nTests des versements réussis.")
}

principal().catch((erreur) => {
  console.error(erreur)
  process.exit(1)
})
