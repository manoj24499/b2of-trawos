import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";

async function main() {
  await prisma.program.upsert({
    where: { id: "seed-program" },
    update: {},
    create: { id: "seed-program", name: "Little Scholars Study Camp", startDate: new Date("2027-01-04"), dayCount: 15 },
  });
}
async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase(), password = process.env.ADMIN_PASSWORD;
  if (!email || !password) { console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set: skipping admin user"); return; }
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.adminUser.upsert({ where: { email }, update: { passwordHash }, create: { email, name: process.env.ADMIN_NAME || "Program admin", passwordHash } });
}

async function seedNotice() {
  await prisma.announcement.upsert({
    where: { id: "seed-notice" }, update: {},
    create: { id: "seed-notice", programId: "seed-program", title: "Tomorrow: art day!", body: "Bring a water bottle and an old T-shirt." },
  });
}
main().then(seedNotice).then(seedAdmin).finally(() => prisma.$disconnect());
