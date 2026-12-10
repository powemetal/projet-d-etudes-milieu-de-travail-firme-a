import { beforeEach, describe, expect, it, vi } from "vitest"

// #150 : un client Stripe enregistré mais inutilisable (créé en mode test, lu
// avec sk_live_ ; ou supprimé dans le tableau de bord) est remplacé par un
// nouveau client du mode courant.
const base = vi.hoisted(() => ({
  // stripeCustomerId du compte en base.
  enregistre: null as string | null,
  // Réponse de customers.retrieve : client, client supprimé, ou erreur.
  retrieve: { id: "cus_ok" } as { id: string; deleted?: boolean } | Error,
  // Valeur écrite par un autre paiement entre la lecture et la mise à jour.
  concurrent: null as string | null,
  journal: [] as string[],
}))

vi.mock("@/lib/stripe", () => ({
  stripe: () => ({
    customers: {
      retrieve: vi.fn(async (id: string) => {
        base.journal.push(`retrieve ${id}`)
        if (base.retrieve instanceof Error) throw base.retrieve
        return base.retrieve
      }),
      create: vi.fn(async () => {
        base.journal.push("create")
        return { id: "cus_nouveau" }
      }),
    },
  }),
}))

vi.mock("@/lib/db", () => ({
  prisma: {
    compteUtilisateur: {
      findUniqueOrThrow: vi.fn(async () => ({ stripeCustomerId: base.enregistre })),
      // Mise à jour conditionnelle : seulement si la valeur en base est encore
      // celle lue au début (where.stripeCustomerId).
      updateMany: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { stripeCustomerId: string | null }
          data: { stripeCustomerId: string }
        }) => {
          if (base.concurrent !== null) base.enregistre = base.concurrent
          if (base.enregistre !== where.stripeCustomerId) return { count: 0 }
          base.enregistre = data.stripeCustomerId
          base.journal.push(`update ${where.stripeCustomerId} -> ${data.stripeCustomerId}`)
          return { count: 1 }
        },
      ),
    },
  },
}))

import { obtenirClientStripe } from "./paiement.serveur"

const COMPTE = { compteId: 7, email: "parent@exemple.com" }

function erreurStripe(code: string): Error {
  return Object.assign(new Error(code), { code })
}

beforeEach(() => {
  base.enregistre = null
  base.retrieve = { id: "cus_ok" }
  base.concurrent = null
  base.journal = []
})

describe("obtenirClientStripe (#150)", () => {
  it("aucun client : en crée un et l'enregistre", async () => {
    expect(await obtenirClientStripe(COMPTE)).toBe("cus_nouveau")
    expect(base.journal).toEqual(["create", "update null -> cus_nouveau"])
  })

  it("client valide dans le mode courant : réutilisé, rien n'est créé", async () => {
    base.enregistre = "cus_ok"
    expect(await obtenirClientStripe(COMPTE)).toBe("cus_ok")
    expect(base.journal).toEqual(["retrieve cus_ok"])
  })

  it("client du mode test lu avec sk_live_ (resource_missing) : remplacé", async () => {
    base.enregistre = "cus_test"
    base.retrieve = erreurStripe("resource_missing")
    expect(await obtenirClientStripe(COMPTE)).toBe("cus_nouveau")
    expect(base.journal).toEqual(["retrieve cus_test", "create", "update cus_test -> cus_nouveau"])
  })

  it("client supprimé dans Stripe (deleted: true) : remplacé", async () => {
    base.enregistre = "cus_supprime"
    base.retrieve = { id: "cus_supprime", deleted: true }
    expect(await obtenirClientStripe(COMPTE)).toBe("cus_nouveau")
    expect(base.enregistre).toBe("cus_nouveau")
  })

  it("autre erreur Stripe (panne) : relancée, rien n'est créé ni modifié", async () => {
    base.enregistre = "cus_ok"
    base.retrieve = erreurStripe("api_error")
    await expect(obtenirClientStripe(COMPTE)).rejects.toThrow("api_error")
    expect(base.journal).toEqual(["retrieve cus_ok"])
    expect(base.enregistre).toBe("cus_ok")
  })

  it("deux paiements se croisent : le client enregistré en premier est gardé", async () => {
    base.enregistre = "cus_test"
    base.retrieve = erreurStripe("resource_missing")
    base.concurrent = "cus_gagnant"
    expect(await obtenirClientStripe(COMPTE)).toBe("cus_gagnant")
    expect(base.enregistre).toBe("cus_gagnant")
  })
})
