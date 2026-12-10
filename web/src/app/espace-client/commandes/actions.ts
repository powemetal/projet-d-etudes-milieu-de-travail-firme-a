"use server"

import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { formaterMontant } from "@/lib/catalogue"
import { adresseRecu } from "@/lib/commande.serveur"
import { demanderAnnulationVersements, demanderRemboursement } from "@/lib/demande-remboursement.serveur"
import { creerSessionPortail } from "@/lib/portail.serveur"
import { exigerClient } from "@/lib/roles.serveur"

const schemaPaiement = z.coerce.number().int().positive()

// #74 : ouvre le reçu Stripe d'un paiement du compte connecté. L'adresse est
// demandée à Stripe au moment du clic (rien n'est conservé chez nous).
export async function ouvrirRecu(paiementId: number): Promise<void> {
  const compte = await exigerClient()
  const id = schemaPaiement.safeParse(paiementId)
  if (!id.success) redirect("/espace-client/commandes?recu=indisponible")

  let adresse: string | null = null
  try {
    adresse = await adresseRecu(compte.compteId, id.data)
  } catch (erreur) {
    console.error("Lecture du reçu Stripe impossible", erreur)
  }
  redirect(adresse ?? "/espace-client/commandes?recu=indisponible")
}

// #72 : ouvre le portail client Stripe « Gérer ma carte » (changer de carte,
// sans pouvoir annuler les versements, RM-06), puis revient sur cette page.
export async function gererCarte(): Promise<void> {
  const compte = await exigerClient()
  const origine = z.url().safeParse((await headers()).get("origin"))

  let adresse: string | null = null
  if (origine.success) {
    try {
      adresse = await creerSessionPortail(compte.compteId, `${origine.data}/espace-client/commandes`)
    } catch (erreur) {
      console.error("Création de la session du portail Stripe impossible", erreur)
    }
  }
  redirect(adresse ?? "/espace-client/commandes?portail=indisponible")
}

export type EtatDemandeRemboursement = { erreur?: string; succes?: string }

// #146 (RM-06) : demande d'annulation des versements restants d'une commande
// du compte connecté. Rien n'est annulé avant l'approbation d'un ADMIN.
export async function soumettreDemandeAnnulation(
  _etat: EtatDemandeRemboursement,
  formulaire: FormData,
): Promise<EtatDemandeRemboursement> {
  const compte = await exigerClient()
  try {
    const r = await demanderAnnulationVersements(compte.compteId, {
      commandeId: formulaire.get("commandeId"),
      motif: formulaire.get("motif"),
    })
    if (!r.ok) return { erreur: r.message }
    revalidatePath("/espace-client/commandes")
    return {
      succes: `Demande envoyée. Remboursement estimé : ${formaterMontant(r.montantCents)}. Vos versements continuent jusqu'au traitement de la demande.`,
    }
  } catch (erreur) {
    console.error("Enregistrement de la demande d'annulation impossible", erreur)
    return { erreur: "La demande n'a pas pu être enregistrée. Réessayez dans un instant." }
  }
}

// US-11 (#76) : demande de remboursement d'une inscription du compte connecté.
// Le montant est recalculé côté serveur (RM-07, RM-09).
export async function soumettreDemandeRemboursement(
  _etat: EtatDemandeRemboursement,
  formulaire: FormData,
): Promise<EtatDemandeRemboursement> {
  const compte = await exigerClient()
  try {
    const r = await demanderRemboursement(compte.compteId, {
      inscriptionId: formulaire.get("inscriptionId"),
      motif: formulaire.get("motif"),
    })
    if (!r.ok) return { erreur: r.message }
    revalidatePath("/espace-client/commandes")
    return { succes: `Demande envoyée. Montant estimé : ${formaterMontant(r.montantCents)}.` }
  } catch (erreur) {
    console.error("Enregistrement de la demande de remboursement impossible", erreur)
    return { erreur: "La demande n'a pas pu être enregistrée. Réessayez dans un instant." }
  }
}
