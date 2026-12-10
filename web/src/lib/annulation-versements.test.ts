import { describe, expect, it } from "vitest"
import {
  MESSAGE_DEJA_DEMANDEE,
  MESSAGE_DELAI_DEPASSE,
  evaluerAnnulationVersements,
  repartirSurVersements,
  type CommandePourAnnulation,
} from "./remboursement"

// #146 (RM-06) : annulation d'une commande en versements. Une inscription de
// 10000 + 500 + 998 = 11498 cents; 1 versement payé sur 3 (total 11498 → 3833).
const DEBUT = new Date("2027-01-15T00:00:00.000Z")
const AVANT = new Date("2027-01-01T17:00:00.000Z") // jour −14 : 100 %
const JOUR_5 = new Date("2027-01-20T17:00:00.000Z") // jour +5 : 85 %
const JOUR_15 = new Date("2027-01-30T17:00:00.000Z") // jour +15 : refus

function commande(surcharges: Partial<CommandePourAnnulation> = {}): CommandePourAnnulation {
  return {
    statut: "EN_COURS_VERSEMENTS",
    modePaiement: "VERSEMENTS_MENSUELS",
    totalCents: 11498,
    verseCents: 3833,
    inscriptions: [
      {
        statut: "CONFIRMEE",
        prixInscriptionCents: 10000,
        rabaisCents: 0,
        tpsCents: 500,
        tvqCents: 998,
        cours: { dateDebutSession: DEBUT },
      },
    ],
    demandesActives: 0,
    ...surcharges,
  }
}

describe("evaluerAnnulationVersements", () => {
  it("rembourse 100 % des versements payés avant J-7", () => {
    expect(evaluerAnnulationVersements(commande(), AVANT)).toEqual({
      possible: true,
      montantCents: 3833,
      nbInscriptions: 1,
    })
  })

  it("rembourse 85 % des versements payés après le début", () => {
    const r = evaluerAnnulationVersements(commande(), JOUR_5)
    expect(r).toMatchObject({ possible: true, montantCents: Math.round(3833 * 0.85) })
  })

  it("accepte une commande EN_RETARD", () => {
    expect(evaluerAnnulationVersements(commande({ statut: "EN_RETARD" }), AVANT).possible).toBe(true)
  })

  it("refuse après 14 jours", () => {
    expect(evaluerAnnulationVersements(commande(), JOUR_15)).toEqual({
      possible: false,
      raison: "DELAI",
      message: MESSAGE_DELAI_DEPASSE,
    })
  })

  it("refuse un doublon", () => {
    expect(evaluerAnnulationVersements(commande({ demandesActives: 1 }), AVANT)).toEqual({
      possible: false,
      raison: "DEJA_DEMANDEE",
      message: MESSAGE_DEJA_DEMANDEE,
    })
  })

  it("refuse un paiement unique ou une commande terminée", () => {
    expect(evaluerAnnulationVersements(commande({ modePaiement: "UNIQUE" }), AVANT).possible).toBe(false)
    expect(evaluerAnnulationVersements(commande({ statut: "PAYEE" }), AVANT).possible).toBe(false)
    expect(evaluerAnnulationVersements(commande({ statut: "REMBOURSEE" }), AVANT).possible).toBe(false)
  })

  it("ne compte que les inscriptions confirmées et leur part payée", () => {
    const base = commande().inscriptions[0]
    const r = evaluerAnnulationVersements(
      commande({
        totalCents: 22996,
        verseCents: 11498,
        inscriptions: [base, { ...base, statut: "REMBOURSEE" }, { ...base, cours: { dateDebutSession: DEBUT } }],
      }),
      AVANT,
    )
    expect(r).toMatchObject({ possible: true, montantCents: 2 * 5749, nbInscriptions: 2 })
  })

  it("plafonne au montant versé quand les arrondis par inscription le dépassent d'un cent", () => {
    const base = { ...commande().inscriptions[0], prixInscriptionCents: 3, tpsCents: 0, tvqCents: 0 }
    // Chaque part vaut 0,5 ¢ arrondi à 1 ¢ : 2 ¢ au total pour 1 ¢ versé.
    const r = evaluerAnnulationVersements(
      commande({ totalCents: 6, verseCents: 1, inscriptions: [base, { ...base }] }),
      AVANT,
    )
    expect(r).toMatchObject({ possible: true, montantCents: 1 })
  })
})

describe("repartirSurVersements", () => {
  const v = (paiementId: number, montantCents: number, jour: number) => ({
    paiementId,
    montantCents,
    dateEcheance: new Date(Date.UTC(2027, 0, jour)),
  })

  it("rembourse d'abord le versement le plus récent sans dépasser son montant", () => {
    expect(repartirSurVersements(5000, [v(1, 3833, 1), v(2, 3833, 15)])).toEqual([
      { paiementId: 2, montantCents: 3833 },
      { paiementId: 1, montantCents: 1167 },
    ])
  })

  it("la somme des parts égale le montant demandé", () => {
    const parts = repartirSurVersements(3258, [v(1, 3833, 1)])
    expect(parts).toEqual([{ paiementId: 1, montantCents: 3258 }])
  })
})
