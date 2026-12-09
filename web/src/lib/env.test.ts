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

  // #143 : mise en production avec Stripe réel.
  it.each(["sk_test_y", "sk_live_y"])("accepte la clé secrète Stripe %s", async (cle) => {
    const { lireEnv } = await importerEnv(valide)
    expect(lireEnv({ ...valide, STRIPE_SECRET_KEY: cle }).STRIPE_SECRET_KEY).toBe(cle)
  })

  it.each(["pk_live_y", "rk_live_y", "sk_y", "whsec_y"])(
    "refuse %s comme clé secrète Stripe",
    async (cle) => {
      const { lireEnv } = await importerEnv(valide)
      expect(() => lireEnv({ ...valide, STRIPE_SECRET_KEY: cle })).toThrow(/STRIPE_SECRET_KEY/)
    },
  )

  // #143 : les 4 combinaisons de la paire de clés Clerk (publique, secrète).
  it.each([
    ["pk_test_x", "sk_test_x"],
    ["pk_live_x", "sk_live_x"],
  ])("accepte la paire Clerk du même mode %s + %s", async (publique, secrete) => {
    const { lireEnv } = await importerEnv(valide)
    const r = lireEnv({
      ...valide,
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: publique,
      CLERK_SECRET_KEY: secrete,
    })
    expect(r.CLERK_SECRET_KEY).toBe(secrete)
  })

  it.each([
    ["pk_test_x", "sk_live_x", /mode live alors que .* mode test/],
    ["pk_live_x", "sk_test_x", /mode test alors que .* mode live/],
  ])("refuse la paire Clerk mélangée %s + %s", async (publique, secrete, message) => {
    const { lireEnv } = await importerEnv(valide)
    const lire = () =>
      lireEnv({ ...valide, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: publique, CLERK_SECRET_KEY: secrete })
    expect(lire).toThrow(/CLERK_SECRET_KEY/)
    expect(lire).toThrow(message)
  })

  it("refuse une valeur vide", async () => {
    const { lireEnv } = await importerEnv(valide)
    expect(() => lireEnv({ ...valide, CLERK_SECRET_KEY: "" })).toThrow(
      /CLERK_SECRET_KEY/,
    )
  })
})
