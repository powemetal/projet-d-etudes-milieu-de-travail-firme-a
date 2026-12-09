import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ResultatAnonymisation } from "@/lib/anonymisation.serveur"

// #134 : l'action transmet au navigateur qu'il faut fermer la session même si
// la suppression chez Clerk a échoué.
const etat = vi.hoisted(() => ({ resultat: { ok: true } as ResultatAnonymisation }))

vi.mock("next/navigation", () => ({
  redirect: vi.fn(() => {
    throw new Error("redirect")
  }),
}))
vi.mock("@/lib/compte.serveur", () => ({
  obtenirCompteCourant: vi.fn(async () => ({ compteId: 7, clerkId: "user_abc" })),
}))
vi.mock("@/lib/anonymisation.serveur", () => ({
  anonymiserCompte: vi.fn(async () => etat.resultat),
}))

import { MOT_CONFIRMATION } from "@/lib/anonymisation"
import { demanderAnonymisation } from "./actions"

function formulaire(): FormData {
  const f = new FormData()
  f.set("confirmation", MOT_CONFIRMATION)
  return f
}

beforeEach(() => {
  etat.resultat = { ok: true }
})

describe("demanderAnonymisation", () => {
  it("signale la fin quand tout a réussi", async () => {
    expect(await demanderAnonymisation({}, formulaire())).toEqual({ termine: true })
  })

  it("demande de fermer la session si la suppression Clerk a échoué (#134)", async () => {
    etat.resultat = { ok: false, raison: "Contactez le secrétariat.", accesNonFerme: true }
    expect(await demanderAnonymisation({}, formulaire())).toEqual({
      erreur: "Contactez le secrétariat.",
      accesNonFerme: true,
    })
  })

  it("ne ferme pas la session si rien n'a été modifié", async () => {
    etat.resultat = { ok: false, raison: "Rien n'a été modifié." }
    const r = await demanderAnonymisation({}, formulaire())
    expect(r.accesNonFerme).toBeUndefined()
  })
})
