import { beforeEach, describe, expect, it, vi } from "vitest"
import Stripe from "stripe"

// #67 : vérification de la signature (ENF-02) avec la vraie fonction de Stripe.
const SECRET = "whsec_secret_de_test"

vi.mock("@/lib/env", () => ({ env: { STRIPE_WEBHOOK_SECRET: "whsec_secret_de_test" } }))
vi.mock("@/lib/stripe", async () => {
  const { default: StripeReel } = await import("stripe")
  const client = new StripeReel("sk_test_factice")
  return { stripe: () => client }
})
vi.mock("@/lib/webhook-stripe.serveur", () => ({
  traiterEvenementStripe: vi.fn(async () => "traite"),
}))

import { traiterEvenementStripe } from "@/lib/webhook-stripe.serveur"
import { POST } from "./route"

const corps = JSON.stringify({
  id: "evt_test",
  object: "event",
  type: "checkout.session.completed",
  data: { object: { id: "cs_test_1" } },
})

function requete(signature?: string): Request {
  return new Request("http://localhost/api/webhooks/stripe", {
    method: "POST",
    body: corps,
    headers: signature ? { "stripe-signature": signature } : {},
  })
}

function signer(secret: string): string {
  return new Stripe("sk_test_factice").webhooks.generateTestHeaderString({ payload: corps, secret })
}

beforeEach(() => vi.clearAllMocks())

describe("POST /api/webhooks/stripe", () => {
  it("traite un événement correctement signé", async () => {
    const reponse = await POST(requete(signer(SECRET)))
    expect(reponse.status).toBe(200)
    expect(traiterEvenementStripe).toHaveBeenCalledWith(expect.objectContaining({ id: "evt_test" }))
  })

  it("rejette une signature invalide (HTTP 400) sans rien traiter", async () => {
    const reponse = await POST(requete(signer("whsec_autre_secret")))
    expect(reponse.status).toBe(400)
    expect(traiterEvenementStripe).not.toHaveBeenCalled()
  })

  it("rejette une requête sans signature (HTTP 400)", async () => {
    expect((await POST(requete())).status).toBe(400)
    expect(traiterEvenementStripe).not.toHaveBeenCalled()
  })

  it("répond 500 si le traitement échoue, pour que Stripe renvoie l'événement", async () => {
    vi.mocked(traiterEvenementStripe).mockRejectedValueOnce(new Error("base indisponible"))
    vi.spyOn(console, "error").mockImplementationOnce(() => {})
    expect((await POST(requete(signer(SECRET)))).status).toBe(500)
  })
})
