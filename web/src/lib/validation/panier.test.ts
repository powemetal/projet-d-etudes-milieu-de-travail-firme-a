import { describe, expect, it } from "vitest"
import {
  MESSAGE_VERSEMENTS_NON_ADMISSIBLES,
  schemaAjoutPanier,
  schemaCaisse,
  schemaModePaiementPourCommande,
  schemaRetraitPanier,
} from "./panier"

describe("schemaAjoutPanier", () => {
  it("accepte des identifiants entiers positifs (nombres ou chaînes)", () => {
    expect(schemaAjoutPanier.parse({ eleveId: "3", coursId: 7 })).toEqual({
      eleveId: 3,
      coursId: 7,
    })
  })

  it.each([
    { eleveId: 0, coursId: 1 },
    { eleveId: -1, coursId: 1 },
    { eleveId: 1.5, coursId: 1 },
    { eleveId: "abc", coursId: 1 },
    { eleveId: 1 },
  ])("refuse %o", (entree) => {
    expect(schemaAjoutPanier.safeParse(entree).success).toBe(false)
  })
})

describe("schemaRetraitPanier", () => {
  it("refuse un identifiant manquant", () => {
    expect(schemaRetraitPanier.safeParse({}).success).toBe(false)
  })
})

describe("schemaCaisse", () => {
  it("accepte les deux modes et refuse le reste", () => {
    expect(schemaCaisse.parse({ modePaiement: "UNIQUE" })).toEqual({ modePaiement: "UNIQUE" })
    expect(schemaCaisse.safeParse({ modePaiement: "VERSEMENTS_MENSUELS" }).success).toBe(true)
    expect(schemaCaisse.safeParse({ modePaiement: "GRATUIT" }).success).toBe(false)
    expect(schemaCaisse.safeParse({}).success).toBe(false)
  })
})

describe("schemaModePaiementPourCommande (RM-04)", () => {
  it("refuse les versements à 49 999 cents après rabais", () => {
    const r = schemaModePaiementPourCommande(49_999, 0).safeParse("VERSEMENTS_MENSUELS")
    expect(r.success).toBe(false)
    expect(r.error?.issues[0].message).toBe(MESSAGE_VERSEMENTS_NON_ADMISSIBLES)
  })

  it("accepte les versements à 50 000 cents après rabais", () => {
    expect(schemaModePaiementPourCommande(50_000, 0).safeParse("VERSEMENTS_MENSUELS").success).toBe(true)
    expect(schemaModePaiementPourCommande(55_556, 5_556).safeParse("VERSEMENTS_MENSUELS").success).toBe(true)
  })

  it("accepte toujours le paiement unique", () => {
    expect(schemaModePaiementPourCommande(100, 0).safeParse("UNIQUE").success).toBe(true)
  })
})
