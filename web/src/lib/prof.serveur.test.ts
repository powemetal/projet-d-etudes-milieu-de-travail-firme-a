import { beforeEach, describe, expect, it, vi } from "vitest"

// Base simulée : les fonctions appliquent réellement les filtres `where`
// (professeurId, coursId, statut), ce qui vérifie l'isolation entre professeurs.
type InscriptionFictive = {
  statut: "CONFIRMEE" | "EN_ATTENTE_PAIEMENT" | "ANNULEE" | "REMBOURSEE"
  eleve: { eleveId: number; prenom: string; nom: string; dateNaissance: Date }
}
type CoursFictif = {
  coursId: number
  professeurId: number
  nom: string
  jourSemaine: string
  heureDebut: Date
  salle: { nom: string }
  inscriptions: InscriptionFictive[]
}

const base = vi.hoisted(() => ({
  cours: [] as CoursFictif[],
  professeurs: [] as { professeurId: number; compteId: number }[],
}))

type Where = { coursId?: number; professeurId?: number }
const correspond = (c: CoursFictif, w: Where) =>
  (w.coursId === undefined || c.coursId === w.coursId) &&
  (w.professeurId === undefined || c.professeurId === w.professeurId)
const filtrerInscriptions = (c: CoursFictif, where: { statut?: string } | undefined) =>
  c.inscriptions.filter((i) => !where?.statut || i.statut === where.statut)

vi.mock("@/lib/db", () => ({
  prisma: {
    professeur: {
      findUnique: vi.fn(async ({ where }: { where: { compteId: number } }) =>
        base.professeurs.find((p) => p.compteId === where.compteId) ?? null,
      ),
    },
    cours: {
      findMany: vi.fn(
        async (args: {
          where: Where
          select: { _count: { select: { inscriptions: { where: { statut?: string } } } } }
        }) =>
          base.cours
            .filter((c) => correspond(c, args.where))
            .map((c) => ({
              ...c,
              _count: {
                inscriptions: filtrerInscriptions(c, args.select._count.select.inscriptions.where)
                  .length,
              },
            })),
      ),
      findFirst: vi.fn(
        async (args: { where: Where; select: { inscriptions: { where: { statut?: string } } } }) => {
          const c = base.cours.find((x) => correspond(x, args.where))
          return c
            ? { ...c, inscriptions: filtrerInscriptions(c, args.select.inscriptions.where) }
            : null
        },
      ),
    },
  },
}))
vi.mock("@/lib/roles.serveur", () => ({ exigerRole: vi.fn() }))

import { prisma } from "@/lib/db"
import type { CompteCourant } from "@/lib/compte.serveur"
import { exigerRole } from "@/lib/roles.serveur"
import {
  lireCoursDuProfesseur,
  listerCoursDuProfesseur,
  obtenirProfesseurCourant,
} from "./prof.serveur"

const CARL = 1
const DAPHNEE = 2
const heure = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00Z`)
const eleve = (eleveId: number, prenom: string, naissance: string) => ({
  eleveId,
  prenom,
  nom: "Fictif",
  dateNaissance: new Date(`${naissance}T00:00:00Z`),
})

beforeEach(() => {
  vi.clearAllMocks()
  base.professeurs = [
    { professeurId: CARL, compteId: 30 },
    { professeurId: DAPHNEE, compteId: 40 },
  ]
  base.cours = [
    {
      coursId: 10,
      professeurId: CARL,
      nom: "Hip-Hop débutant",
      jourSemaine: "JEUDI",
      heureDebut: heure("18:30"),
      salle: { nom: "Grande salle" },
      inscriptions: [
        { statut: "CONFIRMEE", eleve: eleve(1, "Billy", "2018-07-12") },
        { statut: "CONFIRMEE", eleve: eleve(2, "Bobby", "2018-07-12") },
        { statut: "EN_ATTENTE_PAIEMENT", eleve: eleve(3, "Delphine", "2019-01-24") },
        { statut: "ANNULEE", eleve: eleve(4, "Annabelle", "2018-06-06") },
      ],
    },
    {
      coursId: 20,
      professeurId: DAPHNEE,
      nom: "Ballet enfant",
      jourSemaine: "MERCREDI",
      heureDebut: heure("19:00"),
      salle: { nom: "Local A2" },
      inscriptions: [{ statut: "CONFIRMEE", eleve: eleve(4, "Annabelle", "2018-06-06") }],
    },
  ]
})

describe("isolation entre professeurs (critère 3 de #53)", () => {
  it("un professeur ne lit pas le cours d'un autre", async () => {
    expect(await lireCoursDuProfesseur(CARL, 20)).toBeNull()
    expect(prisma.cours.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { coursId: 20, professeurId: CARL } }),
    )
  })

  it("un cours inexistant donne le même résultat qu'un cours d'un autre", async () => {
    expect(await lireCoursDuProfesseur(CARL, 999)).toBeNull()
  })

  it("la liste ne contient que les cours du professeur", async () => {
    const cours = await listerCoursDuProfesseur(DAPHNEE)
    expect(cours.map((c) => c.coursId)).toEqual([20])
    expect(prisma.cours.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { professeurId: DAPHNEE } }),
    )
  })
})

describe("élèves confirmés seulement", () => {
  it("compte uniquement les inscriptions CONFIRMEE (critère 1)", async () => {
    const [hipHop] = await listerCoursDuProfesseur(CARL)
    expect(hipHop).toEqual({
      coursId: 10,
      nom: "Hip-Hop débutant",
      jourSemaine: "JEUDI",
      heureDebut: heure("18:30"),
      salle: "Grande salle",
      nbElevesConfirmes: 2,
    })
  })

  it("liste uniquement les élèves confirmés (critère 2)", async () => {
    const detail = await lireCoursDuProfesseur(CARL, 10, new Date("2026-11-27T12:00:00Z"))
    expect(detail?.eleves.map((e) => e.prenom)).toEqual(["Billy", "Bobby"])
  })
})

describe("minimisation des données (Loi 25)", () => {
  it("ne renvoie que le prénom, le nom et l'âge de l'élève", async () => {
    const detail = await lireCoursDuProfesseur(CARL, 10, new Date("2026-11-27T12:00:00Z"))
    expect(detail?.eleves[0]).toEqual({ eleveId: 1, prenom: "Billy", nom: "Fictif", age: 8 })
    expect(detail?.eleves[0]).not.toHaveProperty("dateNaissance")
  })
})

describe("obtenirProfesseurCourant", () => {
  const compte = (compteId: number) =>
    ({ compteId, roles: ["PROFESSEUR"] }) as unknown as CompteCourant

  it("retourne la fiche du professeur connecté", async () => {
    vi.mocked(exigerRole).mockResolvedValue(compte(30))
    expect((await obtenirProfesseurCourant()).professeurId).toBe(CARL)
    expect(exigerRole).toHaveBeenCalledWith("PROFESSEUR")
  })

  it("retourne professeurId null pour un compte sans fiche Professeur", async () => {
    vi.mocked(exigerRole).mockResolvedValue(compte(99))
    expect((await obtenirProfesseurCourant()).professeurId).toBeNull()
  })

  it("laisse exigerRole refuser un compte sans le rôle", async () => {
    vi.mocked(exigerRole).mockRejectedValue(new Error("NEXT_REDIRECT:/acces-refuse"))
    await expect(obtenirProfesseurCourant()).rejects.toThrow("/acces-refuse")
    expect(prisma.professeur.findUnique).not.toHaveBeenCalled()
  })
})
