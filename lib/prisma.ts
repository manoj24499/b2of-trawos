// Adapted from checkin-app/lib/prisma.ts (not shared): same pg adapter and
// per-process pool, with the omit list changed to this project's photo columns.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function createPrismaClient() {
  const max = Number.parseInt(process.env.DB_POOL_MAX ?? "", 10) || 5;
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_POOL_URL || process.env.DATABASE_URL!,
    max,
    idleTimeoutMillis: 10_000,
  });
  return new PrismaClient({
    adapter,
    // Photos are large blobs: only fetched by their dedicated routes.
    omit: {
      child: { photo: true },
      attendanceDay: { checkInPhoto: true },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};
export const prisma = globalForPrisma.prisma ?? createPrismaClient();
globalForPrisma.prisma = prisma;
