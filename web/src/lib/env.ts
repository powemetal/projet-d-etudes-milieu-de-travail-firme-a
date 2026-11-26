import { z } from "zod"

const schemaEnv = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_UNPOOLED: z.string().min(1),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  // Optionnelles tant que le paiement (US-07) n'est pas implémenté : elles deviendront obligatoires avec US-07.
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
})

export type Env = z.infer<typeof schemaEnv>

// Échoue avec la liste des variables manquantes ou invalides.
export function lireEnv(source: Record<string, string | undefined>): Env {
  const resultat = schemaEnv.safeParse(source)
  if (!resultat.success) {
    const problemes = resultat.error.issues
      .map((i) => `- ${i.path.join(".")} : ${i.message}`)
      .join("\n")
    throw new Error(
      `Variables d'environnement manquantes ou invalides :\n${problemes}\nVoir web/.env.exemple.`,
    )
  }
  return resultat.data
}

export const env = lireEnv(process.env)
