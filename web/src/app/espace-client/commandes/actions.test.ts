import { beforeEach, describe, expect, it, vi } from "vitest"

const m = vi.hoisted(() => ({
  adresseRecu: vi.fn(),
  exigerClient: vi.fn(),
  demanderAnnulationVersements: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: m.redirect }))
vi.mock("@/lib/commande.serveur", () => ({ adresseRecu: m.adresseRecu }))
vi.mock("@/lib/demande-remboursement.serveur", () => ({
  demanderRemboursement: vi.fn(),
  demanderAnnulationVersements: m.demanderAnnulationVersements,
}))
vi.mock("@/lib/portail.serveur", () => ({ creerSessionPortail: vi.fn() }))
vi.mock("@/lib/roles.serveur", () => ({ exigerClient: m.exigerClient }))

import { ouvrirRecu, soumettreDemandeAnnulation } from "./actions"

const INDISPONIBLE = "REDIRECT:/espace-client/commandes?recu=indisponible"

function formulaire(champs: Record<string, string>) {
  const f = new FormData()
  for (const [cle, valeur] of Object.entries(champs)) f.set(cle, valeur)
  return f
}

beforeEach(() => {
  vi.clearAllMocks()
  m.exigerClient.mockResolvedValue({ compteId: 7 })
  m.demanderAnnulationVersements.mockResolvedValue({ ok: true, demandeId: 1, montantCents: 5000 })
})

describe("ouvrirRecu (US-10)", () => {
  it("redirige vers le reçu Stripe du compte connecté", async () => {
    m.adresseRecu.mockResolvedValue("https://stripe.test/recu")
    await expect(ouvrirRecu(12)).rejects.toThrow("REDIRECT:https://stripe.test/recu")
    expect(m.adresseRecu).toHaveBeenCalledWith(7, 12)
  })

  it("signale un reçu indisponible quand aucun reçu n'est trouvé", async () => {
    m.adresseRecu.mockResolvedValue(null)
    await expect(ouvrirRecu(12)).rejects.toThrow(INDISPONIBLE)
  })

  it("signale un reçu indisponible quand Stripe échoue", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    m.adresseRecu.mockRejectedValue(new Error("stripe"))
    await expect(ouvrirRecu(12)).rejects.toThrow(INDISPONIBLE)
  })

  it("rejette un identifiant invalide sans interroger la base", async () => {
    await expect(ouvrirRecu(-1)).rejects.toThrow(INDISPONIBLE)
    expect(m.adresseRecu).not.toHaveBeenCalled()
  })
})

describe("soumettreDemandeAnnulation (#146)", () => {
  it("utilise le compte de la session, jamais un identifiant du formulaire", async () => {
    const r = await soumettreDemandeAnnulation({}, formulaire({ commandeId: "3", motif: "Déménagement", compteId: "99" }))
    expect(r.succes).toBeDefined()
    expect(m.demanderAnnulationVersements).toHaveBeenCalledWith(7, { commandeId: "3", motif: "Déménagement" })
  })

  it("refuse un utilisateur sans rôle client sans rien enregistrer", async () => {
    m.exigerClient.mockRejectedValue(new Error("NEXT_REDIRECT"))
    await expect(soumettreDemandeAnnulation({}, formulaire({ commandeId: "3", motif: "x" }))).rejects.toThrow()
    expect(m.demanderAnnulationVersements).not.toHaveBeenCalled()
  })

  it("retourne l'erreur du service sans lever d'exception", async () => {
    m.demanderAnnulationVersements.mockResolvedValue({ ok: false, message: "Non." })
    expect(await soumettreDemandeAnnulation({}, formulaire({ commandeId: "3", motif: "x" }))).toEqual({ erreur: "Non." })
  })
})
