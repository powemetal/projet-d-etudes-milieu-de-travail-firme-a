import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

const globale = globalThis as unknown as { prisma?: PrismaClient }

// Une seule instance en développement (le rechargement à chaud recréerait des connexions).
export const db =
  globale.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  })

if (process.env.NODE_ENV !== "production") globale.prisma = db
