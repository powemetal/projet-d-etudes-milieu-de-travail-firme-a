import { beforeEach, describe, expect, it, vi } from "vitest"

// US-16 (revue de #32) : un compte anonymisé dont l'utilisateur Clerk existe
// encore ne doit jamais être recréé avec les vraies données tirées de Clerk.
const etat = vi.hoisted(() => ({
  existant: null as Record<string, unknown> | null,
  create: vi.fn(),
}))

vi.mock("@clerk/nextjs/server", () => ({
  auth: vi.fn(async () => ({ userId: "user_abc" })),
  currentUser: vi.fn(async () => ({
    firstName: "Parent",
    lastName: "Fictif",
    primaryEmailAddress: { emailAddress: "parent.fictif@example.com" },
  })),
}))

vi.mock("@/lib/db", () => ({
  prisma: {
    compteUtilisateur: {
      findUnique: vi.fn(async () => etat.existant),
      create: etat.create,
    },
    role: { upsert: vi.fn(async () => ({ roleId: 1, nom: "PARENT" })) },
  },
}))

import { obtenirCompteCourant } from "./compte.serveur"

function compte(anonymiseLe: Date | null) {
  return {
    compteId: 7,
    clerkId: "user_abc",
    prenom: anonymiseLe ? "Anonyme" : "Parent",
    nom: anonymiseLe ? "Anonyme" : "Fictif",
    email: anonymiseLe ? "anonyme-7@invalid" : "parent.fictif@example.com",
    telephone: null,
    anonymiseLe,
    roles: [{ role: { nom: "PARENT" } }],
  }
}

beforeEach(() => {
  etat.existant = null
  etat.create.mockReset()
})

describe("obtenirCompteCourant", () => {
  it("retourne le compte existant", async () => {
    etat.existant = compte(null)
    expect(await obtenirCompteCourant()).toMatchObject({ compteId: 7, roles: ["PARENT"] })
    expect(etat.create).not.toHaveBeenCalled()
  })

  it("traite un compte anonymisé comme non connecté et ne le recrée pas", async () => {
    etat.existant = compte(new Date())
    expect(await obtenirCompteCourant()).toBeNull()
    expect(etat.create).not.toHaveBeenCalled()
  })
})
