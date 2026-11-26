import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts"
  },
  datasource: {
    // Valeur vide tolérée pour que `prisma generate` (postinstall) marche avant la création du .env\n    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
});
