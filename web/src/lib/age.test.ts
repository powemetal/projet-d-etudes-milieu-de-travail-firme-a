import { describe, expect, it } from "vitest"
import { estAdulte } from "./age"

// Midi au Québec : évite toute ambiguïté de fuseau sur la date de référence.
const le = (iso: string) => new Date(`${iso}T16:00:00Z`)
const naissance = (iso: string) => new Date(`${iso}T00:00:00Z`) // comme @db.Date

describe("estAdulte (#139)", () => {
  it("mineur la veille des 18 ans, adulte le jour même et après", () => {
    const ne = naissance("2008-06-15")
    expect(estAdulte(ne, le("2026-06-14"))).toBe(false)
    expect(estAdulte(ne, le("2026-06-15"))).toBe(true)
    expect(estAdulte(ne, le("2026-06-16"))).toBe(true)
  })

  it("enfant et adulte nettement de part et d'autre", () => {
    expect(estAdulte(naissance("2018-06-06"), le("2026-12-06"))).toBe(false)
    expect(estAdulte(naissance("1990-03-20"), le("2026-12-06"))).toBe(true)
  })

  it("né un 29 février : majeur le 1er mars d'une année non bissextile", () => {
    const ne = naissance("2008-02-29")
    expect(estAdulte(ne, le("2026-02-28"))).toBe(false)
    expect(estAdulte(ne, le("2026-03-01"))).toBe(true)
  })

  it("utilise la date du Québec, pas celle d'UTC", () => {
    // 15 juin 2026, 22 h au Québec = 16 juin 2 h UTC : encore la veille des 18 ans.
    expect(estAdulte(naissance("2008-06-16"), new Date("2026-06-16T02:00:00Z"))).toBe(false)
  })

  it("sans date de naissance (titulaire) : false", () => {
    expect(estAdulte(null)).toBe(false)
    expect(estAdulte(undefined)).toBe(false)
  })
})
