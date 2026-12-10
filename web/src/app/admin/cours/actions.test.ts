import { beforeEach, describe, expect, it, vi } from "vitest"

// #147 : modifierCours compte les inscriptions actives comme RM-01
// (CONFIRMEE + réservation non expirée), pas les paniers ni les réservations expirées.
const base = vi.hoisted(() => ({
  actives: 0,
  dernierCount: null as { where: Record<string, unknown> } | null,
  update: vi.fn(),
}))

vi.mock("@/lib/acces-admin", () => ({ exigerAdmin: vi.fn(async () => ({ compteId: 1 })) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("@/lib/db", () => ({
  prisma: {
    cours: { findUnique: vi.fn(async () => ({ coursId: 5 })), update: base.update },
    salle: { findUnique: vi.fn(async () => ({ salleId: 1, capacite: 20 })) },
    professeur: { findUnique: vi.fn(async () => ({ professeurId: 1 })) },
    inscriptionEleve: {
      count: vi.fn(async (args: { where: Record<string, unknown> }) => {
        base.dernierCount = args
        return base.actives
      }),
    },
  },
}))

import { modifierCours } from "./actions"

function formulaire(capacite: number) {
  const f = new FormData()
  for (const [k, v] of Object.entries({
    nom: "Jazz",
    discipline: "Jazz",
    description: "Cours",
    image: "/jazz.jpg",
    jourSemaine: "LUNDI",
    heureDebut: "18:00",
    dureeMinutes: "60",
    nombreCours: "10",
    capacite: String(capacite),
    prix: "100",
    session: "HIVER",
    annee: "2027",
    dateDebutSession: "2027-01-12",
    salleId: "1",
    professeurId: "1",
  })) {
    f.set(k, v)
  }
  return f
}

beforeEach(() => {
  base.actives = 3
  base.dernierCount = null
  base.update.mockClear()
})

describe("modifierCours : capacité (RM-01, #147)", () => {
  it("filtre les inscriptions : confirmées + réservations non expirées seulement", async () => {
    await modifierCours(5, {}, formulaire(4))
    const where = base.dernierCount!.where
    expect(where.coursId).toBe(5)
    expect(where.statut).toBeUndefined()
    expect(where.OR).toEqual([
      { statut: "CONFIRMEE" },
      {
        statut: "EN_ATTENTE_PAIEMENT",
        commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: expect.any(Date) } },
      },
    ])
  })

  it("capacité égale aux inscriptions actives : acceptée", async () => {
    const etat = await modifierCours(5, {}, formulaire(3))
    expect(etat).toBeUndefined()
    expect(base.update).toHaveBeenCalledOnce()
  })

  it("capacité sous les inscriptions actives : refusée", async () => {
    const etat = await modifierCours(5, {}, formulaire(2))
    expect(etat.erreurs?.capacite).toBeDefined()
    expect(base.update).not.toHaveBeenCalled()
  })
})
