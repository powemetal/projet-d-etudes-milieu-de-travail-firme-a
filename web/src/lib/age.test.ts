import { describe, expect, it } from "vitest"
import { calculerAge } from "./age"

const d = (iso: string) => new Date(`${iso}T00:00:00Z`)

describe("calculerAge", () => {
  it("compte l'anniversaire le jour même", () => {
    expect(calculerAge(d("2018-06-06"), d("2026-06-06"))).toBe(8)
  })

  it("ne compte pas l'anniversaire la veille", () => {
    expect(calculerAge(d("2018-06-06"), d("2026-06-05"))).toBe(7)
  })

  it("gère le passage d'année", () => {
    expect(calculerAge(d("2018-12-31"), d("2027-01-01"))).toBe(8)
    expect(calculerAge(d("2019-01-01"), d("2026-12-31"))).toBe(7)
  })

  it("fête un 29 février le 1er mars les années non bissextiles", () => {
    expect(calculerAge(d("2016-02-29"), d("2026-02-28"))).toBe(9)
    expect(calculerAge(d("2016-02-29"), d("2026-03-01"))).toBe(10)
    expect(calculerAge(d("2016-02-29"), d("2028-02-29"))).toBe(12)
  })

  it("ignore l'heure du jour (dates en UTC)", () => {
    expect(calculerAge(d("2018-06-06"), new Date("2026-06-05T23:59:00Z"))).toBe(7)
  })
})
