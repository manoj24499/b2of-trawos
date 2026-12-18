import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  // `prisma generate` (run on install, e.g. on Vercel) does not connect, so it must not need a real URL.
  // Migrations and the app do need the real DATABASE_URL and will fail clearly if it is wrong.
  datasource: { url: process.env.DATABASE_URL ?? "postgresql://placeholder:placeholder@localhost:5432/placeholder" },
  migrations: { seed: "tsx prisma/seed.ts" },
});
