"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { exigerAdmin } from "@/lib/acces-admin"
import {
  approuverDemande,
  refuserDemande,
  type ResultatTraitement,
} from "@/lib/remboursement-admin.serveur"

const schemaDemandeId = z.coerce.number().int().positive()

// US-12 (#77) : rôle ADMIN vérifié dans chaque action (RM-10, critère 3 de #51),
// pas seulement dans la page. L'état précédent passé par useActionState n'est pas utilisé.
export async function approuver(
  demandeId: number,
): Promise<ResultatTraitement> {
  await exigerAdmin()
  const id = schemaDemandeId.safeParse(demandeId)
  if (!id.success) return { ok: false, message: "Demande invalide." }
  const resultat = await approuverDemande(id.data)
  revalidatePath("/admin/remboursements")
  return resultat
}

export async function refuser(
  demandeId: number,
): Promise<ResultatTraitement> {
  await exigerAdmin()
  const id = schemaDemandeId.safeParse(demandeId)
  if (!id.success) return { ok: false, message: "Demande invalide." }
  const resultat = await refuserDemande(id.data)
  revalidatePath("/admin/remboursements")
  return resultat
}
