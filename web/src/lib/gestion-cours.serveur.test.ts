import { beforeEach, describe, expect, it, vi } from "vitest"

// On vérifie les filtres envoyés à Prisma : c'est eux qui isolent les professeurs
// (critère 3 de #53) et qui limitent le prof aux élèves confirmés (critère 1).
const findMany = vi.hoisted(() => vi.fn())
vi.mock("@/lib/db", () => ({ prisma: { cours: { findMany } } }))

import { listerCoursGestion } from "./gestion-cours.serveur"

type Args = {
  where: { professeurId?: number }
  select: {
    inscriptions: { where: unknown; select: { eleve: { select: { compte: unknown } } } }
  }
}

// Un cours fictif tel que Prisma le renverrait, avec ou sans le compte parent.
function coursFictif(compte?: { prenom: string; nom: string }) {
  return {
    coursId: 1,
    nom: "Ballet",
    jourSemaine: 3,
    heureDebut: new Date("1970-01-01T19:00:00Z"),
    capacite: 12,
    session: "HIVER",
    annee: 2027,
    dateDebutSession: new Date("2027-01-12T00:00:00Z"),
    salle: { nom: "Local A2" },
    professeur: { compte: { prenom: "Prof", nom: "Fictif" } },
    inscriptions: [
      { inscriptionId: 10, eleve: { prenom: "Léa", nom: "Test", ...(compte ? { compte } : {}) } },
    ],
  }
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

  // #124, Loi 25 : le professeur ne reçoit jamais le nom du compte parent.
  it("prof : le compte parent n'est pas lu en base ni renvoyé", async () => {
    findMany.mockResolvedValue([coursFictif()])
    const [cours] = await listerCoursGestion(7)
    expect(dernierAppel().select.inscriptions.select.eleve.select.compte).toBe(false)
    expect(cours.eleves).toEqual([{ inscriptionId: 10, enfant: "Léa Test", parent: null }])
  })

  it("admin : le compte parent est lu et renvoyé", async () => {
    findMany.mockResolvedValue([coursFictif({ prenom: "Parent", nom: "Fictif" })])
    const [cours] = await listerCoursGestion()
    expect(dernierAppel().select.inscriptions.select.eleve.select.compte).toEqual({
      select: { prenom: true, nom: true },
    })
    expect(cours.eleves[0].parent).toBe("Parent Fictif")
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
