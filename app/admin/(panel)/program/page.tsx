import { prisma } from "@/lib/prisma";
import { AnnouncementForm, DeviceList, ProgramForm } from "@/components/admin/ProgramForms";
import { Title } from "@/components/admin/ui";
import { todayDateOnlyIST } from "@/lib/istTime";

const when = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });

export default async function Page() {
  const p = await prisma.program.findFirst({ where: { active: true }, orderBy: { startDate: "desc" } });
  const [devices, notices] = await Promise.all([
    prisma.kioskDevice.findMany({ orderBy: { createdAt: "asc" } }),
    p ? prisma.announcement.findMany({ where: { programId: p.id }, orderBy: { publishAt: "desc" }, take: 10 }) : [],
  ]);
  const initial = p ? { name: p.name, startDate: p.startDate.toISOString().slice(0, 10), dayCount: p.dayCount, startTime: p.startTime, endTime: p.endTime } : { name: "Little Scholars Study Camp", startDate: todayDateOnlyIST().toISOString().slice(0, 10), dayCount: 15, startTime: "09:00", endTime: "13:00" };
  return (
    <>
      <Title sub="Dates, hours, announcements and kiosk tablets.">Program</Title>
      <div className="grid grid-cols-2 items-start gap-4">
        <ProgramForm initial={initial} />
        <div className="flex flex-col gap-4">
          <AnnouncementForm items={notices.map((n) => ({ id: n.id, title: n.title, body: n.body, when: when(n.publishAt) }))} />
          <DeviceList devices={devices.map((d) => ({ id: d.id, name: d.name, seen: d.lastSeen ? when(d.lastSeen) : "never" }))} />
        </div>
      </div>
    </>
  );
}
