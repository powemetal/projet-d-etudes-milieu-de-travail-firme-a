import type { Metadata } from "next"
import { exigerAdmin } from "@/lib/acces-admin"

export const metadata: Metadata = { title: "Administration" }

// Le menu latéral (NavAdmin) est retiré pour la démo du 30 novembre :
// l'entrée de l'espace admin est /admin/cours (maquette GestionCoursAdmin.png).
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await exigerAdmin()

  return <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">{children}</div>
}
