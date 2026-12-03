import { beforeEach, describe, expect, it, vi } from "vitest"

// US-16 : base et Clerk simulés, pour vérifier le verrou, l'ordre des opérations
// (base d'abord, Clerk ensuite) et qu'un refus ne modifie rien.
type CompteFictif = {
  anonymiseLe: Date | null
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
        base.journal.push(`compte.update ${data.email}`)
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
    commande: {
      updateMany: vi.fn(async () => {
        base.journal.push("commande.updateMany")
        return { count: 0 }
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(client)),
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
  vi.spyOn(console, "error").mockImplementation(() => {})
})

describe("anonymiserCompte", () => {
  it("verrouille le compte, anonymise, puis supprime l'utilisateur Clerk", async () => {
    const r = await anonymiserCompte(7, "user_abc")
    expect(r).toEqual({ ok: true })
    expect(base.journal[0]).toMatch(/FOR UPDATE/)
    expect(base.journal).toContain("compte.update anonyme-7@invalid")
    expect(base.journal).toContain("eleve.updateMany")
    // Enfants : date généralisée, jamais mise à null (contrainte CHECK de la base).
    expect(base.journal.some((l) => /date_trunc\('year'/.test(l) && /NOT "estTitulaire"/.test(l))).toBe(true)
    expect(base.journal.at(-1)).toBe("clerk.deleteUser user_abc")
  })

  it("ne modifie rien et ne touche pas à Clerk si une commande est en versements", async () => {
    base.compte = parent([{ statut: "EN_COURS_VERSEMENTS", expireLe: new Date(), inscriptions: [] }])
    const r = await anonymiserCompte(7, "user_abc")
    expect(r.ok).toBe(false)
    expect(base.journal.filter((l) => !/FOR UPDATE/.test(l))).toEqual([])
  })

  it("refuse un compte déjà anonymisé", async () => {
    base.compte = { ...parent(), anonymiseLe: new Date() }
    expect((await anonymiserCompte(7, "user_abc")).ok).toBe(false)
  })

  it("garde l'anonymisation si Clerk échoue et le signale", async () => {
    base.clerkEchoue = true
    const r = await anonymiserCompte(7, "user_abc")
    expect(r).toEqual({ ok: false, raison: expect.stringContaining("ont été anonymisées") })
    expect(base.journal).toContain("compte.update anonyme-7@invalid")
  })
})
