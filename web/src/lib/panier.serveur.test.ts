import { beforeEach, describe, expect, it, vi } from "vitest"

// US-17 (#120) : le profil titulaire d'un compte ne peut pas être ajouté au
// panier d'un autre compte. Base simulée qui applique le filtre `where` sur les élèves.
type EleveFictif = { eleveId: number; compteId: number; estTitulaire: boolean }

const base = vi.hoisted(() => ({ eleves: [] as EleveFictif[], journal: [] as string[] }))

vi.mock("@/lib/places.serveur", () => ({
  placesRestantes: vi.fn(async () => 10),
  placesRestantesPourCours: vi.fn(async () => {
    base.journal.push("lecture des places")
    return new Map()
  }),
}))
vi.mock("@/lib/db", () => {
  const tx = {
    $queryRaw: vi.fn(async (sql: TemplateStringsArray) => {
      base.journal.push(sql.join("?"))
      return []
    }),
    eleve: {
      findFirst: vi.fn(async ({ where }: { where: { eleveId: number; compteId: number } }) =>
        base.eleves.find((e) => e.eleveId === where.eleveId && e.compteId === where.compteId) ?? null,
      ),
    },
    cours: { findUnique: vi.fn(async () => ({ nom: "Hip-Hop débutant", prixSessionCents: 22000 })) },
    commande: {
      findFirst: vi.fn(async () => ({ commandeId: 1 })),
      create: vi.fn(),
      update: vi.fn(),
    },
    inscriptionEleve: {
      findUnique: vi.fn(async () => null),
      findFirst: vi.fn(async () => null),
      count: vi.fn(async () => 0),
      create: vi.fn(async () => ({})),
      findMany: vi.fn(async () => []),
      update: vi.fn(async () => ({})),
    },
  }
  return {
    prisma: {
      ...tx,
      inscriptionEleve: { ...tx.inscriptionEleve, updateMany: vi.fn() },
      commande: { ...tx.commande, updateMany: vi.fn() },
      $transaction: vi.fn(async (arg: unknown) =>
        typeof arg === "function" ? arg(tx) : Promise.all(arg as Promise<unknown>[]),
      ),
    },
    __tx: tx,
  }
})

import * as db from "@/lib/db"
import { placesRestantes, placesRestantesPourCours } from "@/lib/places.serveur"
import {
  ajouterInscriptionAuPanier,
  ErreurPanier,
  MESSAGE_COURS_COMPLET,
  MESSAGE_DERNIERE_PLACE,
  MESSAGE_ELEVE_INTROUVABLE,
  reserverCommande,
} from "./panier.serveur"

type Simule = ReturnType<typeof vi.fn>
const tx = (
  db as unknown as {
    __tx: {
      inscriptionEleve: { create: Simule; count: Simule; findMany: Simule; update: Simule }
      commande: { update: Simule }
    }
  }
).__tx

const PARENT_A = 10
const PARENT_B = 20

beforeEach(() => {
  // resetAllMocks vide aussi les mockResolvedValueOnce non consommés (un test en
  // échec ne contamine pas le suivant) et remet les implémentations de vi.fn(impl).
  vi.resetAllMocks()
  base.journal = []
  base.eleves = [
    { eleveId: 1, compteId: PARENT_A, estTitulaire: true },
    { eleveId: 2, compteId: PARENT_B, estTitulaire: true },
  ]
})

describe("ajouterInscriptionAuPanier et profil titulaire (US-17)", () => {
  it("accepte le profil titulaire du compte connecté", async () => {
    await ajouterInscriptionAuPanier(PARENT_A, 1, 5)
    expect(tx.inscriptionEleve.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ eleveId: 1, coursId: 5 }) }),
    )
  })

  it("refuse le profil titulaire d'un autre compte", async () => {
    const essai = ajouterInscriptionAuPanier(PARENT_A, 2, 5)
    await expect(essai).rejects.toBeInstanceOf(ErreurPanier)
    await expect(essai).rejects.toThrow(MESSAGE_ELEVE_INTROUVABLE)
    expect(tx.inscriptionEleve.create).not.toHaveBeenCalled()
  })
})

// #142 : critères 1 et 2 du § 4.2 du cahier (US-04, RM-01), aux valeurs limites.
describe("ajouterInscriptionAuPanier : cours complet (critère 1)", () => {
  it("0 place restante : « Ce cours est complet », rien n'est ajouté", async () => {
    vi.mocked(placesRestantes).mockResolvedValueOnce(0)
    const essai = ajouterInscriptionAuPanier(PARENT_A, 1, 5)
    await expect(essai).rejects.toBeInstanceOf(ErreurPanier)
    await expect(essai).rejects.toThrow(MESSAGE_COURS_COMPLET)
    expect(tx.inscriptionEleve.create).not.toHaveBeenCalled()
  })

  it("1 place restante et aucun autre élève du panier sur ce cours : ajout accepté", async () => {
    vi.mocked(placesRestantes).mockResolvedValueOnce(1)
    await ajouterInscriptionAuPanier(PARENT_A, 1, 5)
    expect(tx.inscriptionEleve.create).toHaveBeenCalledTimes(1)
  })

  it("1 place restante déjà prise par un autre élève du même panier : complet", async () => {
    vi.mocked(placesRestantes).mockResolvedValueOnce(1)
    tx.inscriptionEleve.count.mockResolvedValueOnce(1)
    await expect(ajouterInscriptionAuPanier(PARENT_A, 1, 5)).rejects.toThrow(MESSAGE_COURS_COMPLET)
    expect(tx.inscriptionEleve.create).not.toHaveBeenCalled()
  })
})

describe("reserverCommande : dernière place prise entre-temps (critère 2)", () => {
  // Panier de `n` enfants (moins de 18 ans) inscrits au cours 5.
  function panierDe(n: number) {
    tx.inscriptionEleve.findMany.mockResolvedValueOnce(
      Array.from({ length: n }, (_, k) => ({
        inscriptionId: 100 + k,
        eleveId: 1 + k,
        coursId: 5,
        eleve: { estTitulaire: false, dateNaissance: new Date("2016-05-01T00:00:00Z") },
        cours: { nom: "Hip-Hop débutant", prixSessionCents: 22000 },
      })),
    )
  }
  const placesDuCours5 = (n: number) =>
    vi.mocked(placesRestantesPourCours).mockImplementationOnce(async () => {
      base.journal.push("lecture des places")
      return new Map([[5, n]])
    })

  it("1 place pour 1 élève : réservée, commande EN_ATTENTE_PAIEMENT", async () => {
    panierDe(1)
    placesDuCours5(1)
    const r = await reserverCommande(PARENT_A)
    expect(r.commandeId).toBe(1)
    // C'est la mise à jour de l'inscription qui réserve la place (RM-01, snapshot RM-08).
    expect(tx.inscriptionEleve.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { inscriptionId: 100 },
        data: expect.objectContaining({
          statut: "EN_ATTENTE_PAIEMENT",
          nomCoursSnapshot: "Hip-Hop débutant",
        }),
      }),
    )
    expect(tx.commande.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ statut: "EN_ATTENTE_PAIEMENT" }) }),
    )
  })

  it("0 place (l'autre parent a payé avant) : « Dernière place tout juste réservée », rien n'est modifié", async () => {
    panierDe(1)
    placesDuCours5(0)
    const essai = reserverCommande(PARENT_A)
    await expect(essai).rejects.toBeInstanceOf(ErreurPanier)
    await expect(essai).rejects.toThrow(MESSAGE_DERNIERE_PLACE)
    expect(tx.inscriptionEleve.update).not.toHaveBeenCalled()
    expect(tx.commande.update).not.toHaveBeenCalled()
  })

  it("1 place pour 2 élèves du même panier : refusé", async () => {
    panierDe(2)
    placesDuCours5(1)
    await expect(reserverCommande(PARENT_A)).rejects.toThrow(MESSAGE_DERNIERE_PLACE)
    expect(tx.commande.update).not.toHaveBeenCalled()
  })

  it("les places sont lues après le verrou sur les cours (deux parents en même temps)", async () => {
    panierDe(1)
    placesDuCours5(1)
    await reserverCommande(PARENT_A)
    const verrou = base.journal.findIndex((l) => /FROM "Cours" .* FOR UPDATE/.test(l))
    expect(verrou).toBeGreaterThanOrEqual(0)
    expect(base.journal.indexOf("lecture des places")).toBeGreaterThan(verrou)
  })
})
