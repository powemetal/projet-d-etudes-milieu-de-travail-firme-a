import type { Metadata } from "next"
import Link from "next/link"
import { exigerAdmin } from "@/lib/acces-admin"
import { DELAI_GRACE_JOURS } from "@/lib/retards"
import { listerCommandesEnRetard } from "@/lib/retards.serveur"
import MenuAdmin from "./MenuAdmin"

export const metadata: Metadata = { title: "Administration" }

// L'en-tête mène à /admin/cours (maquette GestionCoursAdmin.png); le menu
// (#144) donne accès aux autres pages admin.
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await exigerAdmin()
  // #71, RM-05 : l'admin entre par /admin/cours; l'alerte est donc affichée sur
  // toutes les pages admin, avec un lien vers la liste du tableau de bord.
  const horsGrace = (await listerCommandesEnRetard()).filter((r) => r.delaiDeGraceDepasse).length

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <MenuAdmin />
      {horsGrace > 0 && (
        <p role="alert" className="mb-8 rounded-[var(--rayon-carte)] border-2 border-red-700 bg-white px-6 py-4 texte-corps-taille font-bold text-red-700">
          {horsGrace === 1
            ? `1 commande est en retard de paiement depuis plus de ${DELAI_GRACE_JOURS} jours.`
            : `${horsGrace} commandes sont en retard de paiement depuis plus de ${DELAI_GRACE_JOURS} jours.`}{" "}
          <Link href="/admin#retards" className="underline">
            Voir les commandes en retard
          </Link>
        </p>
      )}
      {children}
    </div>
  )
}
