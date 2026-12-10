import { beforeEach, describe, expect, it, vi } from "vitest"

// #146 : la demande d'annulation exige un rôle client avant tout traitement.
const acces = vi.hoisted(() => ({ client: true }))

vi.mock("@/lib/roles.serveur", () => ({
  exigerClient: vi.fn(async () => {
    if (!acces.client) throw new Error("NEXT_REDIRECT")
    return { compteId: 7 }
  }),
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: vi.fn() }))
vi.mock("@/lib/commande.serveur", () => ({ adresseRecu: vi.fn() }))
vi.mock("@/lib/portail.serveur", () => ({ creerSessionPortail: vi.fn() }))
vi.mock("@/lib/demande-remboursement.serveur", () => ({
  demanderRemboursement: vi.fn(),
  demanderAnnulationVersements: vi.fn(async () => ({ ok: true, demandeId: 1, montantCents: 5000 })),
}))

const { soumettreDemandeAnnulation } = await import("./actions")
const service = await import("@/lib/demande-remboursement.serveur")

function formulaire(champs: Record<string, string>) {
  const f = new FormData()
  for (const [cle, valeur] of Object.entries(champs)) f.set(cle, valeur)
  return f
}

beforeEach(() => {
  vi.clearAllMocks()
  acces.client = true
})

describe("soumettreDemandeAnnulation (#146)", () => {
  it("utilise le compte de la session, jamais un identifiant du formulaire", async () => {
    const r = await soumettreDemandeAnnulation({}, formulaire({ commandeId: "3", motif: "Déménagement", compteId: "99" }))
    expect(r.succes).toBeDefined()
    expect(service.demanderAnnulationVersements).toHaveBeenCalledWith(7, { commandeId: "3", motif: "Déménagement" })
  })

  it("refuse un utilisateur sans rôle client sans rien enregistrer", async () => {
    acces.client = false
    await expect(soumettreDemandeAnnulation({}, formulaire({ commandeId: "3", motif: "x" }))).rejects.toThrow()
    expect(service.demanderAnnulationVersements).not.toHaveBeenCalled()
  })

  it("retourne l'erreur du service sans lever d'exception", async () => {
    vi.mocked(service.demanderAnnulationVersements).mockResolvedValueOnce({ ok: false, message: "Non." })
    expect(await soumettreDemandeAnnulation({}, formulaire({ commandeId: "3", motif: "x" }))).toEqual({ erreur: "Non." })
  })
})
