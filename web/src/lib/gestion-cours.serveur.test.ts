import { beforeEach, describe, expect, it, vi } from "vitest"

// On vérifie les filtres envoyés à Prisma : c'est eux qui isolent les professeurs
// (critère 3 de #53) et qui limitent le prof aux élèves confirmés (critère 1).
const findMany = vi.hoisted(() => vi.fn())
vi.mock("@/lib/db", () => ({ prisma: { cours: { findMany } } }))

import { listerCoursGestion } from "./gestion-cours.serveur"

type Args = {
  where: { professeurId?: number }
  select: { inscriptions: { where: unknown } }
}
const dernierAppel = () => findMany.mock.calls.at(-1)?.[0] as Args

beforeEach(() => {
  findMany.mockReset()
  findMany.mockResolvedValue([])
})

describe("listerCoursGestion", () => {
  it("prof : seulement ses cours", async () => {
    await listerCoursGestion(7)
    expect(dernierAppel().where).toEqual({ professeurId: 7 })
  })

  it("prof : seulement les élèves confirmés (pas les réservations)", async () => {
    await listerCoursGestion(7)
    expect(dernierAppel().select.inscriptions.where).toEqual({ statut: "CONFIRMEE" })
  })

  it("admin : tous les cours, inscriptions actives (RM-01)", async () => {
    await listerCoursGestion()
    const args = dernierAppel()
    expect(args.where).toEqual({})
    expect(args.select.inscriptions.where).toMatchObject({
      OR: [{ statut: "CONFIRMEE" }, expect.objectContaining({ statut: "EN_ATTENTE_PAIEMENT" })],
    })
  })
})
