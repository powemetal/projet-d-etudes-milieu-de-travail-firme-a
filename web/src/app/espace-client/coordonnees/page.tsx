import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { obtenirCompteCourant } from "@/lib/compte.serveur"
import FormulaireProfil from "./FormulaireProfil"

export const metadata: Metadata = { title: "Mes coordonnées" }
export const dynamic = "force-dynamic"

export default async function Page() {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <Link href="/espace-client" className="text-sm hover:text-marque">
        ← Retour à mon espace client
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-marque">Mes coordonnées</h1>
      <p className="mt-2 text-sm">Courriel : {compte.email}</p>
      <FormulaireProfil
        prenom={compte.prenom}
        nom={compte.nom}
        telephone={compte.telephone ?? ""}
      />
    </div>
  )
}
