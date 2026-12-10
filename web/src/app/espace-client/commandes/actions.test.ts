import { beforeEach, describe, expect, it, vi } from "vitest"

const m = vi.hoisted(() => ({
  adresseRecu: vi.fn(),
  exigerClient: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("next/headers", () => ({ headers: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect: m.redirect }))
vi.mock("@/lib/commande.serveur", () => ({ adresseRecu: m.adresseRecu }))
vi.mock("@/lib/demande-remboursement.serveur", () => ({ demanderRemboursement: vi.fn() }))
vi.mock("@/lib/portail.serveur", () => ({ creerSessionPortail: vi.fn() }))
vi.mock("@/lib/roles.serveur", () => ({ exigerClient: m.exigerClient }))

import { ouvrirRecu } from "./actions"

const INDISPONIBLE = "REDIRECT:/espace-client/commandes?recu=indisponible"

beforeEach(() => {
  vi.clearAllMocks()
  m.exigerClient.mockResolvedValue({ compteId: 7 })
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
