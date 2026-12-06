import { describe, expect, it } from "vitest"
import { calculerFacture, repartir } from "./facture"

const somme = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

describe("calculerFacture", () => {
  it("applique 10 % de rabais avant les taxes pour deux enfants distincts (cahier § 4.2, critère 3)", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 30000 },
      { eleveId: 2, prixCents: 30000 },
    ])
    expect(f.sousTotalCents).toBe(60000)
    expect(f.rabaisCents).toBe(6000)
    expect(f.tpsCents).toBe(2700) // 54 000 × 5 %
    expect(f.tvqCents).toBe(5387) // 54 000 × 9,975 % = 5 386,5 → 5 387
    expect(f.totalCents).toBe(54000 + 2700 + 5387)
  })

  it("n'applique aucun rabais pour deux cours du même enfant (critère 4)", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 30000 },
      { eleveId: 1, prixCents: 20000 },
    ])
    expect(f.rabaisCents).toBe(0)
    expect(f.lignes.every((l) => l.rabaisCents === 0)).toBe(true)
  })

  it("arrondit chaque taxe séparément (RM-11)", () => {
    const f = calculerFacture([{ eleveId: 1, prixCents: 8500 }])
    expect(f.tpsCents).toBe(425)
    expect(f.tvqCents).toBe(848) // 847,875 → 848
    expect(f.totalCents).toBe(8500 + 425 + 848)
  })

  it("répartit les montants sur les lignes sans perdre de cent", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 10001 },
      { eleveId: 2, prixCents: 10001 },
      { eleveId: 3, prixCents: 10001 },
    ])
    expect(somme(f.lignes.map((l) => l.rabaisCents))).toBe(f.rabaisCents)
    expect(somme(f.lignes.map((l) => l.tpsCents))).toBe(f.tpsCents)
    expect(somme(f.lignes.map((l) => l.tvqCents))).toBe(f.tvqCents)
  })

  it("retourne des zéros pour un panier vide", () => {
    const f = calculerFacture([])
    expect(f).toMatchObject({ sousTotalCents: 0, rabaisCents: 0, totalCents: 0 })
  })

  it("refuse un prix non entier", () => {
    expect(() => calculerFacture([{ eleveId: 1, prixCents: 10.5 }])).toThrow()
  })
})

// US-05 (#44) : exemples de la grille tarifaire du cahier des charges (§ 3.2).
describe("calculerFacture — grille tarifaire du cahier (§ 3.2)", () => {
  it.each([
    ["Cours Initiation, 1 enfant, 220,00 $", [{ eleveId: 1, prixCents: 22000 }], 0, 1100, 2195, 25295],
    ["Cours Technique, 1 enfant, 340,00 $", [{ eleveId: 1, prixCents: 34000 }], 0, 1700, 3392, 39092],
    [
      "Forfait Fratrie, 2 enfants × 300,00 $",
      [
        { eleveId: 1, prixCents: 30000 },
        { eleveId: 2, prixCents: 30000 },
      ],
      6000,
      2700,
      5387,
      62087,
    ],
  ])("%s", (_nom, lignes, rabaisCents, tpsCents, tvqCents, totalCents) => {
    expect(calculerFacture(lignes)).toMatchObject({ rabaisCents, tpsCents, tvqCents, totalCents })
  })
})

describe("calculerFacture — rabais fratrie (RM-03)", () => {
  it("s'applique à toute la commande dès 2 enfants distincts, même si l'un a 2 cours", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 30000 },
      { eleveId: 1, prixCents: 20000 },
      { eleveId: 2, prixCents: 10000 },
    ])
    expect(f.rabaisCents).toBe(6000) // 10 % de 600,00 $
    expect(f.lignes.map((l) => l.rabaisCents)).toEqual([3000, 2000, 1000])
  })

  it("reste à 10 % avec 3 enfants (le taux ne s'additionne pas)", () => {
    const f = calculerFacture([
      { eleveId: 1, prixCents: 10000 },
      { eleveId: 2, prixCents: 10000 },
      { eleveId: 3, prixCents: 10000 },
    ])
    expect(f.rabaisCents).toBe(3000)
  })

  it("ne s'applique pas à un seul enfant", () => {
    expect(calculerFacture([{ eleveId: 1, prixCents: 30000 }]).rabaisCents).toBe(0)
  })
})

describe("repartir", () => {
  it("donne exactement le total", () => {
    expect(repartir(100, [1, 1, 1])).toEqual([34, 33, 33])
    expect(somme(repartir(7, [3, 5, 2]))).toBe(7)
  })

  it("retourne des zéros si les poids sont nuls", () => {
    expect(repartir(10, [0, 0])).toEqual([0, 0])
  })
})

describe("calculerFacture — titulaire inscrit lui-même (US-17, RM-03)", () => {
  // eleveId 12 : profil titulaire du parent; 3 et 4 : ses enfants.
  const titulaire = (prixCents: number) => ({ eleveId: 12, prixCents, estTitulaire: true })

  it("titulaire + un enfant : aucun rabais (le rabais exige 2 enfants)", () => {
    const f = calculerFacture([titulaire(22000), { eleveId: 3, prixCents: 22000 }])
    expect(f.rabaisCents).toBe(0)
    expect(f.totalCents).toBe(44000 + 2200 + 4389)
  })

  it("titulaire + deux enfants : 10 % sur les cours des enfants seulement", () => {
    const f = calculerFacture([
      titulaire(22000),
      { eleveId: 3, prixCents: 22000 },
      { eleveId: 4, prixCents: 22000 },
    ])
    expect(f.sousTotalCents).toBe(66000)
    expect(f.rabaisCents).toBe(4400)
    expect(f.lignes.map((l) => l.rabaisCents)).toEqual([0, 2200, 2200])
  })

  it("titulaire seul avec deux cours : aucun rabais", () => {
    expect(calculerFacture([titulaire(22000), titulaire(22000)]).rabaisCents).toBe(0)
  })

  it("deux enfants sans titulaire : rabais inchangé", () => {
    const f = calculerFacture([
      { eleveId: 3, prixCents: 22000, estTitulaire: false },
      { eleveId: 4, prixCents: 22000 },
    ])
    expect(f.rabaisCents).toBe(4400)
  })
})

describe("calculerFacture — élève adulte (#139, RM-03)", () => {
  // eleveId 5 : conjoint du titulaire (18 ans ou plus); 3 et 4 : enfants.
  const adulte = (prixCents: number) => ({ eleveId: 5, prixCents, estAdulte: true })

  it("un enfant + un adulte : aucun rabais", () => {
    expect(calculerFacture([{ eleveId: 3, prixCents: 22000 }, adulte(22000)]).rabaisCents).toBe(0)
  })

  it("deux enfants + un adulte : 10 % sur les cours des enfants seulement", () => {
    const f = calculerFacture([
      { eleveId: 3, prixCents: 22000 },
      { eleveId: 4, prixCents: 22000 },
      adulte(22000),
    ])
    expect(f.sousTotalCents).toBe(66000)
    expect(f.rabaisCents).toBe(4400)
    expect(f.lignes.map((l) => l.rabaisCents)).toEqual([2200, 2200, 0])
    // Taxes sur le montant après rabais : 61 600 cents.
    expect(f.tpsCents).toBe(3080)
    expect(f.tvqCents).toBe(6145)
    expect(f.totalCents).toBe(61600 + 3080 + 6145)
  })

  it("ajouter le cours d'un adulte ne change pas le rabais (24 $ reste 24 $)", () => {
    const enfants = [
      { eleveId: 3, prixCents: 12000 },
      { eleveId: 4, prixCents: 12000 },
    ]
    expect(calculerFacture(enfants).rabaisCents).toBe(2400)
    expect(calculerFacture([...enfants, adulte(8000)]).rabaisCents).toBe(2400)
    expect(
      calculerFacture([...enfants, { eleveId: 12, prixCents: 8000, estTitulaire: true }]).rabaisCents,
    ).toBe(2400)
  })

  it("titulaire + un adulte : aucun rabais", () => {
    const f = calculerFacture([{ eleveId: 12, prixCents: 22000, estTitulaire: true }, adulte(22000)])
    expect(f.rabaisCents).toBe(0)
  })
})
