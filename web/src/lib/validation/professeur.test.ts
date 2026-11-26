import { describe, expect, it } from "vitest"
import { schemaCourrielProfesseur } from "./professeur"

describe("schemaCourrielProfesseur", () => {
  it("normalise le courriel", () => {
    const r = schemaCourrielProfesseur.safeParse({ courriel: "  Prof@Exemple.CA " })
    expect(r.success && r.data.courriel).toBe("prof@exemple.ca")
  })

  it.each(["", "pas-un-courriel", "a@"])("refuse %j", (courriel) => {
    expect(schemaCourrielProfesseur.safeParse({ courriel }).success).toBe(false)
  })
})
