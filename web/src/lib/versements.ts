// RM-04 : versements mensuels offerts quand le sous-total après rabais (avant
// taxes) atteint 500,00 $.
export const SEUIL_VERSEMENTS_CENTS = 50_000
export const NOMBRE_VERSEMENTS = 3

export function versementsAdmissibles(sousTotalCents: number, rabaisCents: number): boolean {
  return sousTotalCents - rabaisCents >= SEUIL_VERSEMENTS_CENTS
}

// Cahier § 3.2 : le total TTC est réparti en 3 versements, l'ajustement au cent
// près allant sur la dernière échéance (62 087 → 20 696, 20 696, 20 695).
export function repartirVersements(totalCents: number): number[] {
  if (!Number.isInteger(totalCents) || totalCents <= 0) {
    throw new Error("Le total doit être un entier positif en cents.")
  }
  const versement = Math.round(totalCents / NOMBRE_VERSEMENTS)
  const dernier = totalCents - versement * (NOMBRE_VERSEMENTS - 1)
  return [...Array<number>(NOMBRE_VERSEMENTS - 1).fill(versement), dernier]
}

// Échéances mensuelles à partir du premier prélèvement, en UTC. Comme Stripe,
// un jour absent du mois (31 → février) devient le dernier jour du mois.
export function calculerEcheances(premiere: Date): Date[] {
  const annee = premiere.getUTCFullYear()
  const mois = premiere.getUTCMonth()
  const jour = premiere.getUTCDate()
  return Array.from({ length: NOMBRE_VERSEMENTS }, (_, i) => {
    const dernierJour = new Date(Date.UTC(annee, mois + i + 1, 0)).getUTCDate()
    return new Date(Date.UTC(annee, mois + i, Math.min(jour, dernierJour)))
  })
}
