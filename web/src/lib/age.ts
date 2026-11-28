// Âge en années révolues. La date de naissance est stockée en @db.Date
// (minuit UTC) : on la compare en UTC. Le jour de l'anniversaire compte.
// Né un 29 février : l'anniversaire tombe le 1er mars les années non bissextiles.
export function calculerAge(dateNaissance: Date, aujourdhui: Date): number {
  const age = aujourdhui.getUTCFullYear() - dateNaissance.getUTCFullYear()
  const moisJourNaissance = dateNaissance.getUTCMonth() * 100 + dateNaissance.getUTCDate()
  const moisJourAujourdhui = aujourdhui.getUTCMonth() * 100 + aujourdhui.getUTCDate()
  return moisJourAujourdhui < moisJourNaissance ? age - 1 : age
}
