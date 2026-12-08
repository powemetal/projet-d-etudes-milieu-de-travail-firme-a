import { beforeEach, describe, expect, it, vi } from "vitest"

// #140 (RM-01) : base simulée pour vérifier les verrous, leur ordre, le filtre
// des inscriptions actives et qu'un refus ne modifie rien.
const base = vi.hoisted(() => ({
  salleExiste: true,
  // Inscriptions actives par cours et statut, comme groupBy les renverrait.
  parStatut: [] as { coursId: number; statut: string; _count: { _all: number } }[],
  coursLu: null as unknown,
  journal: [] as string[],
  dernierGroupBy: null as unknown,
}))

vi.mock("@/lib/db", () => {
  const client = {
    $queryRaw: vi.fn(async (sql: TemplateStringsArray) => {
      const texte = sql.join("?")
      base.journal.push(texte)
      return texte.includes(`FROM "Salle"`) && base.salleExiste ? [{ salleId: 3 }] : []
    }),
    inscriptionEleve: {
      groupBy: vi.fn(async (args: unknown) => {
        base.dernierGroupBy = args
        base.journal.push("inscription.groupBy")
        return base.parStatut
      }),
    },
    cours: {
      findUnique: vi.fn(async (args: { where: { coursId: number } }) => {
        base.coursLu = args.where.coursId
        base.journal.push("cours.findUnique")
        return {
          2: { nom: "Jazz", jourSemaine: "LUNDI", heureDebut: new Date("1970-01-01T18:00:00Z") },
          4: { nom: "Ballet", jourSemaine: "MARDI", heureDebut: new Date("1970-01-01T17:30:00Z") },
        }[args.where.coursId]
      }),
    },
    salle: {
      update: vi.fn(async ({ data }: { data: { capacite: number } }) => {
        base.journal.push(`salle.update ${data.capacite}`)
        return {}
      }),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => {
      base.journal.push("transaction.debut")
      const r = await fn(client)
      base.journal.push("transaction.fin")
      return r
    }),
  }
  return { prisma: client }
})

import { MESSAGE_SALLE_INTROUVABLE, modifierSalleVerifiee } from "./salle.serveur"

const MAINTENANT = new Date("2026-12-08T15:00:00Z")
const modifier = (capacite: number) =>
  modifierSalleVerifiee(3, { nom: "Studio A", capacite }, MAINTENANT)

beforeEach(() => {
  base.salleExiste = true
  // Cours 1 (Hip-hop) : 4 payées. Cours 2 (Jazz) : 3 payées + 2 en attente = 5.
  base.parStatut = [
    { coursId: 1, statut: "CONFIRMEE", _count: { _all: 4 } },
    { coursId: 2, statut: "CONFIRMEE", _count: { _all: 3 } },
    { coursId: 2, statut: "EN_ATTENTE_PAIEMENT", _count: { _all: 2 } },
  ]
  base.coursLu = null
  base.journal = []
  base.dernierGroupBy = null
})

describe("modifierSalleVerifiee (#140, RM-01)", () => {
  it("accepte la capacité égale au cours le plus rempli (5)", async () => {
    expect(await modifier(5)).toBeNull()
    expect(base.journal).toContain("salle.update 5")
  })

  it("refuse une place de moins (4), nomme le cours le plus rempli et ne modifie rien", async () => {
    expect(await modifier(4)).toEqual({
      erreurs: {
        capacite: [
          "La capacité (4) est inférieure aux inscriptions du cours Jazz • Lundi 18h00 (5 : 3 payées, 2 en attente de paiement, réservées 30 minutes).",
        ],
      },
    })
    expect(base.coursLu).toBe(2)
    expect(base.journal.some((l) => l.startsWith("salle.update"))).toBe(false)
  })

  it("égalité entre deux cours : le plus petit coursId est nommé (message stable)", async () => {
    base.parStatut = [
      { coursId: 4, statut: "CONFIRMEE", _count: { _all: 5 } },
      { coursId: 2, statut: "CONFIRMEE", _count: { _all: 5 } },
    ]
    await modifier(4)
    expect(base.coursLu).toBe(2)
  })

  it("salle sans inscription active : toute capacité valide est acceptée", async () => {
    base.parStatut = []
    expect(await modifier(1)).toBeNull()
  })

  it("verrouille la salle puis ses cours (ordre croissant) avant de compter, dans la transaction", async () => {
    await modifier(12)
    const etapes = base.journal.map((l) =>
      l.includes(`FROM "Salle"`) && l.includes("FOR UPDATE")
        ? "verrou salle"
        : l.includes(`FROM "Cours"`) && l.includes(`ORDER BY "coursId" FOR UPDATE`)
          ? "verrou cours"
          : l,
    )
    expect(etapes).toEqual([
      "transaction.debut",
      "verrou salle",
      "verrou cours",
      "inscription.groupBy",
      "cours.findUnique",
      "salle.update 12",
      "transaction.fin",
    ])
  })

  it("compte seulement les inscriptions confirmées ou en attente non expirée (pas le panier)", async () => {
    await modifier(12)
    expect(base.dernierGroupBy).toEqual({
      by: ["coursId", "statut"],
      where: {
        cours: { salleId: 3 },
        OR: [
          { statut: "CONFIRMEE" },
          {
            statut: "EN_ATTENTE_PAIEMENT",
            commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: MAINTENANT } },
          },
        ],
      },
      _count: { _all: true },
    })
  })

  it("salle supprimée entre-temps : message, aucune modification", async () => {
    base.salleExiste = false
    expect(await modifier(12)).toEqual({ message: MESSAGE_SALLE_INTROUVABLE })
    expect(base.journal.some((l) => l.startsWith("salle.update"))).toBe(false)
  })
})
