import { beforeEach, describe, expect, it, vi } from "vitest"

// Base de données simulée : les fonctions appliquent réellement le filtre `where`,
// ce qui permet de vérifier que les actions isolent les élèves par compte.
type EleveFictif = { eleveId: number; compteId: number; prenom: string; nbInscriptions: number }

const base = vi.hoisted(() => ({ eleves: [] as EleveFictif[] }))

type Filtre = { eleveId?: number; compteId?: number; inscriptions?: { none: object } }
const correspond = (e: EleveFictif, w: Filtre) =>
  (w.eleveId === undefined || e.eleveId === w.eleveId) &&
  (w.compteId === undefined || e.compteId === w.compteId) &&
  (w.inscriptions === undefined || e.nbInscriptions === 0)

vi.mock("@/lib/db", () => ({
  prisma: {
    eleve: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
      updateMany: vi.fn(async ({ where, data }: { where: Filtre; data: Partial<EleveFictif> }) => {
        const cibles = base.eleves.filter((e) => correspond(e, where))
        cibles.forEach((e) => Object.assign(e, data))
        return { count: cibles.length }
      }),
      findFirst: vi.fn(async ({ where }: { where: Filtre }) => {
        const e = base.eleves.find((x) => correspond(x, where))
        return e ? { _count: { inscriptions: e.nbInscriptions } } : null
      }),
      deleteMany: vi.fn(async ({ where }: { where: Filtre }) => {
        const avant = base.eleves.length
        base.eleves = base.eleves.filter((e) => !correspond(e, where))
        return { count: avant - base.eleves.length }
      }),
    },
  },
}))
vi.mock("@/lib/compte.serveur", () => ({ obtenirCompteCourant: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

import { revalidatePath } from "next/cache"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import type { CompteCourant } from "@/lib/compte.serveur"
import { prisma } from "@/lib/db"
import { ajouterEleve, modifierEleve, supprimerEleve } from "./actions"

const PARENT_A = 10
const PARENT_B = 20

function connecter(compteId: number | null) {
  vi.mocked(obtenirCompteCourant).mockResolvedValue(
    compteId === null
      ? null
      : ({ compteId, roles: ["PARENT"] } as unknown as CompteCourant),
  )
}

function formulaire(champs: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(champs)) fd.append(k, v)
  return fd
}

const champsValides = { prenom: "Zoé", nom: "Tremblay", dateNaissance: "2018-06-06" }

beforeEach(() => {
  vi.clearAllMocks()
  base.eleves = [
    { eleveId: 1, compteId: PARENT_A, prenom: "Annabelle", nbInscriptions: 0 },
    { eleveId: 2, compteId: PARENT_B, prenom: "Billy", nbInscriptions: 0 },
    { eleveId: 3, compteId: PARENT_A, prenom: "Delphine", nbInscriptions: 2 },
  ]
  connecter(PARENT_A)
})

describe("isolation entre parents", () => {
  it("le parent A ne peut pas modifier l'élève du parent B", async () => {
    const r = await modifierEleve(2, {}, formulaire(champsValides))

    expect(r).toEqual({ message: "Élève introuvable." })
    expect(prisma.eleve.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { eleveId: 2, compteId: PARENT_A } }),
    )
    expect(prisma.eleve.updateMany).not.toHaveBeenCalled()
    expect(base.eleves.find((e) => e.eleveId === 2)?.prenom).toBe("Billy")
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("le parent A ne peut pas supprimer l'élève du parent B", async () => {
    const r = await supprimerEleve(2)

    expect(r).toEqual({ message: "Élève introuvable." })
    expect(prisma.eleve.deleteMany).not.toHaveBeenCalled()
    expect(base.eleves.some((e) => e.eleveId === 2)).toBe(true)
  })

  it("le parent A peut modifier et supprimer son propre élève", async () => {
    expect(await modifierEleve(1, {}, formulaire(champsValides))).toEqual({})
    expect(base.eleves.find((e) => e.eleveId === 1)?.prenom).toBe("Zoé")

    expect(await supprimerEleve(1)).toEqual({})
    expect(base.eleves.some((e) => e.eleveId === 1)).toBe(false)
    expect(revalidatePath).toHaveBeenCalledWith("/espace-client")
  })
})

describe("compteId glissé dans le formulaire", () => {
  it("est ignoré à la création", async () => {
    const r = await ajouterEleve(
      {},
      formulaire({ ...champsValides, consentement: "on", compteId: String(PARENT_B) }),
    )

    expect(r).toEqual({})
    const { data } = vi.mocked(prisma.eleve.create).mock.calls[0][0]
    expect(data).toEqual({
      compteId: PARENT_A,
      prenom: "Zoé",
      nom: "Tremblay",
      dateNaissance: new Date("2018-06-06"),
      consentementLe: expect.any(Date),
    })
  })

  it("est ignoré à la modification (ni filtre ni donnée)", async () => {
    await modifierEleve(1, {}, formulaire({ ...champsValides, compteId: String(PARENT_B) }))

    const appel = vi.mocked(prisma.eleve.updateMany).mock.calls[0][0]
    expect(appel.where).toEqual({ eleveId: 1, compteId: PARENT_A })
    expect(appel.data).not.toHaveProperty("compteId")
    expect(base.eleves.find((e) => e.eleveId === 1)?.compteId).toBe(PARENT_A)
  })
})

describe("non connecté", () => {
  beforeEach(() => connecter(null))

  it.each([
    ["ajouterEleve", () => ajouterEleve({}, formulaire({ ...champsValides, consentement: "on" }))],
    ["modifierEleve", () => modifierEleve(1, {}, formulaire(champsValides))],
    ["supprimerEleve", () => supprimerEleve(1)],
  ])("%s redirige vers /connexion sans toucher la base", async (_nom, action) => {
    await expect(action()).rejects.toThrow("NEXT_REDIRECT:/connexion")
    expect(prisma.eleve.create).not.toHaveBeenCalled()
    expect(prisma.eleve.updateMany).not.toHaveBeenCalled()
    expect(prisma.eleve.deleteMany).not.toHaveBeenCalled()
  })
})

describe("suppression", () => {
  it("est refusée si l'élève a des inscriptions", async () => {
    const r = await supprimerEleve(3)

    expect(r.message).toMatch(/Suppression refusée/)
    expect(prisma.eleve.deleteMany).not.toHaveBeenCalled()
    expect(base.eleves.some((e) => e.eleveId === 3)).toBe(true)
  })

  it("est refusée si une inscription apparaît entre la vérification et la suppression", async () => {
    vi.mocked(prisma.eleve.findFirst).mockResolvedValueOnce({
      _count: { inscriptions: 0 },
    } as never)

    const r = await supprimerEleve(3)

    expect(r.message).toMatch(/Suppression refusée/)
    expect(base.eleves.some((e) => e.eleveId === 3)).toBe(true)
  })
})

describe("validation", () => {
  it("refuse la création sans consentement", async () => {
    const r = await ajouterEleve({}, formulaire(champsValides))

    expect(r.erreurs?.consentement).toEqual([
      "Vous devez consentir à la collecte de ces renseignements.",
    ])
    expect(prisma.eleve.create).not.toHaveBeenCalled()
  })

  it("refuse un identifiant d'élève invalide", async () => {
    expect(await supprimerEleve(Number.NaN)).toEqual({ message: "Élève introuvable." })
    expect(await modifierEleve(-1, {}, formulaire(champsValides))).toEqual({
      message: "Élève introuvable.",
    })
    expect(prisma.eleve.findFirst).not.toHaveBeenCalled()
    expect(prisma.eleve.updateMany).not.toHaveBeenCalled()
  })
})
