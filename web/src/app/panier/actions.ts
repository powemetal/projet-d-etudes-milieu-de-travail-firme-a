"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { z } from "zod"
import { exigerClient } from "@/lib/roles.serveur"
import {
  ErreurPanier,
  ajouterInscriptionAuPanier,
  reserverCommande,
  retirerInscriptionDuPanier,
  viderPanierDuCompte,
} from "@/lib/panier.serveur"
import {
  adresseReprisePaiement,
  creerSessionPaiement,
  defaireReservation,
} from "@/lib/paiement.serveur"
import { schemaAjoutPanier, schemaCaisse, schemaRetraitPanier } from "@/lib/validation/panier"

export type ResultatPanier = { ok: true } | { ok: false; message: string }

// url : page de paiement Stripe Checkout vers laquelle rediriger le navigateur.
export type ResultatCaisse = { ok: true; url: string } | { ok: false; message: string }

const MESSAGE_DONNEES_INVALIDES = "Données invalides."
const MESSAGE_PAIEMENT_INDISPONIBLE =
  "Le paiement en ligne est momentanément indisponible. Réessayez dans un instant."
const MESSAGE_SESSION_TERMINEE =
  "Cette session de paiement n'est plus disponible. Votre panier a été mis à jour."

// Adresse du site, pour les retours de Stripe. L'en-tête Origin accompagne
// toujours l'appel d'une server action (Next.js le vérifie).
async function lireOrigine(): Promise<string> {
  const origine = z.url().safeParse((await headers()).get("origin"))
  if (!origine.success) throw new Error("En-tête Origin absent ou invalide.")
  return origine.data
}

// Convertit une erreur métier en message pour le parent; relance les autres.
function versEchec(erreur: unknown): { ok: false; message: string } {
  if (erreur instanceof ErreurPanier) return { ok: false, message: erreur.message }
  throw erreur
}

function rafraichir() {
  revalidatePath("/panier")
  revalidatePath("/cours")
}

export async function ajouterAuPanier(
  eleveId: number,
  coursId: number,
): Promise<ResultatPanier> {
  const compte = await exigerClient()
  const r = schemaAjoutPanier.safeParse({ eleveId, coursId })
  if (!r.success) return { ok: false, message: MESSAGE_DONNEES_INVALIDES }

  try {
    await ajouterInscriptionAuPanier(compte.compteId, r.data.eleveId, r.data.coursId)
  } catch (erreur) {
    return versEchec(erreur)
  }
  rafraichir()
  return { ok: true }
}

export async function retirerDuPanier(inscriptionId: number): Promise<ResultatPanier> {
  const compte = await exigerClient()
  const r = schemaRetraitPanier.safeParse({ inscriptionId })
  if (!r.success) return { ok: false, message: MESSAGE_DONNEES_INVALIDES }

  try {
    await retirerInscriptionDuPanier(compte.compteId, r.data.inscriptionId)
  } catch (erreur) {
    return versEchec(erreur)
  }
  rafraichir()
  return { ok: true }
}

// Vide le panier du compte connecté (#153). Aucune donnée du navigateur :
// le compte vient de la session.
export async function viderPanier(): Promise<ResultatPanier> {
  const compte = await exigerClient()
  await viderPanierDuCompte(compte.compteId)
  rafraichir()
  return { ok: true }
}

// Réserve les places (#65, RM-01, RM-02) avec le mode de paiement choisi
// (#69, RM-04), puis crée la session Stripe Checkout (#66, #70). Si Stripe
// échoue, la réservation est défaite.
export async function passerALaCaisse(modePaiement: unknown): Promise<ResultatCaisse> {
  const compte = await exigerClient()
  const r = schemaCaisse.safeParse({ modePaiement })
  if (!r.success) return { ok: false, message: MESSAGE_DONNEES_INVALIDES }
  const origine = await lireOrigine()

  let commandeId: number
  try {
    ;({ commandeId } = await reserverCommande(compte.compteId, r.data.modePaiement))
  } catch (erreur) {
    return versEchec(erreur)
  }

  try {
    const url = await creerSessionPaiement(compte, commandeId, origine)
    rafraichir()
    return { ok: true, url }
  } catch (erreur) {
    console.error("Création de la session Stripe impossible", erreur)
    await defaireReservation(compte.compteId, commandeId)
    rafraichir()
    return { ok: false, message: MESSAGE_PAIEMENT_INDISPONIBLE }
  }
}

// Reprend le paiement d'une commande en attente (carte refusée, retour depuis Stripe).
export async function reprendrePaiement(): Promise<ResultatCaisse> {
  const compte = await exigerClient()
  try {
    const url = await adresseReprisePaiement(compte.compteId)
    if (url) return { ok: true, url }
  } catch (erreur) {
    console.error("Lecture de la session Stripe impossible", erreur)
    return { ok: false, message: MESSAGE_PAIEMENT_INDISPONIBLE }
  }
  rafraichir()
  return { ok: false, message: MESSAGE_SESSION_TERMINEE }
}
