import { describe, expect, it, vi } from "vitest"

// #147 : la colonne « Inscrits » du tableau de bord utilise le filtre RM-01
// (confirmées + réservations non expirées), comme « Places restantes ».
const findMany = vi.hoisted(() => vi.fn(async () => []))

vi.mock("@/lib/acces-admin", () => ({ exigerAdmin: vi.fn(async () => ({ compteId: 1 })) }))
vi.mock("@/lib/db", () => ({ prisma: { cours: { findMany } } }))
vi.mock("@/lib/places.serveur", () => ({ placesRestantesPourCours: vi.fn(async () => new Map()) }))
vi.mock("@/lib/retards.serveur", () => ({ listerCommandesEnRetard: vi.fn(async () => []) }))

import TableauDeBord from "./page"

describe("tableau de bord : colonne Inscrits (#147)", () => {
  it("compte avec le filtre RM-01, pas tous les statuts actifs", async () => {
    await TableauDeBord()
    const args = findMany.mock.calls[0] as unknown as [
      { select: { _count: { select: { inscriptions: { where: Record<string, unknown> } } } } },
    ]
    const where = args[0].select._count.select.inscriptions.where
    expect(where.statut).toBeUndefined()
    expect(where.OR).toEqual([
      { statut: "CONFIRMEE" },
      {
        statut: "EN_ATTENTE_PAIEMENT",
        commande: { statut: "EN_ATTENTE_PAIEMENT", expireLe: { gt: expect.any(Date) } },
      },
    ])
  })
})
