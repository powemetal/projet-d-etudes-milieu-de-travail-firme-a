import { env } from "@/lib/env"
import { stripe } from "@/lib/stripe"
import { traiterEvenementStripe } from "@/lib/webhook-stripe.serveur"

// Le corps brut est nécessaire à la vérification de la signature.
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// #67 : webhooks Stripe. Signature vérifiée (ENF-02, sinon HTTP 400), puis
// traitement idempotent (RM-12). Une erreur de traitement répond 500 : Stripe
// renverra l'événement plus tard.
export async function POST(requete: Request): Promise<Response> {
  const signature = requete.headers.get("stripe-signature")
  if (!signature) return new Response("Signature Stripe absente.", { status: 400 })

  const corps = await requete.text()
  let evenement
  try {
    evenement = stripe().webhooks.constructEvent(corps, signature, env.STRIPE_WEBHOOK_SECRET)
  } catch {
    return new Response("Signature Stripe invalide.", { status: 400 })
  }

  try {
    const resultat = await traiterEvenementStripe(evenement)
    return Response.json({ recu: true, resultat })
  } catch (erreur) {
    console.error(`Webhook Stripe ${evenement.id} (${evenement.type}) en échec`, erreur)
    return new Response("Erreur de traitement.", { status: 500 })
  }
}
