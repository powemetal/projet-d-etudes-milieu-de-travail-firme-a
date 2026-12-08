import { z } from "zod"

// Mode d'une clé d'après son préfixe : test (pk_test_, sk_test_) ou réel (pk_live_, sk_live_).
function modeDe(cle: string): "test" | "live" | null {
  const m = /^(?:pk|sk)_(test|live)_/.exec(cle)
  return m ? (m[1] as "test" | "live") : null
}

const schemaEnv = z
  .object({
    DATABASE_URL: z.string().min(1),
    DATABASE_URL_UNPOOLED: z.string().min(1),
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
    CLERK_SECRET_KEY: z.string().min(1),
    // #143 : test (sk_test_) ou réel (sk_live_), pour la mise en production.
    // Avant (#66), seule une clé de test était acceptée.
    STRIPE_SECRET_KEY: z
      .string()
      .regex(/^sk_(test|live)_/, "doit être une clé secrète Stripe (sk_test_… ou sk_live_…)"),
    STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  })
  // #143 : la clé publique et la clé secrète de Clerk doivent être du même mode.
  // Une paire mélangée (test et réel) est refusée au démarrage. Stripe n'a pas de
  // clé publique ici : le paiement passe par Checkout hébergé.
  .superRefine((e, ctx) => {
    const publique = modeDe(e.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)
    const secrete = modeDe(e.CLERK_SECRET_KEY)
    if (publique && secrete && publique !== secrete) {
      ctx.addIssue({
        code: "custom",
        path: ["CLERK_SECRET_KEY"],
        message: `mode ${secrete} alors que NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY est en mode ${publique} (les deux clés doivent être du même mode)`,
      })
    }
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
