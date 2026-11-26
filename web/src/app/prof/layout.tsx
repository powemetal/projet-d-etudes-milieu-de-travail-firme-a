import { exigerRole } from "@/lib/roles.serveur"

export const dynamic = "force-dynamic"

export default async function ProfLayout({ children }: LayoutProps<"/prof">) {
  await exigerRole("PROFESSEUR")
  return <>{children}</>
}
