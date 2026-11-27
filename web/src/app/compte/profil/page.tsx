import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import FormulaireProfil from "./FormulaireProfil"

export const metadata: Metadata = { title: "Mon profil" }
export const dynamic = "force-dynamic"

export default async function Page() {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-marque">Mon profil</h1>
      <p className="mt-2 text-sm">
        Complétez vos informations pour continuer. Courriel : {compte.email}
      </p>
      <FormulaireProfil
        prenom={compte.prenom}
        nom={compte.nom}
        telephone={compte.telephone ?? ""}
      />
    </div>
  )
}
