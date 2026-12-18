import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { registrationParent } from "@/lib/parent/guard";
import { istClock, todayInfo } from "@/lib/parent/attendance";
import ActionDone from "@/components/parent/ActionDone";

export default async function Page({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const parent = await registrationParent();
  const info = await todayInfo();
  const { child: id } = await searchParams;
  if (!info || !id) redirect("/parent");
  const row = await prisma.attendanceDay.findFirst({ where: { childId: id, date: info.today, child: { parentId: parent.id } }, include: { child: { select: { name: true } } } });
  if (!row?.checkInAt) redirect("/parent");
  return <ActionDone tone="in" title={`${row.child.name.split(" ")[0]} is checked in!`} subtitle="Have a wonderful day of learning."
    rows={[["Checked in at", istClock(row.checkInAt)], ["Day", `${row.dayNumber} of ${info.program.dayCount}`], ["Pickup from", info.program.endClock]]} />;
}
