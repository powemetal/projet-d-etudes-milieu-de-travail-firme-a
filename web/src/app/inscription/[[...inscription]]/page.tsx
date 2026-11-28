import type { Metadata } from "next"
import { SignUp } from "@clerk/nextjs"

export const metadata: Metadata = { title: "Inscription" }

export default function Page() {
  return (
    <div className="flex justify-center px-4 py-10">
      <SignUp />
    </div>
  )
}
