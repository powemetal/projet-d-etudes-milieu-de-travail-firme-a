import { beforeEach, describe, expect, it, vi } from "vitest"

// #141 : identifiant validé par Zod, puis vérification et suppression dans une
// seule transaction avec verrou sur le professeur.
const base = vi.hoisted(() => ({
  journal: [] as string[],
  // Professeur tel que findUnique le renverrait, ou null s'il n'existe plus.
  prof: null as null | { compteId: number; _count: { cours: number } },
  // Compte trouvé par courriel pour nommerProfesseur, ou null.
  compte: null as null | { compteId: number; prenom: string; nom: string; professeur: unknown },
}))

vi.mock("@/lib/acces-admin", () => ({ exigerAdmin: vi.fn(async () => ({ compteId: 1 })) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db", () => {
  const client = {
    $queryRaw: vi.fn(async (sql: TemplateStringsArray) => {
      base.journal.push(sql.join("?"))
      return []
    }),
    professeur: {
      findUnique: vi.fn(async () => {
        base.journal.push("professeur.findUnique")
        return base.prof
      }),
      delete: vi.fn(async () => {
        base.journal.push("professeur.delete")
        return {}
      }),
    },
    compteUtilisateur: {
      findFirst: vi.fn(async () => base.compte),
    },
    compteUtilisateurRole: {
      deleteMany: vi.fn(async () => {
        base.journal.push("role.deleteMany")
        return { count: 1 }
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

import { nommerProfesseur, retirerProfesseur } from "./actions"
import { MESSAGE_COMPTE_INTROUVABLE } from "./messages"

beforeEach(() => {
  base.journal = []
  base.prof = { compteId: 9, _count: { cours: 0 } }
  base.compte = null
})

describe("retirerProfesseur (#141)", () => {
  it.each([0, -1, 2.5, "abc", Number.NaN])(
    "refuse l'identifiant forgé %j sans toucher à la base",
    async (id) => {
      expect(await retirerProfesseur(id as number)).toEqual({ message: "Identifiant invalide." })
      expect(base.journal).toEqual([])
    },
  )

  it("verrouille, compte et supprime dans la même transaction", async () => {
    expect(await retirerProfesseur(4)).toEqual({})
    expect(base.journal.map((l) => (l.includes("FOR UPDATE") ? "verrou professeur" : l))).toEqual([
      "transaction.debut",
      "verrou professeur",
      "professeur.findUnique",
      "professeur.delete",
      "role.deleteMany",
      "transaction.fin",
    ])
    expect(base.journal[1]).toMatch(/FROM "Professeur" WHERE "professeurId" = \? FOR UPDATE/)
  })

  it("refuse si un cours est assigné (compté après le verrou) et ne supprime rien", async () => {
    base.prof = { compteId: 9, _count: { cours: 1 } }
    expect(await retirerProfesseur(4)).toEqual({
      message: "Retrait refusé : 1 cours sont assignés à ce professeur.",
    })
    expect(base.journal).not.toContain("professeur.delete")
    expect(base.journal).not.toContain("role.deleteMany")
  })

  it("professeur déjà retiré : message, rien n'est supprimé", async () => {
    base.prof = null
    expect(await retirerProfesseur(4)).toEqual({ message: "Ce professeur n'existe plus." })
    expect(base.journal).not.toContain("professeur.delete")
  })
})

// #145 : le refus rappelle qu'il faut d'abord un compte créé sur le site.
describe("nommerProfesseur (#145)", () => {
  const formulaire = (courriel: string) => {
    const f = new FormData()
    f.set("courriel", courriel)
    return f
  }

  it("courriel sans compte : message avec la consigne, rien n'est créé", async () => {
    expect(await nommerProfesseur({}, formulaire("inconnu@exemple.com"))).toEqual({
      message: MESSAGE_COMPTE_INTROUVABLE,
    })
    expect(MESSAGE_COMPTE_INTROUVABLE).toMatch(/^Aucun compte ne correspond à ce courriel\./)
    expect(MESSAGE_COMPTE_INTROUVABLE).toMatch(/d'abord créer son compte .*bouton Connexion/)
    // Revue de la PR #51 : connexion par Google, l'adresse peut différer.
    expect(MESSAGE_COMPTE_INTROUVABLE).toMatch(/Google ou un autre service, utilisez l'adresse de ce service/)
    expect(base.journal).toEqual([])
  })

  it("compte déjà professeur : refusé", async () => {
    base.compte = { compteId: 9, prenom: "Carl", nom: "Test", professeur: { professeurId: 4 } }
    expect(await nommerProfesseur({}, formulaire("carl@exemple.com"))).toEqual({
      message: "Ce compte est déjà professeur.",
    })
    expect(base.journal).toEqual([])
  })
})
