import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { statusOf, todayInfo } from "@/lib/parent/attendance";
import { card, btnGhost, fmtClock, StatusChip, Title } from "@/components/admin/ui";

export default async function Dashboard() {
  const info = await todayInfo();
  if (!info) return <><Title sub="Nothing is set up yet.">Dashboard</Title><Link href="/admin/program" className={btnGhost}>Create the program</Link></>;
  const [registered, rows, recent] = await Promise.all([
    prisma.child.count({ where: { consentAt: { not: null } } }),
    prisma.attendanceDay.findMany({ where: { date: info.today }, include: { child: true }, orderBy: { checkInAt: "desc" } }),
    prisma.auditLog.findMany({ orderBy: { at: "desc" }, take: 5, include: { admin: true } }),
  ]);
  const inNow = rows.filter((r) => statusOf(r) === "in").length, out = rows.filter((r) => statusOf(r) === "out").length;
  const stats = [["Registered children", registered], ["At the venue now", inNow], ["Collected so far", out], ["Not arrived", Math.max(registered - rows.length, 0)]] as const;
  return (
    <>
      <Title sub={`${info.today.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })} · ${info.phase === "during" ? `Day ${info.dayNumber} of ${info.program.dayCount}` : info.phase === "before" ? "Not started" : "Finished"} · ${info.program.name}`}>Dashboard</Title>
      <div className="grid grid-cols-4 gap-4">{stats.map(([l, n]) => <div key={l} className={card}><p className="text-4xl font-extrabold">{n}</p><p className="mt-1 text-sm font-bold text-muted">{l}</p></div>)}</div>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <section className={card}>
          <h2 className="mb-3 text-lg font-extrabold">Today</h2>
          {rows.length === 0 && <p className="font-semibold text-muted">No activity yet today.</p>}
          <ul className="divide-y divide-line">{rows.slice(0, 8).map((r) => <li key={r.id} className="flex items-center justify-between py-2.5"><span className="font-extrabold">{r.child.name}</span><span className="flex items-center gap-3 text-sm font-bold text-muted">{fmtClock(r.checkOutAt ?? r.checkInAt)}<StatusChip status={statusOf(r)} /></span></li>)}</ul>
          <Link href="/admin/attendance" className="mt-3 inline-block font-extrabold text-primary-dark underline">Open attendance</Link>
        </section>
        <section className={card}>
          <h2 className="mb-3 text-lg font-extrabold">Recent changes</h2>
          {recent.length === 0 && <p className="font-semibold text-muted">No changes recorded yet.</p>}
          <ul className="divide-y divide-line">{recent.map((r) => <li key={r.id} className="py-2.5"><p className="font-extrabold">{r.action}</p><p className="text-sm font-semibold text-muted">{r.admin?.name ?? r.adminName ?? "System"} · {r.at.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })}{r.reason ? ` · ${r.reason}` : ""}</p></li>)}</ul>
          <Link href="/admin/audit" className="mt-3 inline-block font-extrabold text-primary-dark underline">Open audit log</Link>
        </section>
      </div>
    </>
  );
}
