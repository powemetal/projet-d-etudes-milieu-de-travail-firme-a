import { beforeEach, describe, expect, it, vi } from "vitest"

// #141 : les actions admin qui reçoivent un identifiant en argument le
// valident avant toute requête. Un identifiant forgé donne un message, pas une
// erreur Prisma (500), et la base n'est jamais appelée.
const appelsBase = vi.hoisted(() => ({ n: 0 }))

vi.mock("@/lib/acces-admin", () => ({ exigerAdmin: vi.fn(async () => ({ compteId: 1 })) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("@/lib/salle.serveur", () => ({
  // Même forme que le vrai résultat depuis la PR #48 : modification acceptée.
  modifierSalleVerifiee: vi.fn(async () => {
    appelsBase.n++
    return { ok: true, coursAjustes: 0 }
  }),
}))
// Toute méthode Prisma appelée est comptée.
vi.mock("@/lib/db", () => {
  const modele = new Proxy(
    {},
    {
      get: () =>
        vi.fn(async () => {
          appelsBase.n++
          return null
        }),
    },
  )
  return { prisma: new Proxy({}, { get: () => modele }) }
})

import { modifierCours, supprimerCours } from "./cours/actions"
import { modifierSalle, supprimerSalle } from "./salles/actions"

const formulaireSalle = () => {
  const f = new FormData()
  f.set("nom", "Studio A")
  f.set("capacite", "10")
  return f
}

const ACTIONS: [string, (id: number) => Promise<unknown>][] = [
  ["modifierCours", (id) => modifierCours(id, {}, new FormData())],
  ["supprimerCours", (id) => supprimerCours(id)],
  ["modifierSalle", (id) => modifierSalle(id, {}, formulaireSalle())],
  ["supprimerSalle", (id) => supprimerSalle(id)],
]
const FORGES = [0, -1, 2.5, "abc", Number.NaN, 2_147_483_648]

beforeEach(() => {
  appelsBase.n = 0
})

describe.each(ACTIONS)("%s (#141)", (_nom, action) => {
  it.each(FORGES)("refuse l'identifiant forgé %j sans appeler la base", async (id) => {
    expect(await action(id as number)).toEqual({ message: "Identifiant invalide." })
    expect(appelsBase.n).toBe(0)
  })

  it("un identifiant valide passe la validation (la base est appelée)", async () => {
    await action(3)
    expect(appelsBase.n).toBeGreaterThan(0)
  })
})
