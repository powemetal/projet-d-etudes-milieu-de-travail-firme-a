import { describe, expect, it, vi } from "vitest"

// #144 (revue de la PR #50) : la confirmation porte succes: true, les refus
// non, pour que le formulaire les affiche différemment.
const base = vi.hoisted(() => ({
  compte: null as null | { compteId: number; prenom: string; nom: string; professeur: unknown; roles: unknown[] },
}))

vi.mock("@/lib/acces-admin", () => ({ exigerAdmin: vi.fn(async () => ({ compteId: 1 })) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db", () => {
  const client = {
    compteUtilisateur: { findFirst: vi.fn(async () => base.compte) },
    role: { upsert: vi.fn(async () => ({ roleId: 2 })) },
    compteUtilisateurRole: { upsert: vi.fn(async () => ({})) },
    professeur: { upsert: vi.fn(async () => ({})) },
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(client)),
  }
  return { prisma: client }
})

import { prisma } from "@/lib/db"
import { nommerProfesseur } from "./actions"

const formulaire = (courriel: string) => {
  const f = new FormData()
  f.set("courriel", courriel)
  return f
}

describe("nommerProfesseur : réussite et refus distincts (#144)", () => {
  it("réussite : succes et message de confirmation", async () => {
    base.compte = { compteId: 9, prenom: "Marie", nom: "Tremblay", professeur: null, roles: [] }
    expect(await nommerProfesseur({}, formulaire("marie@exemple.com"))).toEqual({
      succes: true,
      message: "Marie Tremblay est maintenant professeur.",
    })
  })

  it("refus (compte introuvable ou déjà professeur) : pas de succes", async () => {
    base.compte = null
    expect((await nommerProfesseur({}, formulaire("inconnu@exemple.com"))).succes).toBeUndefined()
    base.compte = {
      compteId: 9,
      prenom: "Carl",
      nom: "Test",
      professeur: { professeurId: 4 },
      roles: [{ roleId: 2 }],
    }
    expect((await nommerProfesseur({}, formulaire("carl@exemple.com"))).succes).toBeUndefined()
  })

  // #149 : un professeur retiré garde sa ligne Professeur; renommé, il retrouve
  // le rôle sans doublon.
  it("professeur retiré (ligne conservée, sans rôle) : renommé via upsert, sans doublon", async () => {
    base.compte = {
      compteId: 9,
      prenom: "Carl",
      nom: "Test",
      professeur: { professeurId: 4 },
      roles: [],
    }
    const r = await nommerProfesseur({}, formulaire("carl@exemple.com"))
    expect(r.succes).toBe(true)
    expect(prisma.compteUtilisateurRole.upsert).toHaveBeenCalled()
    expect(prisma.professeur.upsert).toHaveBeenCalledWith({
      where: { compteId: 9 },
      update: {},
      create: { compteId: 9 },
    })
  })
})
