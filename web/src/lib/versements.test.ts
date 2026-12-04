import { describe, expect, it } from "vitest"
import {
  SEUIL_VERSEMENTS_CENTS,
  calculerEcheances,
  repartirVersements,
  versementsAdmissibles,
} from "./versements"

describe("versementsAdmissibles (RM-04)", () => {
  it("refuse 49 999 cents après rabais", () => {
    expect(versementsAdmissibles(49_999, 0)).toBe(false)
  })

  it("accepte 50 000 cents après rabais", () => {
    expect(versementsAdmissibles(50_000, 0)).toBe(true)
    expect(SEUIL_VERSEMENTS_CENTS).toBe(50_000)
  })

  it("juge le montant après rabais, pas le sous-total brut", () => {
    // 2 enfants × 270 $ = 540 $, rabais 54 $ → 486 $ : sous le seuil.
    expect(versementsAdmissibles(54_000, 5_400)).toBe(false)
    // Exemple du cahier : 600 $ − 60 $ = 540 $.
    expect(versementsAdmissibles(60_000, 6_000)).toBe(true)
  })
})

describe("repartirVersements", () => {
  it("reproduit l'exemple du cahier § 3.2", () => {
    expect(repartirVersements(62_087)).toEqual([20_696, 20_696, 20_695])
  })

  it("ajuste la dernière échéance vers le haut au besoin", () => {
    expect(repartirVersements(57_485)).toEqual([19_162, 19_162, 19_161])
    expect(repartirVersements(57_484)).toEqual([19_161, 19_161, 19_162])
  })

  it("donne trois versements égaux quand le total se divise par 3", () => {
    expect(repartirVersements(60_000)).toEqual([20_000, 20_000, 20_000])
  })

  it("a toujours une somme égale au total", () => {
    for (const total of [57_485, 57_486, 57_487, 99_999, 123_457]) {
      expect(repartirVersements(total).reduce((a, b) => a + b, 0)).toBe(total)
    }
  })

  it("refuse un total invalide", () => {
    expect(() => repartirVersements(0)).toThrow()
    expect(() => repartirVersements(10.5)).toThrow()
  })
})

describe("calculerEcheances", () => {
  it("donne une échéance par mois au même jour", () => {
    expect(calculerEcheances(new Date("2026-12-03T22:00:00Z")).map((d) => d.toISOString().slice(0, 10))).toEqual([
      "2026-12-03",
      "2027-01-03",
      "2027-02-03",
    ])
  })

  it("ramène au dernier jour d'un mois plus court", () => {
    expect(calculerEcheances(new Date("2027-01-31T12:00:00Z")).map((d) => d.toISOString().slice(0, 10))).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
    ])
  })
})
