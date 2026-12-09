"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

// #144 : menu de l'espace admin. NavAdmin (components/) avait été retiré pour la
// démo du 30 novembre et garde les anciennes couleurs : ce menu reprend les
// boutons du thème (classeBoutonClair, élément actif en SP5 comme la liste des
// élèves de ListeCoursGestion). Rapports est exclu tant que la page est vide.
const liens = [
  { href: "/admin", libelle: "Tableau de bord", exact: true },
  { href: "/admin/cours", libelle: "Cours" },
  { href: "/admin/salles", libelle: "Salles" },
  { href: "/admin/professeurs", libelle: "Professeurs" },
  { href: "/admin/remboursements", libelle: "Remboursements" },
]

export default function MenuAdmin() {
  const chemin = usePathname()

  return (
    <nav aria-label="Menu administration" className="mb-10">
      <ul className="flex flex-wrap gap-3 sm:gap-4">
        {liens.map((lien) => {
          const actif = lien.exact
            ? chemin === lien.href
            : chemin === lien.href || chemin.startsWith(`${lien.href}/`)
          return (
            <li key={lien.href}>
              <Link
                href={lien.href}
                aria-current={actif ? "page" : undefined}
                className={`block rounded-[var(--rayon-bouton)] px-5 py-3 texte-corps-taille font-extrabold italic transition-colors ${
                  actif ? "bg-SP5 text-SP3" : "bg-SP3 text-SP1 hover:text-SP2"
                }`}
              >
                {lien.libelle}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
