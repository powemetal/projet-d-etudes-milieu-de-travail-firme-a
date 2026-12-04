import { prisma } from "@/lib/db"
import { delaiDeGraceDepasse, joursDeRetard } from "@/lib/retards"

export type CommandeEnRetard = {
  commandeId: number
  numero: string
  parent: { prenom: string; nom: string; email: string }
  montantDuCents: number
  enRetardDepuis: Date
  jours: number
  delaiDeGraceDepasse: boolean
}

// #71 : commandes en versements dont un prélèvement a échoué (EN_RETARD), du
// plus ancien retard au plus récent. Réservé à l'ADMIN (tableau de bord) : le
// nom et le courriel du parent servent à le contacter.
export async function listerCommandesEnRetard(maintenant = new Date()): Promise<CommandeEnRetard[]> {
  const commandes = await prisma.commande.findMany({
    where: { statut: "EN_RETARD" },
    select: {
      commandeId: true,
      numero: true,
      compte: { select: { prenom: true, nom: true, email: true } },
      paiements: {
        where: { statut: "ECHOUE" },
        orderBy: { dateEcheance: "asc" },
        select: { montantCents: true, dateEcheance: true },
      },
    },
  })
  return commandes
    .filter((c) => c.paiements.length > 0)
    .map((c) => {
      const debut = c.paiements[0].dateEcheance
      return {
        commandeId: c.commandeId,
        numero: c.numero,
        parent: c.compte,
        montantDuCents: c.paiements.reduce((a, p) => a + p.montantCents, 0),
        enRetardDepuis: debut,
        jours: joursDeRetard(debut, maintenant),
        delaiDeGraceDepasse: delaiDeGraceDepasse(debut, maintenant),
      }
    })
    .sort((a, b) => a.enRetardDepuis.getTime() - b.enRetardDepuis.getTime())
}
