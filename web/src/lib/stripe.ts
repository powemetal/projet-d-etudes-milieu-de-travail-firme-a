import Stripe from "stripe"
import { env } from "@/lib/env"

const globalPourStripe = globalThis as unknown as { stripe?: Stripe }

// Client Stripe côté serveur seulement (clé secrète, mode test : voir env.ts).
// Créé au premier appel pour ne pas exiger la clé au moment du build.
export function stripe(): Stripe {
  globalPourStripe.stripe ??= new Stripe(env.STRIPE_SECRET_KEY)
  return globalPourStripe.stripe
}
