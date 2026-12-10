import { beforeEach, describe, expect, it, vi } from "vitest"

// #148 : les actions de remboursement manuel vérifient le rôle ADMIN avant tout.
const acces = vi.hoisted(() => ({ admin: true }))

vi.mock("@/lib/acces-admin", () => ({
  exigerAdmin: vi.fn(async () => {
    if (!acces.admin) throw new Error("NEXT_REDIRECT")
    return { compteId: 1 }
  }),
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/remboursement-admin.serveur", () => ({
  approuverDemande: vi.fn(),
  refuserDemande: vi.fn(),
  enregistrerRemboursementManuel: vi.fn(async () => ({ ok: true, message: "ok" })),
  marquerDemandeRembourseeManuellement: vi.fn(async () => ({ ok: true, message: "ok" })),
}))

const { enregistrerManuel, marquerRemboursee } = await import("./actions")
const service = await import("@/lib/remboursement-admin.serveur")

function formulaire(champs: Record<string, string>) {
  const f = new FormData()
  for (const [cle, valeur] of Object.entries(champs)) f.set(cle, valeur)
  return f
}

beforeEach(() => {
  vi.clearAllMocks()
  acces.admin = true
})

describe("actions de remboursement manuel (#148)", () => {
  it("transmet les champs du formulaire au service", async () => {
    await enregistrerManuel(
      null,
      formulaire({ inscriptionId: "11", montant: "10", motif: "Déménagement", referenceStripe: "re_1" }),
    )
    expect(service.enregistrerRemboursementManuel).toHaveBeenCalledWith({
      inscriptionId: "11",
      montant: "10",
      motif: "Déménagement",
      referenceStripe: "re_1",
    })
  })

  it("refuse un non-administrateur sans rien modifier", async () => {
    acces.admin = false
    await expect(enregistrerManuel(null, formulaire({ inscriptionId: "11" }))).rejects.toThrow()
    await expect(marquerRemboursee(1, null, formulaire({}))).rejects.toThrow()
    expect(service.enregistrerRemboursementManuel).not.toHaveBeenCalled()
    expect(service.marquerDemandeRembourseeManuellement).not.toHaveBeenCalled()
  })

  it("rejette un identifiant de demande invalide", async () => {
    const r = await marquerRemboursee(-1, null, formulaire({}))
    expect(r.ok).toBe(false)
    expect(service.marquerDemandeRembourseeManuellement).not.toHaveBeenCalled()
  })
})
