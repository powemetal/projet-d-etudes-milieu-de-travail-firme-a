import { describe, expect, it } from "vitest"
import { formaterHeureLocale } from "./heure"

describe("formaterHeureLocale", () => {
  it("affiche l'heure de Montréal en hiver (UTC-5)", () => {
    expect(formaterHeureLocale(new Date("2026-11-30T19:05:00Z"))).toBe("14h05")
  })

  it("affiche l'heure de Montréal en été (UTC-4)", () => {
    expect(formaterHeureLocale(new Date("2026-07-01T13:30:00Z"))).toBe("9h30")
  })

  it("affiche minuit sur 24 heures", () => {
    expect(formaterHeureLocale(new Date("2026-11-30T05:00:00Z"))).toBe("0h00")
  })
})
