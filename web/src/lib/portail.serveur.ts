import type Stripe from "stripe"
import { prisma } from "@/lib/db"
import { stripe } from "@/lib/stripe"

// Repère de la configuration du portail créée par l'application. Changer la
// version pour en créer une nouvelle si les règles du portail changent.
const REPERE = { application: "studio-pirouette", version: "1" }

// RM-06 : le parent peut changer sa carte et consulter ses factures, mais ne
// peut ni annuler ni modifier ses versements (une annulation passe par une
// demande de remboursement validée par l'ADMIN). Exportée pour les tests.
export const PARAMETRES_PORTAIL: Stripe.BillingPortal.ConfigurationCreateParams = {
  name: "Studio Pirouette — gérer ma carte",
  features: {
    payment_method_update: { enabled: true },
    invoice_history: { enabled: true },
    subscription_cancel: { enabled: false },
    subscription_update: { enabled: false },
    customer_update: { enabled: false },
  },
  metadata: REPERE,
}

const globalPourPortail = globalThis as unknown as { configurationPortail?: string }

// Configuration du portail, créée par l'API au premier usage sur le compte
// Stripe : rien à régler à la main dans le Dashboard, et RM-06 est garanti par
// le code (chaque session du portail l'utilise explicitement).
async function obtenirConfigurationPortail(): Promise<string> {
  if (globalPourPortail.configurationPortail) return globalPourPortail.configurationPortail
  const existantes = await stripe().billingPortal.configurations.list({ active: true, limit: 100 })
  const existante = existantes.data.find(
    (c) => c.metadata?.application === REPERE.application && c.metadata?.version === REPERE.version,
  )
  const configuration =
    existante ?? (await stripe().billingPortal.configurations.create(PARAMETRES_PORTAIL))
  globalPourPortail.configurationPortail = configuration.id
  return configuration.id
}

// #72 : session du portail client Stripe « Gérer ma carte » pour un parent qui
// a des versements en cours ou en retard. null s'il n'en a pas.
export async function creerSessionPortail(
  compteId: number,
  adresseRetour: string,
): Promise<string | null> {
  const compte = await prisma.compteUtilisateur.findFirst({
    where: {
      compteId,
      stripeCustomerId: { not: null },
      commandes: { some: { statut: { in: ["EN_COURS_VERSEMENTS", "EN_RETARD"] } } },
    },
    select: { stripeCustomerId: true },
  })
  if (!compte?.stripeCustomerId) return null

  const session = await stripe().billingPortal.sessions.create({
    customer: compte.stripeCustomerId,
    configuration: await obtenirConfigurationPortail(),
    return_url: adresseRetour,
    locale: "fr-CA",
  })
  return session.url
}
