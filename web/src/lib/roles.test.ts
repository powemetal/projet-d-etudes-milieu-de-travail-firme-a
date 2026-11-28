import { describe, expect, it } from "vitest"
import { aUnDesRoles } from "./roles"

describe("aUnDesRoles", () => {
  it("accepte si le compte a l'un des rôles requis", () => {
    expect(aUnDesRoles(["PARENT", "PROFESSEUR"], ["PROFESSEUR"])).toBe(true)
    expect(aUnDesRoles(["ADMIN"], ["PROFESSEUR", "ADMIN"])).toBe(true)
  })

  it("refuse sans rôle requis ou sans aucun rôle", () => {
    expect(aUnDesRoles(["PARENT"], ["ADMIN"])).toBe(false)
    expect(aUnDesRoles([], ["ADMIN"])).toBe(false)
    expect(aUnDesRoles(["ADMIN"], [])).toBe(false)
  })
})
