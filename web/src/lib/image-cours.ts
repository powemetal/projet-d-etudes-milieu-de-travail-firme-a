// Chargement d'une image de cours (#115) : l'image du cours s'affiche si elle
// se charge; sinon l'image par défaut, au plus tard après le délai maximal.

export const DELAI_IMAGE_COURS_MS = 1000

export type EtatImage = "chargement" | "chargee" | "defaut"

// charge : onLoad; erreur : onError; delai : délai maximal écoulé.
export type EvenementImage = "charge" | "erreur" | "delai"

// Transition pure : seul l'état « chargement » évolue. Une image du cours qui
// arrive après la bascule ne remplace pas l'image par défaut (pas de saut brusque).
export function transitionImage(etat: EtatImage, evenement: EvenementImage): EtatImage {
  if (etat !== "chargement") return etat
  return evenement === "charge" ? "chargee" : "defaut"
}

// État initial quand l'élément <img> est déjà terminé avant l'hydratation
// (image en cache) : onLoad / onError ne seront pas rappelés par React.
export function etatImageDejaTerminee(img: {
  complete: boolean
  naturalWidth: number
}): EtatImage | null {
  if (!img.complete) return null
  return img.naturalWidth > 0 ? "chargee" : "defaut"
}
