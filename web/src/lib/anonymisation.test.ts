import { describe, expect, it } from "vitest"
import {
  type CommandeAVerifier,
  schemaConfirmationAnonymisation,
  valeursNeutresCompte,
  verifierAdmissibilite,
} from "./anonymisation"

const maintenant = new Date("2026-12-03T15:00:00Z")
const dansUneHeure = new Date("2026-12-03T16:00:00Z")
const ilYaUneHeure = new Date("2026-12-03T14:00:00Z")

function commande(partiel: Partial<CommandeAVerifier>): CommandeAVerifier {
  return { statut: "PAYEE", expireLe: ilYaUneHeure, inscriptions: [], ...partiel }
}

describe("verifierAdmissibilite", () => {
  it("accepte un parent sans commande", () => {
    expect(verifierAdmissibilite({ roles: ["PARENT"], commandes: [] }, maintenant).ok).toBe(true)
  })

  it("refuse un professeur ou un administrateur (RM-10)", () => {
    expect(verifierAdmissibilite({ roles: ["PARENT", "PROFESSEUR"], commandes: [] }, maintenant).ok).toBe(false)
    expect(verifierAdmissibilite({ roles: ["ADMIN"], commandes: [] }, maintenant).ok).toBe(false)
  })

  it.each(["EN_COURS_VERSEMENTS", "EN_RETARD"] as const)("refuse une commande %s", (statut) => {
    const r = verifierAdmissibilite({ roles: ["PARENT"], commandes: [commande({ statut })] }, maintenant)
    expect(r.ok).toBe(false)
  })

  it("refuse une commande en attente de paiement non expirée", () => {
    const c = commande({ statut: "EN_ATTENTE_PAIEMENT", expireLe: dansUneHeure })
    expect(verifierAdmissibilite({ roles: ["PARENT"], commandes: [c] }, maintenant).ok).toBe(false)
  })

  it("accepte une commande en attente de paiement expirée (RM-02)", () => {
    const c = commande({ statut: "EN_ATTENTE_PAIEMENT", expireLe: ilYaUneHeure })
    expect(verifierAdmissibilite({ roles: ["PARENT"], commandes: [c] }, maintenant).ok).toBe(true)
  })

  it.each(["PANIER", "ANNULEE", "REMBOURSEE"] as const)("accepte une commande %s", (statut) => {
    const r = verifierAdmissibilite({ roles: ["PARENT"], commandes: [commande({ statut })] }, maintenant)
    expect(r.ok).toBe(true)
  })

  it("refuse si un enfant est inscrit à une session commencée il y a moins de 4 mois", () => {
    const c = commande({
      inscriptions: [{ statut: "CONFIRMEE", dateDebutSession: new Date("2026-09-08") }],
    })
    const r = verifierAdmissibilite({ roles: ["PARENT"], commandes: [c] }, maintenant)
    expect(r).toEqual({ ok: false, raison: expect.stringContaining("session en cours") })
  })

  it("refuse si un enfant est inscrit à une session qui n'a pas encore commencé", () => {
    const c = commande({
      inscriptions: [{ statut: "CONFIRMEE", dateDebutSession: new Date("2027-01-11") }],
    })
    expect(verifierAdmissibilite({ roles: ["PARENT"], commandes: [c] }, maintenant).ok).toBe(false)
  })

  it("accepte une inscription à une session terminée ou remboursée", () => {
    const terminee = commande({
      inscriptions: [{ statut: "CONFIRMEE", dateDebutSession: new Date("2026-04-06") }],
    })
    const remboursee = commande({
      inscriptions: [{ statut: "REMBOURSEE", dateDebutSession: new Date("2026-11-30") }],
    })
    const r = verifierAdmissibilite({ roles: ["PARENT"], commandes: [terminee, remboursee] }, maintenant)
    expect(r.ok).toBe(true)
  })
})

describe("schemaConfirmationAnonymisation", () => {
  it("exige le mot SUPPRIMER", () => {
    expect(schemaConfirmationAnonymisation.safeParse({ confirmation: " SUPPRIMER " }).success).toBe(true)
    expect(schemaConfirmationAnonymisation.safeParse({ confirmation: "supprimer" }).success).toBe(false)
    expect(schemaConfirmationAnonymisation.safeParse({ confirmation: "" }).success).toBe(false)
  })
})

describe("valeursNeutresCompte", () => {
  it("donne un courriel et un clerkId uniques, sans téléphone", () => {
    const v = valeursNeutresCompte(42)
    expect(v.email).toBe("anonyme-42@invalid")
    expect(v.clerkId).toBe("anonyme-42")
    expect(v.telephone).toBeNull()
  })

  it("efface le contact en cas d'urgence (#108)", () => {
    const v = valeursNeutresCompte(42)
    expect(v.contactUrgenceNom).toBeNull()
    expect(v.contactUrgenceTelephone).toBeNull()
    expect(v.contactUrgenceLien).toBeNull()
  })
})
