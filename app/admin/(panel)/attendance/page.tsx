import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { statusOf, todayInfo } from "@/lib/parent/attendance";
import CorrectButton from "@/components/admin/CorrectButton";
import { btnGhost, card, fmtClock, iso, StatusChip, Title } from "@/components/admin/ui";

const DAY = 86_400_000;

export default async function Page({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const info = await todayInfo();
  if (!info) return <Title sub="Create the program first.">Attendance</Title>;
  const last = new Date(info.program.startDate.getTime() + (info.program.dayCount - 1) * DAY);
  let date = info.phase === "during" ? info.today : info.phase === "before" ? info.program.startDate : last;
  const q = (await searchParams).date;
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) { const d = new Date(`${q}T00:00:00Z`); if (d >= info.program.startDate && d <= last) date = d; }
  const dayNo = Math.round((date.getTime() - info.program.startDate.getTime()) / DAY) + 1;
  const [children, rows] = await Promise.all([
    prisma.child.findMany({ where: { consentAt: { not: null } }, include: { parent: true }, orderBy: { name: "asc" } }),
    prisma.attendanceDay.findMany({ where: { date }, include: { collectedBy: true } }),
  ]);
  const byChild = new Map(rows.map((r) => [r.childId, r]));
  const prev = date > info.program.startDate ? iso(new Date(date.getTime() - DAY)) : null, next = date < last ? iso(new Date(date.getTime() + DAY)) : null;
  const canCorrect = date.getTime() <= info.today.getTime();
  const nav = "flex size-11 items-center justify-center rounded-full border-2 border-line bg-white";
  return (
    <>
      <Title sub={`Day ${dayNo} of ${info.program.dayCount}`} right={<a href={`/api/admin/export/attendance?date=${iso(date)}`} className={btnGhost}><Download size={18} />Export day</a>}>Daily attendance</Title>
      <div className="mb-4 flex items-center gap-3">
        {prev ? <Link aria-label="Previous day" href={`?date=${prev}`} className={nav}><ChevronLeft size={20} /></Link> : <span className={`${nav} opacity-30`}><ChevronLeft size={20} /></span>}
        <span className="min-w-56 text-center text-lg font-extrabold">{date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</span>
        {next ? <Link aria-label="Next day" href={`?date=${next}`} className={nav}><ChevronRight size={20} /></Link> : <span className={`${nav} opacity-30`}><ChevronRight size={20} /></span>}
      </div>
      <div className={`${card} !p-0 overflow-hidden`}>
        <table className="w-full text-left text-[15px]">
          <thead className="bg-background text-sm text-muted"><tr>{["Photo", "Child", "Status", "Check-in", "Check-out", "Collected by", "Pickup code", ""].map((h) => <th key={h} className="px-4 py-3 font-extrabold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {children.map((c) => {
              const r = byChild.get(c.id), s = statusOf(r);
              return (
                <tr key={c.id}>
                  <td className="px-4 py-2">{r?.checkInAt && r.checkInSource !== "ADMIN" ? <a href={`/api/admin/photo/checkin/${r.id}`} target="_blank" rel="noreferrer" aria-label={`Check-in photo of ${c.name}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/api/admin/photo/checkin/${r.id}`} alt="" loading="lazy" className="size-11 rounded-xl object-cover" /></a> : <span className="block size-11 rounded-xl bg-background" />}</td>
                  <td className="px-4 py-3 font-extrabold"><Link href={`/admin/children/${c.id}`}>{c.name}</Link>{c.allergies.length > 0 && <span className="ml-2 rounded-full bg-pink-tint px-2 py-0.5 text-xs font-extrabold text-pink-dark">Allergy</span>}</td>
                  <td className="px-4 py-3"><StatusChip status={s} /></td>
                  <td className="px-4 py-3 font-semibold">{fmtClock(r?.checkInAt ?? null) || "—"}{r?.checkInSource && <span className="ml-1.5 text-xs text-muted">{r.checkInSource.toLowerCase()}</span>}</td>
                  <td className="px-4 py-3 font-semibold">{fmtClock(r?.checkOutAt ?? null) || "—"}</td>
                  <td className="px-4 py-3 font-semibold">{r?.collectedBy?.name ?? "—"}</td>
                  <td className="px-4 py-3 font-bold tabular-nums">{r?.pickupCode ?? "—"}</td>
                  <td className="px-4 py-3 text-right">{canCorrect && <CorrectButton childId={c.id} name={c.name} date={iso(date)} current={s} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {children.length === 0 && <p className="p-6 font-semibold text-muted">No registered children yet.</p>}
      </div>
    </>
  );
}
