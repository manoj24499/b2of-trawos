import "dotenv/config";
import { prisma } from "../lib/prisma";

async function main() {
  await prisma.program.upsert({
    where: { id: "seed-program" },
    update: {},
    create: { id: "seed-program", name: "Little Scholars Study Camp", startDate: new Date("2027-01-04"), dayCount: 15 },
  });
}
async function seedNotice() {
  await prisma.announcement.upsert({
    where: { id: "seed-notice" }, update: {},
    create: { id: "seed-notice", programId: "seed-program", title: "Tomorrow: art day!", body: "Bring a water bottle and an old T-shirt." },
  });
}
main().then(seedNotice).finally(() => prisma.$disconnect());
