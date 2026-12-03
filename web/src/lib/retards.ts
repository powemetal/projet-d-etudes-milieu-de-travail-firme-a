// RM-05 : après l'échec d'un versement, l'élève garde sa place pendant une
// période de grâce de 7 jours. Passé ce délai, l'administration est alertée
// (cahier § 3.4); aucune suspension n'est automatique.
export const DELAI_GRACE_JOURS = 7

const JOUR_MS = 24 * 60 * 60 * 1000

// Le retard part de l'échéance du premier versement en échec (date du
// prélèvement refusé par Stripe).
export function joursDeRetard(debut: Date, maintenant: Date): number {
  return Math.max(0, Math.floor((maintenant.getTime() - debut.getTime()) / JOUR_MS))
}

// « En retard depuis plus de 7 jours » (critère d'acceptation d'US-09).
export function delaiDeGraceDepasse(debut: Date, maintenant: Date): boolean {
  return maintenant.getTime() - debut.getTime() > DELAI_GRACE_JOURS * JOUR_MS
}
