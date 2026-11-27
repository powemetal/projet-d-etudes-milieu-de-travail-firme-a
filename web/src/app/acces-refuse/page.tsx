import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Accès refusé" }

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-marque">Accès refusé</h1>
      <p className="mt-2">Vous n&apos;avez pas les droits nécessaires pour consulter cette page.</p>
      <Link href="/" className="mt-4 inline-block text-marque underline">
        Retour à l&apos;accueil
      </Link>
    </div>
  )
}
