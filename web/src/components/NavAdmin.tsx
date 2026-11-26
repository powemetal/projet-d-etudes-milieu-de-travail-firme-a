"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const liens = [
  { href: "/admin", libelle: "Tableau de bord", exact: true },
  { href: "/admin/cours", libelle: "Cours" },
  { href: "/admin/salles", libelle: "Salles" },
  { href: "/admin/professeurs", libelle: "Professeurs" },
  { href: "/admin/remboursements", libelle: "Remboursements" },
  { href: "/admin/rapports", libelle: "Rapports" },
]

export default function NavAdmin() {
  const chemin = usePathname()

  return (
    <nav
      aria-label="Navigation administration"
      className="flex flex-wrap gap-2 md:flex-col"
    >
      {liens.map((lien) => {
        const actif = lien.exact
          ? chemin === lien.href
          : chemin.startsWith(lien.href)
        return (
          <Link
            key={lien.href}
            href={lien.href}
            aria-current={actif ? "page" : undefined}
            className={`rounded px-3 py-2 text-sm font-medium ${
              actif
                ? "bg-marque text-white"
                : "text-marque-fonce hover:bg-accent"
            }`}
          >
            {lien.libelle}
          </Link>
        )
      })}
    </nav>
  )
}
