import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import FormulaireProfil from "./FormulaireProfil"

export const metadata: Metadata = { title: "Mes coordonnées" }
export const dynamic = "force-dynamic"

export default async function Page() {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <FormulaireProfil
        prenom={compte.prenom}
        nom={compte.nom}
        telephone={compte.telephone ?? ""}
        email={compte.email}
        contactUrgenceNom={compte.contactUrgenceNom ?? ""}
        contactUrgenceTelephone={compte.contactUrgenceTelephone ?? ""}
        contactUrgenceLien={compte.contactUrgenceLien ?? ""}
      />
    </div>
  )
}
