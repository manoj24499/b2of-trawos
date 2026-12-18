import Link from "next/link";
import { Check, Clock, X } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { registrationParent } from "@/lib/parent/guard";
import { istClock, registeredChildren, todayInfo } from "@/lib/parent/attendance";
import { InnerShell } from "@/components/parent/ui";

const DAY_MS = 86_400_000;
const short = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export default async function Page({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const parent = await registrationParent();
  const info = await todayInfo();
  const children = await registeredChildren(parent.id);
  const { child: id } = await searchParams;
  const child = children.find((c) => c.id === id) ?? children[0];
  if (!info || !child) return <InnerShell title="Attendance"><p className="font-semibold text-muted">No program is running yet.</p></InnerShell>;

  const rows = await prisma.attendanceDay.findMany({ where: { childId: child.id, programId: info.program.id }, include: { collectedBy: { select: { name: true } } }, orderBy: { dayNumber: "desc" } });
  const byDay = new Map(rows.map((r) => [r.dayNumber, r]));
  const dayStatus = (d: number) => {
    const r = byDay.get(d);
    if (r?.checkInAt) return "present" as const;
    if (info.phase === "after" || (info.phase === "during" && d < info.dayNumber)) return "absent" as const;
    if (info.phase === "during" && d === info.dayNumber) return "today" as const;
    return "upcoming" as const;
  };
  const days = Array.from({ length: info.program.dayCount }, (_, i) => i + 1);
  const present = days.filter((d) => dayStatus(d) === "present").length;
  const absent = days.filter((d) => dayStatus(d) === "absent").length;
  const togo = days.length - present - absent;
  const history = rows.filter((r) => r.checkInAt).slice(0, 4);

  return (
    <InnerShell title="Attendance">
      {children.length > 1 && (
        <div className="mb-3.5 flex gap-1.5 rounded-full border border-line bg-white p-1.5">
          {children.map((c) => <Link key={c.id} href={`/parent/attendance?child=${c.id}`} className={`flex min-h-10 flex-1 items-center justify-center rounded-full text-[15px] font-extrabold ${c.id === child.id ? "bg-primary text-white" : "text-muted"}`}>{c.name.split(" ")[0]}</Link>)}
        </div>
      )}
      <div className="flex gap-2.5">
        {[[present, "Present", "bg-mint-tint"], [absent, "Absent", "bg-pink-tint"], [togo, "To go", "bg-sun-tint"]].map(([n, l, bg]) => (
          <div key={l as string} className={`flex-1 rounded-2xl py-2.5 text-center ${bg}`}><p className="text-3xl font-extrabold leading-none">{n as number}</p><p className="mt-1 text-xs font-extrabold">{l as string}</p></div>
        ))}
      </div>
      <div className="mt-3.5 grid grid-cols-5 gap-2">
        {days.map((d) => {
          const s = dayStatus(d);
          const cls = s === "present" ? "bg-mint-tint" : s === "absent" ? "bg-pink-tint" : s === "today" ? "bg-sun-tint" : "border-2 border-dashed border-line text-muted";
          return (
            <div key={d} className={`flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-2xl text-base font-extrabold ${cls}`} title={short(new Date(info.program.startDate.getTime() + (d - 1) * DAY_MS))}>
              {d}{s === "present" ? <Check size={15} strokeWidth={3.6} /> : s === "absent" ? <X size={15} strokeWidth={3.6} /> : s === "today" ? <Clock size={15} strokeWidth={3} /> : null}
            </div>
          );
        })}
      </div>
      <section className="mt-3.5 rounded-3xl border border-line bg-white px-4 py-1" aria-label="Recent days">
        {history.length === 0 && <p className="py-4 text-sm font-semibold text-muted">Check-ins will appear here.</p>}
        {history.map((r, i) => (
          <div key={r.id} className={`flex items-center gap-3 py-3 ${i ? "border-t border-dashed border-line" : ""}`}>
            <span className="w-14 font-extrabold">Day {r.dayNumber}</span>
            <span className="text-sm font-bold leading-snug">In {istClock(r.checkInAt!)} · Out {r.checkOutAt ? istClock(r.checkOutAt) : "–"}<br /><span className="text-muted">{r.collectedBy ? `Collected by ${r.collectedBy.name}` : "Not collected yet"}</span></span>
          </div>
        ))}
      </section>
    </InnerShell>
  );
}
