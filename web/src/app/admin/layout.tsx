import type { Metadata } from "next"
import NavAdmin from "@/components/NavAdmin"
import { exigerAdmin } from "@/lib/acces-admin"

export const metadata: Metadata = { title: "Administration" }

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await exigerAdmin()

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 md:grid-cols-[14rem_1fr]">
      <aside>
        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-marque-fonce">
          Administration
        </p>
        <NavAdmin />
      </aside>
      <div>{children}</div>
    </div>
  )
}
