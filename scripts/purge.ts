import "dotenv/config";
import { prisma } from "../lib/prisma";

// Housekeeping, safe to run daily (cron): drops expired one-time codes and old rate-limit counters.
(async () => {
  const day = new Date(Date.now() - 24 * 3600_000);
  const otp = await prisma.otpCode.deleteMany({ where: { OR: [{ expiresAt: { lt: day } }, { usedAt: { lt: day } }] } });
  const rl = await prisma.rateLimitBucket.deleteMany({ where: { resetAt: { lt: day } } });
  console.log(`purged ${otp.count} codes, ${rl.count} rate-limit rows`);
  await prisma.$disconnect();
})();
