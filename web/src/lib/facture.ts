// Calcul de la facture d'une commande (RM-03, RM-11). Fonctions pures, montants
// en cents entiers. Toujours appelé côté serveur avec les prix lus en base (RM-09).

export const TAUX_RABAIS_FRATRIE = 0.1
export const TAUX_TPS = 0.05
export const TAUX_TVQ = 0.09975

export type LigneAFacturer = {
  eleveId: number
  prixCents: number
  // US-17 : profil élève du titulaire du compte. Il ne compte pas comme enfant
  // pour le rabais fratrie (RM-03).
  estTitulaire?: boolean
  // #139 : élève de 18 ans ou plus (ex. conjoint). Il ne compte pas non plus.
  estAdulte?: boolean
}

export type LigneFacturee = LigneAFacturer & {
  rabaisCents: number
  tpsCents: number
  tvqCents: number
}

export type Facture = {
  sousTotalCents: number
  rabaisCents: number
  tpsCents: number
  tvqCents: number
  totalCents: number
  lignes: LigneFacturee[]
}

// RM-03 : ligne d'un enfant (moins de 18 ans). Le titulaire du compte inscrit
// lui-même (US-17) et les autres élèves adultes (#139) ne sont pas des enfants.
function estLigneEnfant(l: LigneAFacturer): boolean {
  return !l.estTitulaire && !l.estAdulte
}

// RM-03 : le rabais s'applique dès qu'au moins 2 enfants distincts sont inscrits.
export function rabaisFratrieApplicable(lignes: LigneAFacturer[]): boolean {
  const enfants = lignes.filter(estLigneEnfant).map((l) => l.eleveId)
  return new Set(enfants).size >= 2
}

// Répartit `total` entre les lignes proportionnellement à `poids` (méthode du
// plus grand reste) : la somme des parts est exactement `total`.
export function repartir(total: number, poids: number[]): number[] {
  const somme = poids.reduce((a, b) => a + b, 0)
  if (somme === 0) return poids.map(() => 0)
  const exactes = poids.map((p) => (total * p) / somme)
  const parts = exactes.map(Math.floor)
  let reste = total - parts.reduce((a, b) => a + b, 0)
  const ordre = exactes
    .map((e, i) => ({ i, fraction: e - Math.floor(e) }))
    .sort((a, b) => b.fraction - a.fraction || a.i - b.i)
  for (const { i } of ordre) {
    if (reste <= 0) break
    parts[i] += 1
    reste -= 1
  }
  return parts
}

// Les totaux sont calculés sur la commande, puis répartis sur chaque ligne pour
// le snapshot RM-08 (la somme des lignes égale toujours le total de la commande).
export function calculerFacture(lignes: LigneAFacturer[]): Facture {
  for (const l of lignes) {
    if (!Number.isInteger(l.prixCents) || l.prixCents < 0) {
      throw new Error("Les prix doivent être des entiers positifs en cents.")
    }
  }

  const sousTotalCents = lignes.reduce((a, l) => a + l.prixCents, 0)
  // RM-03 : 10 % sur les seules lignes des enfants; les cours du titulaire et
  // des autres adultes restent à plein prix (#139).
  const prixEnfants = lignes.map((l) => (estLigneEnfant(l) ? l.prixCents : 0))
  const sousTotalEnfantsCents = prixEnfants.reduce((a, p) => a + p, 0)
  const rabaisCents = rabaisFratrieApplicable(lignes)
    ? Math.round(sousTotalEnfantsCents * TAUX_RABAIS_FRATRIE)
    : 0
  const montantApresRabaisCents = sousTotalCents - rabaisCents
  const tpsCents = Math.round(montantApresRabaisCents * TAUX_TPS)
  const tvqCents = Math.round(montantApresRabaisCents * TAUX_TVQ)

  const prix = lignes.map((l) => l.prixCents)
  const rabaisLignes = repartir(rabaisCents, prixEnfants)
  const apresRabaisLignes = prix.map((p, i) => p - rabaisLignes[i])
  const tpsLignes = repartir(tpsCents, apresRabaisLignes)
  const tvqLignes = repartir(tvqCents, apresRabaisLignes)

  return {
    sousTotalCents,
    rabaisCents,
    tpsCents,
    tvqCents,
    totalCents: montantApresRabaisCents + tpsCents + tvqCents,
    lignes: lignes.map((l, i) => ({
      ...l,
      rabaisCents: rabaisLignes[i],
      tpsCents: tpsLignes[i],
      tvqCents: tvqLignes[i],
    })),
  }
}
