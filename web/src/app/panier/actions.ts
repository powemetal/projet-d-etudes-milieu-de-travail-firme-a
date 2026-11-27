"use server"

import { revalidatePath } from "next/cache"
import { exigerRole } from "@/lib/roles.serveur"
import {
  ErreurPanier,
  ajouterInscriptionAuPanier,
  reserverCommande,
  retirerInscriptionDuPanier,
  viderPanierDuCompte,
} from "@/lib/panier.serveur"
import { schemaAjoutPanier, schemaRetraitPanier } from "@/lib/validation/panier"

export type ResultatPanier = { ok: true } | { ok: false; message: string }

export type ResultatCaisse =
  | { ok: true; commandeId: number }
  | { ok: false; message: string }

const MESSAGE_DONNEES_INVALIDES = "Données invalides."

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
  const compte = await exigerRole("PARENT")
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
  const compte = await exigerRole("PARENT")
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

export async function viderPanier(): Promise<ResultatPanier> {
  const compte = await exigerRole("PARENT")
  await viderPanierDuCompte(compte.compteId)
  rafraichir()
  return { ok: true }
}

// Réserve les places (#65). La création de la session Stripe s'ajoutera ici (#66).
export async function passerALaCaisse(): Promise<ResultatCaisse> {
  const compte = await exigerRole("PARENT")
  try {
    const { commandeId } = await reserverCommande(compte.compteId)
    rafraichir()
    return { ok: true, commandeId }
  } catch (erreur) {
    return versEchec(erreur)
  }
}
