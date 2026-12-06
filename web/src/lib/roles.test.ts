import { describe, expect, it } from "vitest"
import { aUnDesRoles, ROLES_CLIENT } from "./roles"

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

describe("ROLES_CLIENT (RM-10)", () => {
  it("donne les droits de client à tout rôle, personnel compris", () => {
    expect(aUnDesRoles(["PARENT"], ROLES_CLIENT)).toBe(true)
    expect(aUnDesRoles(["PROFESSEUR"], ROLES_CLIENT)).toBe(true)
    expect(aUnDesRoles(["ADMIN"], ROLES_CLIENT)).toBe(true)
  })

  it("refuse un compte sans aucun rôle", () => {
    expect(aUnDesRoles([], ROLES_CLIENT)).toBe(false)
  })
})
