import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  await prisma.program.upsert({
    where: { id: "seed-program" },
    update: {},
    create: { id: "seed-program", name: "Little Scholars Study Camp", startDate: new Date("2027-01-04"), dayCount: 15 },
  });
}
main().finally(() => prisma.$disconnect());
