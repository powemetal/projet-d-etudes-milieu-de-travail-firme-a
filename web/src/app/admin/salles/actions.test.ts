import { beforeEach, describe, expect, it, vi } from "vitest"

// #147 : toute modification de salle rafraîchit les pages qui affichent les places libres.
const revalidatePath = vi.hoisted(() => vi.fn())

vi.mock("@/lib/acces-admin", () => ({ exigerAdmin: vi.fn(async () => ({ compteId: 1 })) }))
vi.mock("next/cache", () => ({ revalidatePath }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("@/lib/salle.serveur", () => ({
  modifierSalleVerifiee: vi.fn(async () => ({ ok: true, coursAjustes: 0 })),
}))
vi.mock("@/lib/db", () => ({
  prisma: {
    salle: { create: vi.fn(), deleteMany: vi.fn() },
    cours: { count: vi.fn(async () => 0) },
  },
}))

import { creerSalle, modifierSalle, supprimerSalle } from "./actions"

const PAGES = ["/admin/salles", "/cours", "/admin/cours", "/admin"]
const pagesRafraichies = () => revalidatePath.mock.calls.map(([p]) => p)

function formulaire() {
  const f = new FormData()
  f.set("nom", "Studio A")
  f.set("capacite", "10")
  return f
}

beforeEach(() => revalidatePath.mockClear())

describe("rafraîchissement après une salle (#147)", () => {
  it("creerSalle", async () => {
    await creerSalle({}, formulaire())
    expect(pagesRafraichies()).toEqual(expect.arrayContaining(PAGES))
  })
  it("modifierSalle", async () => {
    await modifierSalle(3, {}, formulaire())
    expect(pagesRafraichies()).toEqual(expect.arrayContaining(PAGES))
  })
  it("supprimerSalle", async () => {
    await supprimerSalle(3)
    expect(pagesRafraichies()).toEqual(expect.arrayContaining(PAGES))
  })
})
