import { describe, expect, it } from "vitest"
import { calculerFacture } from "./facture"
import {
  MESSAGE_DELAI_DEPASSE,
  calculerRemboursement,
  ecartJours,
  montantPayeInscription,
} from "./remboursement"

// Comme en base (@db.Date) : le jour de début est rendu à minuit UTC.
const DEBUT_HIVER = new Date("2027-01-15T00:00:00.000Z")
// Demande à midi, heure de Montréal en hiver (UTC-5).
const midiMontreal = (aaaaMmJj: string) => new Date(`${aaaaMmJj}T17:00:00.000Z`)

describe("calculerRemboursement (RM-07) aux valeurs limites", () => {
  it("rembourse 100 % au jour −7", () => {
    expect(calculerRemboursement(10000, DEBUT_HIVER, midiMontreal("2027-01-08"))).toEqual({
      admissible: true,
      taux: 100,
      montantCents: 10000,
    })
  })

  it("rembourse 85 % au jour −6", () => {
    expect(calculerRemboursement(10000, DEBUT_HIVER, midiMontreal("2027-01-09"))).toEqual({
      admissible: true,
      taux: 85,
      montantCents: 8500,
    })
  })

  it("rembourse 85 % le jour du début (jour 0)", () => {
    expect(calculerRemboursement(10000, DEBUT_HIVER, midiMontreal("2027-01-15"))).toMatchObject({
      taux: 85,
    })
  })

  it("rembourse 85 % au jour +14", () => {
    expect(calculerRemboursement(10000, DEBUT_HIVER, midiMontreal("2027-01-29"))).toMatchObject({
      admissible: true,
      taux: 85,
    })
  })

  it("refuse au jour +15 avec le message du critère de #50", () => {
    expect(calculerRemboursement(10000, DEBUT_HIVER, midiMontreal("2027-01-30"))).toEqual({
      admissible: false,
      message: MESSAGE_DELAI_DEPASSE,
    })
    expect(MESSAGE_DELAI_DEPASSE).toBe(
      "Le délai de remboursement de 14 jours après le début de la session est dépassé",
    )
  })
})

describe("calculerRemboursement : jours du calendrier à Montréal", () => {
  it("compte 23 h 30 à Montréal comme le même jour (déjà le lendemain en UTC)", () => {
    // 8 janv. 23 h 30 à Montréal = 9 janv. 4 h 30 UTC : encore le jour −7.
    const demande = new Date("2027-01-09T04:30:00.000Z")
    expect(ecartJours(DEBUT_HIVER, demande)).toBe(-7)
    expect(calculerRemboursement(10000, DEBUT_HIVER, demande)).toMatchObject({ taux: 100 })
  })

  it("accepte encore le jour +14 à 23 h 30, refuse dès 0 h 10 le jour +15", () => {
    expect(
      calculerRemboursement(10000, DEBUT_HIVER, new Date("2027-01-30T04:30:00.000Z")),
    ).toMatchObject({ admissible: true, taux: 85 })
    expect(
      calculerRemboursement(10000, DEBUT_HIVER, new Date("2027-01-30T05:10:00.000Z")),
    ).toMatchObject({ admissible: false })
  })

  it("tient compte de l'heure d'été (UTC-4)", () => {
    const debutEte = new Date("2027-07-05T00:00:00.000Z")
    // 28 juin 23 h 30 à Montréal = 29 juin 3 h 30 UTC : jour −7.
    expect(ecartJours(debutEte, new Date("2027-06-29T03:30:00.000Z"))).toBe(-7)
  })
})

describe("calculerRemboursement : montants en cents", () => {
  it("arrondit 85 % au cent le plus proche", () => {
    const demande = midiMontreal("2027-01-15")
    expect(calculerRemboursement(199, DEBUT_HIVER, demande)).toMatchObject({ montantCents: 169 })
    expect(calculerRemboursement(10, DEBUT_HIVER, demande)).toMatchObject({ montantCents: 9 })
    expect(calculerRemboursement(0, DEBUT_HIVER, demande)).toMatchObject({ montantCents: 0 })
  })

  it("refuse un montant négatif ou non entier", () => {
    const demande = midiMontreal("2027-01-15")
    expect(() => calculerRemboursement(-1, DEBUT_HIVER, demande)).toThrow()
    expect(() => calculerRemboursement(10.5, DEBUT_HIVER, demande)).toThrow()
  })
})

describe("montantPayeInscription", () => {
  it("additionne prix − rabais + TPS + TVQ", () => {
    expect(
      montantPayeInscription({
        prixInscriptionCents: 20000,
        rabaisCents: 2000,
        tpsCents: 900,
        tvqCents: 1796,
      }),
    ).toBe(20696)
  })

  it("donne, sur toutes les inscriptions, exactement le total de la commande", () => {
    const facture = calculerFacture([
      { eleveId: 1, prixCents: 18999 },
      { eleveId: 2, prixCents: 24550 },
      { eleveId: 3, prixCents: 12345, estTitulaire: true },
    ])
    const somme = facture.lignes
      .map((l) =>
        montantPayeInscription({
          prixInscriptionCents: l.prixCents,
          rabaisCents: l.rabaisCents,
          tpsCents: l.tpsCents,
          tvqCents: l.tvqCents,
        }),
      )
      .reduce((a, b) => a + b, 0)
    expect(somme).toBe(facture.totalCents)
  })
})
