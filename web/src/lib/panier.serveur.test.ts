import { beforeEach, describe, expect, it, vi } from "vitest"

// US-17 (#120) : le profil titulaire d'un compte ne peut pas être ajouté au
// panier d'un autre compte. Base simulée qui applique le filtre `where` sur les élèves.
type EleveFictif = { eleveId: number; compteId: number; estTitulaire: boolean }

const base = vi.hoisted(() => ({ eleves: [] as EleveFictif[] }))

vi.mock("@/lib/places.serveur", () => ({
  placesRestantes: vi.fn(async () => 10),
  placesRestantesPourCours: vi.fn(async () => new Map()),
}))
vi.mock("@/lib/db", () => {
  const tx = {
    $queryRaw: vi.fn(async () => []),
    eleve: {
      findFirst: vi.fn(async ({ where }: { where: { eleveId: number; compteId: number } }) =>
        base.eleves.find((e) => e.eleveId === where.eleveId && e.compteId === where.compteId) ?? null,
      ),
    },
    cours: { findUnique: vi.fn(async () => ({ nom: "Hip-Hop débutant", prixSessionCents: 22000 })) },
    commande: {
      findFirst: vi.fn(async () => ({ commandeId: 1 })),
      create: vi.fn(),
      update: vi.fn(),
    },
    inscriptionEleve: {
      findUnique: vi.fn(async () => null),
      findFirst: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      create: vi.fn(async () => ({})),
    },
  }
  return {
    prisma: {
      ...tx,
      inscriptionEleve: { ...tx.inscriptionEleve, updateMany: vi.fn() },
      commande: { ...tx.commande, updateMany: vi.fn() },
      $transaction: vi.fn(async (arg: unknown) =>
        typeof arg === "function" ? arg(tx) : Promise.all(arg as Promise<unknown>[]),
      ),
    },
    __tx: tx,
  }
})

import * as db from "@/lib/db"
import { ajouterInscriptionAuPanier, ErreurPanier, MESSAGE_ELEVE_INTROUVABLE } from "./panier.serveur"

const tx = (db as unknown as { __tx: { inscriptionEleve: { create: ReturnType<typeof vi.fn> } } }).__tx

const PARENT_A = 10
const PARENT_B = 20

beforeEach(() => {
  vi.clearAllMocks()
  base.eleves = [
    { eleveId: 1, compteId: PARENT_A, estTitulaire: true },
    { eleveId: 2, compteId: PARENT_B, estTitulaire: true },
  ]
})

describe("ajouterInscriptionAuPanier et profil titulaire (US-17)", () => {
  it("accepte le profil titulaire du compte connecté", async () => {
    await ajouterInscriptionAuPanier(PARENT_A, 1, 5)
    expect(tx.inscriptionEleve.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ eleveId: 1, coursId: 5 }) }),
    )
  })

  it("refuse le profil titulaire d'un autre compte", async () => {
    const essai = ajouterInscriptionAuPanier(PARENT_A, 2, 5)
    await expect(essai).rejects.toBeInstanceOf(ErreurPanier)
    await expect(essai).rejects.toThrow(MESSAGE_ELEVE_INTROUVABLE)
    expect(tx.inscriptionEleve.create).not.toHaveBeenCalled()
  })
})
