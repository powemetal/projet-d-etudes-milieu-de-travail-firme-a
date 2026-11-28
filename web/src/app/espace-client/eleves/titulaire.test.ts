import { beforeEach, describe, expect, it, vi } from "vitest"

// US-17 : profil élève du titulaire du compte. Base simulée qui applique les
// filtres `where`, pour vérifier l'unicité, l'isolation et la synchronisation du nom.
type EleveFictif = {
  eleveId: number
  compteId: number
  prenom: string
  nom: string
  dateNaissance: Date
  estTitulaire: boolean
}
type CompteFictif = { compteId: number; prenom: string; nom: string; telephone: string | null }

const base = vi.hoisted(() => ({
  eleves: [] as EleveFictif[],
  comptes: [] as CompteFictif[],
  journal: [] as string[],
}))

type Filtre = { eleveId?: number; compteId?: number; estTitulaire?: boolean }
const correspond = (e: EleveFictif, w: Filtre) =>
  (w.eleveId === undefined || e.eleveId === w.eleveId) &&
  (w.compteId === undefined || e.compteId === w.compteId) &&
  (w.estTitulaire === undefined || e.estTitulaire === w.estTitulaire)

vi.mock("@/lib/db", () => {
  const client = {
    $queryRaw: vi.fn(async (sql: TemplateStringsArray) => {
      base.journal.push(sql.join("?"))
      return []
    }),
    eleve: {
      findFirst: vi.fn(async ({ where }: { where: Filtre }) => {
        base.journal.push("eleve.findFirst")
        return base.eleves.find((e) => correspond(e, where)) ?? null
      }),
      create: vi.fn(async ({ data }: { data: Omit<EleveFictif, "eleveId"> }) => {
        const e = { ...data, eleveId: base.eleves.length + 100 }
        base.eleves.push(e)
        return e
      }),
      updateMany: vi.fn(async ({ where, data }: { where: Filtre; data: Partial<EleveFictif> }) => {
        const cibles = base.eleves.filter((e) => correspond(e, where))
        cibles.forEach((e) => Object.assign(e, data))
        return { count: cibles.length }
      }),
    },
    compteUtilisateur: {
      findUniqueOrThrow: vi.fn(async ({ where }: { where: { compteId: number } }) => {
        const c = base.comptes.find((x) => x.compteId === where.compteId)
        if (!c) throw new Error("introuvable")
        return c
      }),
      update: vi.fn(async ({ where, data }: { where: { compteId: number }; data: Partial<CompteFictif> }) => {
        const c = base.comptes.find((x) => x.compteId === where.compteId)!
        Object.assign(c, data)
        return c
      }),
    },
    // Forme interactive (callback) et forme tableau (opérations déjà lancées).
    $transaction: vi.fn(async (arg: unknown) =>
      typeof arg === "function" ? arg(client) : Promise.all(arg as Promise<unknown>[]),
    ),
  }
  return { prisma: client }
})
vi.mock("@/lib/compte.serveur", () => ({ obtenirCompteCourant: vi.fn() }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

import { revalidatePath } from "next/cache"
import { obtenirCompteCourant, type CompteCourant } from "@/lib/compte.serveur"
import { prisma } from "@/lib/db"
import { enregistrerProfil } from "../coordonnees/actions"
import { ajouterTitulaire, modifierEleve } from "./actions"

const PARENT_A = 10
const PARENT_B = 20

function connecter(compteId: number) {
  vi.mocked(obtenirCompteCourant).mockResolvedValue({
    compteId,
    roles: ["PARENT"],
  } as unknown as CompteCourant)
}

function formulaire(champs: Record<string, string>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(champs)) fd.append(k, v)
  return fd
}

const titulaires = (compteId: number) =>
  base.eleves.filter((e) => e.compteId === compteId && e.estTitulaire)

beforeEach(() => {
  vi.clearAllMocks()
  base.journal = []
  base.comptes = [
    { compteId: PARENT_A, prenom: "Alice", nom: "Aubé", telephone: "514-555-0101" },
    { compteId: PARENT_B, prenom: "Bruno", nom: "Bélanger", telephone: "514-555-0202" },
  ]
  base.eleves = [
    { eleveId: 1, compteId: PARENT_A, prenom: "Annabelle", nom: "Aubé", dateNaissance: new Date("2018-06-06"), estTitulaire: false },
    { eleveId: 2, compteId: PARENT_B, prenom: "Bruno", nom: "Bélanger", dateNaissance: new Date("1980-01-01"), estTitulaire: true },
  ]
  connecter(PARENT_A)
})

describe("ajouterTitulaire", () => {
  it("crée le profil avec le prénom et le nom du compte, jamais ceux du formulaire", async () => {
    const r = await ajouterTitulaire(
      {},
      formulaire({
        dateNaissance: "1985-03-14",
        consentement: "on",
        prenom: "Pirate",
        nom: "Forgé",
        compteId: String(PARENT_B),
      }),
    )

    expect(r).toEqual({})
    expect(titulaires(PARENT_A)).toEqual([
      expect.objectContaining({
        compteId: PARENT_A,
        prenom: "Alice",
        nom: "Aubé",
        dateNaissance: new Date("1985-03-14"),
        estTitulaire: true,
      }),
    ])
    expect(titulaires(PARENT_B)).toHaveLength(1)
    expect(revalidatePath).toHaveBeenCalledWith("/espace-client")
  })

  it("verrouille le compte avant de chercher un titulaire existant", async () => {
    await ajouterTitulaire({}, formulaire({ dateNaissance: "1985-03-14", consentement: "on" }))

    expect(base.journal[0]).toMatch(/FOR UPDATE/)
    expect(base.journal[1]).toBe("eleve.findFirst")
    expect(prisma.eleve.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { compteId: PARENT_A, estTitulaire: true } }),
    )
  })

  it("refuse un second profil titulaire pour le même compte", async () => {
    const fd = () => formulaire({ dateNaissance: "1985-03-14", consentement: "on" })
    expect(await ajouterTitulaire({}, fd())).toEqual({})
    expect(await ajouterTitulaire({}, fd())).toEqual({ message: "Votre profil d'élève existe déjà." })
    expect(titulaires(PARENT_A)).toHaveLength(1)
  })

  it("le titulaire d'un autre compte n'empêche pas de créer le sien", async () => {
    // PARENT_B a déjà un titulaire : PARENT_A n'est pas bloqué.
    expect(await ajouterTitulaire({}, formulaire({ dateNaissance: "1985-03-14", consentement: "on" }))).toEqual({})
  })

  it("exige le consentement, sans rien écrire", async () => {
    const r = await ajouterTitulaire({}, formulaire({ dateNaissance: "1985-03-14" }))
    expect(r.erreurs?.consentement).toBeDefined()
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})

describe("modifierEleve sur le titulaire", () => {
  beforeEach(() => {
    base.eleves.push({
      eleveId: 3,
      compteId: PARENT_A,
      prenom: "Alice",
      nom: "Aubé",
      dateNaissance: new Date("1985-03-14"),
      estTitulaire: true,
    })
  })

  it("ne change que la date de naissance", async () => {
    const r = await modifierEleve(
      3,
      {},
      formulaire({ prenom: "Autre", nom: "Nom", dateNaissance: "1986-04-15" }),
    )

    expect(r).toEqual({})
    expect(base.eleves.find((e) => e.eleveId === 3)).toEqual(
      expect.objectContaining({ prenom: "Alice", nom: "Aubé", dateNaissance: new Date("1986-04-15") }),
    )
  })

  it("accepte le formulaire sans prénom ni nom", async () => {
    expect(await modifierEleve(3, {}, formulaire({ dateNaissance: "1986-04-15" }))).toEqual({})
  })

  it("un enfant reste modifiable en entier", async () => {
    await modifierEleve(1, {}, formulaire({ prenom: "Zoé", nom: "Tremblay", dateNaissance: "2018-06-06" }))
    expect(base.eleves.find((e) => e.eleveId === 1)).toEqual(
      expect.objectContaining({ prenom: "Zoé", nom: "Tremblay" }),
    )
  })

  it("le titulaire d'un autre compte reste introuvable", async () => {
    const r = await modifierEleve(2, {}, formulaire({ dateNaissance: "1990-01-01" }))
    expect(r).toEqual({ message: "Élève introuvable." })
    expect(base.eleves.find((e) => e.eleveId === 2)?.dateNaissance).toEqual(new Date("1980-01-01"))
  })
})

describe("enregistrerProfil synchronise le titulaire", () => {
  const profil = () => formulaire({ prenom: "Alicia", nom: "Aubé-Roy", telephone: "514-555-0199" })

  it("renomme le compte et son profil titulaire dans une même transaction", async () => {
    base.eleves.push({
      eleveId: 3,
      compteId: PARENT_A,
      prenom: "Alice",
      nom: "Aubé",
      dateNaissance: new Date("1985-03-14"),
      estTitulaire: true,
    })

    await expect(enregistrerProfil({}, profil())).rejects.toThrow("NEXT_REDIRECT:/espace-client")

    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(base.comptes.find((c) => c.compteId === PARENT_A)).toEqual(
      expect.objectContaining({ prenom: "Alicia", nom: "Aubé-Roy" }),
    )
    expect(base.eleves.find((e) => e.eleveId === 3)).toEqual(
      expect.objectContaining({ prenom: "Alicia", nom: "Aubé-Roy" }),
    )
  })

  it("ne renomme ni les enfants ni le titulaire d'un autre compte", async () => {
    await expect(enregistrerProfil({}, profil())).rejects.toThrow("NEXT_REDIRECT")

    expect(base.eleves.find((e) => e.eleveId === 1)?.prenom).toBe("Annabelle")
    expect(base.eleves.find((e) => e.eleveId === 2)?.prenom).toBe("Bruno")
  })
})
