import type { Metadata } from "next"
import { SignIn } from "@clerk/nextjs"

export const metadata: Metadata = { title: "Connexion" }

export default function Page() {
  return (
    <div className="flex justify-center px-4 py-10">
      <SignIn />
    </div>
  )
}
