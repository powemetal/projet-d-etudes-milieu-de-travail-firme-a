"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"
import { adresseRecu } from "@/lib/commande.serveur"
import { creerSessionPortail } from "@/lib/portail.serveur"
import { exigerRole } from "@/lib/roles.serveur"

const schemaPaiement = z.coerce.number().int().positive()

// #74 : ouvre le reçu Stripe d'un paiement du compte connecté. L'adresse est
// demandée à Stripe au moment du clic (rien n'est conservé chez nous).
export async function ouvrirRecu(paiementId: number): Promise<void> {
  const compte = await exigerRole("PARENT")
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
  const compte = await exigerRole("PARENT")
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
