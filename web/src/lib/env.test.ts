import { afterEach, describe, expect, it, vi } from "vitest"

const valide = {
  DATABASE_URL: "postgresql://localhost/test",
  DATABASE_URL_UNPOOLED: "postgresql://localhost/test",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_x",
  CLERK_SECRET_KEY: "sk_test_x",
  STRIPE_SECRET_KEY: "sk_test_y",
  STRIPE_WEBHOOK_SECRET: "whsec_x",
}

// env.ts valide process.env à l'import : on le simule avant de charger le module.
async function importerEnv(variables: Record<string, string>) {
  vi.resetModules()
  for (const [cle, valeur] of Object.entries(variables)) vi.stubEnv(cle, valeur)
  return import("./env")
}

afterEach(() => vi.unstubAllEnvs())

describe("env", () => {
  it("accepte une configuration complète", async () => {
    const { env } = await importerEnv(valide)
    expect(env.DATABASE_URL).toBe(valide.DATABASE_URL)
  })

  it("échoue clairement quand une variable requise manque", async () => {
    const { lireEnv } = await importerEnv(valide)
    const incomplet: Record<string, string | undefined> = { ...valide }
    delete incomplet.DATABASE_URL_UNPOOLED
    expect(() => lireEnv(incomplet)).toThrow(/DATABASE_URL_UNPOOLED/)
  })

  it("exige les clés Stripe (US-07)", async () => {
    const { lireEnv } = await importerEnv(valide)
    const sansStripe: Record<string, string | undefined> = { ...valide }
    delete sansStripe.STRIPE_SECRET_KEY
    delete sansStripe.STRIPE_WEBHOOK_SECRET
    expect(() => lireEnv(sansStripe)).toThrow(/STRIPE_SECRET_KEY[\s\S]*STRIPE_WEBHOOK_SECRET/)
  })

  it("refuse une clé Stripe de production (mode test seulement)", async () => {
    const { lireEnv } = await importerEnv(valide)
    expect(() => lireEnv({ ...valide, STRIPE_SECRET_KEY: "sk_live_x" })).toThrow(
      /STRIPE_SECRET_KEY/,
    )
  })

  it("refuse une valeur vide", async () => {
    const { lireEnv } = await importerEnv(valide)
    expect(() => lireEnv({ ...valide, CLERK_SECRET_KEY: "" })).toThrow(
      /CLERK_SECRET_KEY/,
    )
  })
})
