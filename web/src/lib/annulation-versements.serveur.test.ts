import { beforeEach, describe, expect, it, vi } from "vitest"

// #146 (RM-06) : demande d'annulation des versements, base simulée.
// La commande 3 appartient au compte 7; le verrou et la lecture filtrent par compte.
const base = vi.hoisted(() => ({
  proprietaire: 7,
  commande: null as null | Record<string, unknown>,
  create: vi.fn(),
}))

vi.mock("@/lib/db", () => {
  const tx = {
    $queryRaw: vi.fn(async (_p: TemplateStringsArray, ...valeurs: unknown[]) => {
      // 1er verrou : commande + compte; le 2e (inscriptions) ne retourne rien d'utile.
      if (valeurs.length === 2) return valeurs[1] === base.proprietaire && valeurs[0] === 3 ? [{ commandeId: 3 }] : []
      return []
    }),
    commande: {
      findFirst: vi.fn(async ({ where }: { where: { commandeId: number; compteId: number } }) =>
        where.compteId === base.proprietaire && where.commandeId === 3 ? base.commande : null,
      ),
    },
    demandeRemboursement: { create: base.create },
  }
  return { prisma: { $transaction: vi.fn(async (f: (t: typeof tx) => unknown) => f(tx)) } }
})

import { MESSAGE_DEJA_DEMANDEE } from "./remboursement"
import { MESSAGE_COMMANDE_INTROUVABLE, demanderAnnulationVersements } from "./demande-remboursement.serveur"

const AVANT = new Date("2027-01-01T17:00:00.000Z") // 14 jours avant le début : 100 %
const motif = "Mon enfant déménage."

beforeEach(() => {
  base.commande = {
    commandeId: 3,
    statut: "EN_COURS_VERSEMENTS",
    modePaiement: "VERSEMENTS_MENSUELS",
    totalCents: 11498,
    paiements: [{ montantCents: 3833 }],
    inscriptions: [
      {
        inscriptionId: 10,
        statut: "CONFIRMEE",
        prixInscriptionCents: 10000,
        rabaisCents: 0,
        tpsCents: 500,
        tvqCents: 998,
        cours: { dateDebutSession: new Date("2027-01-15T00:00:00.000Z") },
      },
    ],
    demandesRemboursement: [],
  }
  base.create.mockReset()
  base.create.mockImplementation(async ({ data }: { data: { montantCents: number } }) => ({
    demandeId: 99,
    montantCents: data.montantCents,
  }))
})

describe("demanderAnnulationVersements", () => {
  it("crée une demande DEMANDEE sur la part versée, montant calculé côté serveur", async () => {
    const r = await demanderAnnulationVersements(7, { commandeId: "3", motif }, AVANT)
    expect(r).toEqual({ ok: true, demandeId: 99, montantCents: 3833 })
    expect(base.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { commandeId: 3, inscriptionId: 10, motif, montantCents: 3833, statut: "DEMANDEE" },
      }),
    )
  })

  it("refuse la commande d'un autre compte (IDOR)", async () => {
    const r = await demanderAnnulationVersements(8, { commandeId: 3, motif }, AVANT)
    expect(r).toEqual({ ok: false, message: MESSAGE_COMMANDE_INTROUVABLE })
    expect(base.create).not.toHaveBeenCalled()
  })

  it("refuse un doublon quand une demande est déjà en cours", async () => {
    base.commande!.demandesRemboursement = [{ demandeId: 1, statut: "DEMANDEE" }]
    const r = await demanderAnnulationVersements(7, { commandeId: 3, motif }, AVANT)
    expect(r).toEqual({ ok: false, message: MESSAGE_DEJA_DEMANDEE })
    expect(base.create).not.toHaveBeenCalled()
  })

  it("refuse une commande payée en une fois", async () => {
    base.commande!.modePaiement = "UNIQUE"
    const r = await demanderAnnulationVersements(7, { commandeId: 3, motif }, AVANT)
    expect(r.ok).toBe(false)
    expect(base.create).not.toHaveBeenCalled()
  })

  it("rejette un motif invalide ou un identifiant invalide sans toucher à la base", async () => {
    for (const entree of [
      { commandeId: 3, motif: "" },
      { commandeId: 3, motif: "x".repeat(501) },
      { commandeId: 3, motif: undefined },
      { commandeId: "abc", motif },
      { commandeId: -1, motif },
    ]) {
      const r = await demanderAnnulationVersements(7, entree, AVANT)
      expect(r.ok).toBe(false)
    }
    expect(base.create).not.toHaveBeenCalled()
  })
})
