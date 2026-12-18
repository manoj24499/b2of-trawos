import { prisma } from "@/lib/prisma";

const fmt = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export async function activeProgram() {
  const p = await prisma.program.findFirst({ where: { active: true }, orderBy: { startDate: "desc" } });
  if (!p) return null;
  const end = new Date(p.startDate.getTime() + (p.dayCount - 1) * 86_400_000);
  return {
    ...p,
    dates: `${fmt(p.startDate)} – ${fmt(end)}`,
    hours: `${clock(p.startTime)} – ${clock(p.endTime)}`,
    startLabel: fmt(p.startDate),
    startClock: clock(p.startTime),
    endClock: clock(p.endTime),
  };
}
