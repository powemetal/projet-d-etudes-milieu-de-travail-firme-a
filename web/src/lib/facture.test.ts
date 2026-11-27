import { describe, expect, it } from "vitest"
import { calculerFacture, repartir } from "./facture"

const somme = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

describe("calculerFacture", () => {
  it("applique 10 % de rabais avant les taxes pour deux enfants distincts (cahier § 4.2, critère 3)", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 30000 },
      { eleveId: 2, prixCents: 30000 },
    ])
    expect(f.sousTotalCents).toBe(60000)
    expect(f.rabaisCents).toBe(6000)
    expect(f.tpsCents).toBe(2700) // 54 000 × 5 %
    expect(f.tvqCents).toBe(5387) // 54 000 × 9,975 % = 5 386,5 → 5 387
    expect(f.totalCents).toBe(54000 + 2700 + 5387)
  })

  it("n'applique aucun rabais pour deux cours du même enfant (critère 4)", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 30000 },
      { eleveId: 1, prixCents: 20000 },
    ])
    expect(f.rabaisCents).toBe(0)
    expect(f.lignes.every((l) => l.rabaisCents === 0)).toBe(true)
  })

  it("arrondit chaque taxe séparément (RM-11)", () => {
    const f = calculerFacture([{ eleveId: 1, prixCents: 8500 }])
    expect(f.tpsCents).toBe(425)
    expect(f.tvqCents).toBe(848) // 847,875 → 848
    expect(f.totalCents).toBe(8500 + 425 + 848)
  })

  it("répartit les montants sur les lignes sans perdre de cent", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 10001 },
      { eleveId: 2, prixCents: 10001 },
      { eleveId: 3, prixCents: 10001 },
    ])
    expect(somme(f.lignes.map((l) => l.rabaisCents))).toBe(f.rabaisCents)
    expect(somme(f.lignes.map((l) => l.tpsCents))).toBe(f.tpsCents)
    expect(somme(f.lignes.map((l) => l.tvqCents))).toBe(f.tvqCents)
  })

  it("retourne des zéros pour un panier vide", () => {
    const f = calculerFacture([])
    expect(f).toMatchObject({ sousTotalCents: 0, rabaisCents: 0, totalCents: 0 })
  })

  it("refuse un prix non entier", () => {
    expect(() => calculerFacture([{ eleveId: 1, prixCents: 10.5 }])).toThrow()
  })
})

describe("repartir", () => {
  it("donne exactement le total", () => {
    expect(repartir(100, [1, 1, 1])).toEqual([34, 33, 33])
    expect(somme(repartir(7, [3, 5, 2]))).toBe(7)
  })

  it("retourne des zéros si les poids sont nuls", () => {
    expect(repartir(10, [0, 0])).toEqual([0, 0])
  })
})
