import { beforeEach, describe, expect, it, vi } from "vitest"

// US-16 : base et Clerk simulés, pour vérifier le verrou, l'ordre des opérations
// (base d'abord, Clerk ensuite) et qu'un refus ne modifie rien.
type CompteFictif = {
  anonymiseLe: Date | null
  stripeCustomerId?: string | null
  roles: { role: { nom: string } }[]
  commandes: {
    statut: string
    expireLe: Date
    inscriptions: { statut: string; cours: { dateDebutSession: Date } }[]
  }[]
}

const base = vi.hoisted(() => ({
  compte: null as CompteFictif | null,
  journal: [] as string[],
  clerkEchoue: false,
  // Code d'erreur renvoyé par Stripe à la suppression du client, ou null si elle réussit.
  erreurStripe: null as string | null,
  appelsStripe: 0,
}))

vi.mock("@/lib/stripe", () => ({
  stripe: () => ({
    customers: {
      del: vi.fn(async (id: string) => {
        base.appelsStripe++
        if (base.erreurStripe) throw Object.assign(new Error("Stripe"), { code: base.erreurStripe })
        base.journal.push(`stripe.customers.del ${id}`)
      }),
    },
  }),
}))

vi.mock("@/lib/db", () => {
  const client = {
    $queryRaw: vi.fn(async (sql: TemplateStringsArray) => {
      base.journal.push(sql.join("?"))
      return []
    }),
    $executeRaw: vi.fn(async (sql: TemplateStringsArray) => {
      base.journal.push(sql.join("?"))
      return 1
    }),
    compteUtilisateur: {
      findUnique: vi.fn(async () => base.compte),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        // Le clerkId ne doit jamais changer avec le reste des données (revue de #32).
        if (data.email && "clerkId" in data) throw new Error("clerkId modifié dans la transaction")
        // #136 : stripeCustomerId n'est jamais vidé dans la transaction.
        if (data.email && "stripeCustomerId" in data) throw new Error("stripeCustomerId modifié dans la transaction")
        base.journal.push(
          data.email
            ? `compte.update ${data.email}`
            : "stripeCustomerId" in data
              ? `compte.stripeCustomerId ${data.stripeCustomerId}`
              : `compte.clerkId ${data.clerkId}`,
        )
        return {}
      }),
    },
    eleve: {
      updateMany: vi.fn(async () => {
        base.journal.push("eleve.updateMany")
        return { count: 2 }
      }),
    },
    inscriptionEleve: {
      updateMany: vi.fn(async () => {
        base.journal.push("inscription.updateMany")
        return { count: 0 }
      }),
    },
    demandeRemboursement: {
      updateMany: vi.fn(async (args: { where: unknown; data: { motif: string } }) => {
        base.journal.push(`demande.updateMany ${JSON.stringify(args)}`)
        return { count: 1 }
      }),
    },
    commande: {
      updateMany: vi.fn(async () => {
        base.journal.push("commande.updateMany")
        return { count: 0 }
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => {
      const r = await fn(client)
      base.journal.push("transaction.fin")
      return r
    }),
  }
  return { prisma: client }
})

vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: vi.fn(async () => ({
    users: {
      deleteUser: vi.fn(async (id: string) => {
        if (base.clerkEchoue) throw new Error("Clerk indisponible")
        base.journal.push(`clerk.deleteUser ${id}`)
      }),
    },
  })),
}))

import { anonymiserCompte } from "./anonymisation.serveur"

function parent(commandes: CompteFictif["commandes"] = []): CompteFictif {
  return { anonymiseLe: null, roles: [{ role: { nom: "PARENT" } }], commandes }
}

beforeEach(() => {
  base.compte = parent()
  base.journal = []
  base.clerkEchoue = false
  base.erreurStripe = null
  base.appelsStripe = 0
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("anonymiserCompte", () => {
  it("verrouille le compte, anonymise, supprime l'utilisateur Clerk, puis efface le clerkId", async () => {
    const r = await anonymiserCompte(7, "user_abc")
    expect(r).toEqual({ ok: true })
    expect(base.journal[0]).toMatch(/FOR UPDATE/)
    expect(base.journal).toContain("compte.update anonyme-7@invalid")
    expect(base.journal).toContain("eleve.updateMany")
    // Enfants : date généralisée, jamais mise à null (contrainte CHECK de la base).
    expect(base.journal.some((l) => /date_trunc\('year'/.test(l) && /NOT "estTitulaire"/.test(l))).toBe(true)
    // Le clerkId neutre est posé seulement après la suppression chez Clerk.
    expect(base.journal.slice(-2)).toEqual(["clerk.deleteUser user_abc", "compte.clerkId anonyme-7"])
  })

  it("neutralise le motif des demandes de remboursement du compte (#135)", async () => {
    expect(await anonymiserCompte(7, "user_abc")).toEqual({ ok: true })
    const ligne = base.journal.find((l) => l.startsWith("demande.updateMany"))
    expect(ligne).toBeDefined()
    expect(JSON.parse(ligne!.replace("demande.updateMany ", ""))).toEqual({
      where: { commande: { compteId: 7 } },
      data: { motif: "Motif anonymisé" },
    })
    // Dans la transaction, avant Clerk.
    expect(base.journal.indexOf(ligne!)).toBeLessThan(base.journal.indexOf("clerk.deleteUser user_abc"))
  })

  it("supprime le client Stripe après la fin de la transaction, avant Clerk (#136)", async () => {
    base.compte = { ...parent(), stripeCustomerId: "cus_123" }
    expect(await anonymiserCompte(7, "user_abc")).toEqual({ ok: true })
    const i = base.journal.indexOf("stripe.customers.del cus_123")
    expect(i).toBeGreaterThan(base.journal.indexOf("transaction.fin"))
    // L'identifiant est vidé seulement après la suppression réussie, avant Clerk.
    expect(base.journal.indexOf("compte.stripeCustomerId null")).toBe(i + 1)
    expect(i).toBeLessThan(base.journal.indexOf("clerk.deleteUser user_abc"))
  })

  it("si Stripe échoue : réessaie une fois, journalise, garde l'anonymisation et ferme l'accès (#136)", async () => {
    base.compte = { ...parent(), stripeCustomerId: "cus_123" }
    base.erreurStripe = "api_error"
    expect(await anonymiserCompte(7, "user_abc")).toEqual({ ok: true })
    expect(base.appelsStripe).toBe(2)
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("cus_123"), expect.any(Error))
    expect(base.journal).toContain("compte.update anonyme-7@invalid")
    expect(base.journal).toContain("clerk.deleteUser user_abc")
    // L'identifiant reste en base : trace durable du client Stripe à purger.
    expect(base.journal.some((l) => l.startsWith("compte.stripeCustomerId"))).toBe(false)
  })

  it("ne contacte pas Stripe si le compte n'a pas de client Stripe", async () => {
    expect(await anonymiserCompte(7, "user_abc")).toEqual({ ok: true })
    expect(base.appelsStripe).toBe(0)
    expect(base.journal.some((l) => l.startsWith("compte.stripeCustomerId"))).toBe(false)
  })

  it("un client Stripe déjà supprimé (nouvel essai) n'est pas une erreur", async () => {
    base.compte = { ...parent(), stripeCustomerId: "cus_123" }
    base.erreurStripe = "resource_missing"
    expect(await anonymiserCompte(7, "user_abc")).toEqual({ ok: true })
    // Traité comme un succès : l'identifiant est vidé.
    expect(base.journal).toContain("compte.stripeCustomerId null")
  })

  it("ne modifie rien et ne touche pas à Clerk si une commande est en versements", async () => {
    base.compte = parent([{ statut: "EN_COURS_VERSEMENTS", expireLe: new Date(), inscriptions: [] }])
    const r = await anonymiserCompte(7, "user_abc")
    expect(r.ok).toBe(false)
    expect(base.journal.filter((l) => !/FOR UPDATE|transaction\.fin/.test(l))).toEqual([])
  })

  it("refuse un compte déjà anonymisé", async () => {
    base.compte = { ...parent(), anonymiseLe: new Date() }
    expect((await anonymiserCompte(7, "user_abc")).ok).toBe(false)
  })

  it("garde l'anonymisation et le vrai clerkId si Clerk échoue, et le signale", async () => {
    base.clerkEchoue = true
    const r = await anonymiserCompte(7, "user_abc")
    // #134 : le navigateur est prévenu de fermer quand même la session.
    expect(r).toEqual({ ok: false, raison: expect.stringContaining("ont été anonymisées"), accesNonFerme: true })
    expect(r.ok === false && r.raison).toMatch(/Contactez le secrétariat/)
    expect(base.journal).toContain("compte.update anonyme-7@invalid")
    // Le compte reste lié à l'utilisateur Clerk : obtenirCompteCourant() le
    // trouve (anonymisé, donc refusé) et ne le recrée pas.
    expect(base.journal.some((l) => l.startsWith("compte.clerkId"))).toBe(false)
  })
})
