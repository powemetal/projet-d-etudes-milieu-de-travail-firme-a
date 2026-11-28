import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

const globalPourPrisma = globalThis as unknown as { prisma?: PrismaClient }

// Instance unique, réutilisée entre les rechargements à chaud en développement.
export const prisma =
  globalPourPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  })

if (process.env.NODE_ENV !== "production") {
  globalPourPrisma.prisma = prisma
}
