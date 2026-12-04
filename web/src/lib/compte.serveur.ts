import { auth, currentUser } from "@clerk/nextjs/server"
import { prisma } from "@/lib/db"
import type { NomRole } from "@/generated/prisma/enums"

export type CompteCourant = {
  compteId: number
  clerkId: string
  prenom: string
  nom: string
  email: string
  telephone: string | null
  contactUrgenceNom: string | null
  contactUrgenceTelephone: string | null
  contactUrgenceLien: string | null
  roles: NomRole[]
}

const inclusion = { roles: { include: { role: true } } } as const

function versCompte(c: {
  compteId: number
  clerkId: string
  prenom: string
  nom: string
  email: string
  telephone: string | null
  contactUrgenceNom: string | null
  contactUrgenceTelephone: string | null
  contactUrgenceLien: string | null
  roles: { role: { nom: NomRole } }[]
}): CompteCourant {
  return {
    compteId: c.compteId,
    clerkId: c.clerkId,
    prenom: c.prenom,
    nom: c.nom,
    email: c.email,
    telephone: c.telephone,
    contactUrgenceNom: c.contactUrgenceNom,
    contactUrgenceTelephone: c.contactUrgenceTelephone,
    contactUrgenceLien: c.contactUrgenceLien,
    roles: c.roles.map((r) => r.role.nom),
  }
}

// Retourne le compte de l'utilisateur connecté et ses rôles, ou null s'il n'est pas connecté.
// Crée le compte (rôle PARENT) à la première connexion.
export async function obtenirCompteCourant(): Promise<CompteCourant | null> {
  const { userId } = await auth()
  if (!userId) return null

  const existant = await prisma.compteUtilisateur.findUnique({
    where: { clerkId: userId },
    include: inclusion,
  })
  // US-16 : un compte anonymisé n'est plus utilisable, même si l'utilisateur
  // Clerk existe encore (suppression échouée). Il n'est surtout pas recréé.
  if (existant) return existant.anonymiseLe ? null : versCompte(existant)

  const utilisateur = await currentUser()
  if (!utilisateur) return null
  const email = utilisateur.primaryEmailAddress?.emailAddress
  if (!email) return null

  const role = await prisma.role.upsert({
    where: { nom: "PARENT" },
    update: {},
    create: { nom: "PARENT" },
  })
  try {
    const cree = await prisma.compteUtilisateur.create({
      data: {
        clerkId: userId,
        prenom: utilisateur.firstName ?? "",
        nom: utilisateur.lastName ?? "",
        email,
        roles: { create: { roleId: role.roleId } },
      },
      include: inclusion,
    })
    return versCompte(cree)
  } catch {
    // Création concurrente : le compte existe maintenant.
    const maintenant = await prisma.compteUtilisateur.findUnique({
      where: { clerkId: userId },
      include: inclusion,
    })
    return maintenant && !maintenant.anonymiseLe ? versCompte(maintenant) : null
  }
}
