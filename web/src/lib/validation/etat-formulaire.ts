import type { ZodError } from "zod"
import { z } from "zod"

export type EtatFormulaire = {
  erreurs?: Record<string, string[] | undefined>
  message?: string
}

export function erreursDe(erreur: ZodError): EtatFormulaire {
  return { erreurs: z.flattenError(erreur).fieldErrors }
}
