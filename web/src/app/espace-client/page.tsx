import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { obtenirCompteCourant } from "@/lib/compte.serveur"

export const metadata: Metadata = { title: "Mon espace client" }
export const dynamic = "force-dynamic"

export default async function Page() {
  const compte = await obtenirCompteCourant()
  if (!compte) redirect("/connexion")

  const coordonnees = [
    { libelle: "Prénom", valeur: compte.prenom },
    { libelle: "Nom", valeur: compte.nom },
    { libelle: "Courriel", valeur: compte.email },
    { libelle: "Téléphone", valeur: compte.telephone },
  ]

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-marque">Mon espace client</h1>

      <section
        aria-labelledby="titre-detenteur"
        className="mt-6 rounded-lg bg-accent p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 id="titre-detenteur" className="text-lg font-bold text-marque-fonce">
            Détenteur du compte
          </h2>
          <Link
            href="/espace-client/coordonnees"
            className="rounded bg-marque px-4 py-2 text-sm text-white hover:bg-marque-fonce"
          >
            Mettre à jour
          </Link>
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          {coordonnees.map((c) => (
            <div key={c.libelle} className="contents">
              <dt className="font-medium">{c.libelle}</dt>
              <dd>{c.valeur || "Non renseigné"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="titre-enfants" className="mt-8">
        <h2 id="titre-enfants" className="text-lg font-bold text-marque-fonce">
          Mes enfants
        </h2>
        {/* Lot 03 : cartes élèves (#62) */}
        <p className="mt-2">La gestion des profils de vos enfants arrive bientôt.</p>
      </section>
    </div>
  )
}
