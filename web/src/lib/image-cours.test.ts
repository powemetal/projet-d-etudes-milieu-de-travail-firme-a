import { describe, expect, it } from "vitest"
import { etatImageDejaTerminee, transitionImage } from "./image-cours"

describe("transitionImage", () => {
  it("affiche l'image du cours quand elle se charge", () => {
    expect(transitionImage("chargement", "charge")).toBe("chargee")
  })

  it("bascule sur l'image par défaut en cas d'erreur ou de délai dépassé", () => {
    expect(transitionImage("chargement", "erreur")).toBe("defaut")
    expect(transitionImage("chargement", "delai")).toBe("defaut")
  })

  it("garde l'image par défaut si l'image du cours arrive en retard", () => {
    expect(transitionImage("defaut", "charge")).toBe("defaut")
  })

  it("ignore le délai une fois l'image du cours chargée", () => {
    expect(transitionImage("chargee", "delai")).toBe("chargee")
    expect(transitionImage("chargee", "erreur")).toBe("chargee")
  })
})

describe("etatImageDejaTerminee", () => {
  it("ne conclut rien tant que l'image n'est pas terminée", () => {
    expect(etatImageDejaTerminee({ complete: false, naturalWidth: 0 })).toBeNull()
  })

  it("reconnaît une image déjà chargée (cache)", () => {
    expect(etatImageDejaTerminee({ complete: true, naturalWidth: 640 })).toBe("chargee")
  })

  it("reconnaît une image déjà en erreur", () => {
    expect(etatImageDejaTerminee({ complete: true, naturalWidth: 0 })).toBe("defaut")
  })
})
