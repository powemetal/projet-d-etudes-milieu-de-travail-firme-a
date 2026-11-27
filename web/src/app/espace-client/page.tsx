import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { SignOutButton } from "@clerk/nextjs"
import { obtenirCompteCourant } from "@/lib/compte.serveur"

export const metadata: Metadata = { title: "Mon espace client" }
export const dynamic = "force-dynamic"

const classeBouton =
  "rounded-[var(--rayon-bouton)] bg-SP5 px-6 py-3 font-extrabold italic text-SP3 transition-colors hover:text-SP4"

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
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texte-titre-1 text-SP1">Mon espace client</h1>

      <section
        aria-labelledby="titre-detenteur"
        className="mt-6 rounded-[var(--rayon-carte)] bg-SP1 p-6 text-SP3 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h2 id="titre-detenteur" className="texte-titre-2 text-SP4">
            Détenteur du compte
          </h2>
          <Link href="/espace-client/coordonnees" className={classeBouton}>
            Mettre à jour
          </Link>
        </div>
        <dl className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          {coordonnees.map((c) => (
            <div key={c.libelle} className="contents">
              <dt className="font-extrabold">{c.libelle}</dt>
              <dd>{c.valeur || "Non renseigné"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="titre-enfants" className="mt-8">
        <h2 id="titre-enfants" className="texte-titre-2 text-SP1">
          Mes enfants
        </h2>
        {/* Lot 03 : cartes élèves (#62) */}
        <p className="mt-2">La gestion des profils de vos enfants arrive bientôt.</p>
      </section>

      <div className="mt-8">
        <SignOutButton redirectUrl="/">
          <button
            type="button"
            className="rounded-[var(--rayon-bouton)] border-2 border-SP5 px-6 py-3 font-extrabold italic text-SP5 transition-colors hover:bg-SP5 hover:text-SP3"
          >
            Déconnexion
          </button>
        </SignOutButton>
      </div>
    </div>
  )
}
