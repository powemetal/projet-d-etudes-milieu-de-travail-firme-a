import { redirect } from "next/navigation"

// Ancienne adresse du profil : conservée pour ne pas casser les liens existants (#61).
export default function Page() {
  redirect("/espace-client/coordonnees")
}
