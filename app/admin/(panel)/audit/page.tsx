import Link from "next/link";
import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { btnGhost, card, iso, Title } from "@/components/admin/ui";
import { todayDateOnlyIST } from "@/lib/istTime";

const short = (v: unknown) => (v ? JSON.stringify(v).replace(/[{}"]/g, "").replace(/,/g, ", ") : "");

const PAGE = 50;

export default async function Page({ searchParams }: { searchParams: Promise<{ action?: string; from?: string; to?: string; q?: string; page?: string }> }) {
  const sp = await searchParams;
  const ok = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "");
  const from = ok(sp.from), to = ok(sp.to), action = (sp.action ?? "").slice(0, 40), q = (sp.q ?? "").trim().slice(0, 60), page = Math.max(1, Number(sp.page) || 1);
  const where = {
    ...(action ? { action: { startsWith: action } } : {}),
    ...(from || to ? { at: { ...(from ? { gte: new Date(`${from}T00:00:00+05:30`) } : {}), ...(to ? { lt: new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86_400_000) } : {}) } } : {}),
    ...(q ? { OR: [{ reason: { contains: q, mode: "insensitive" as const } }, { adminName: { contains: q, mode: "insensitive" as const } }, { entityId: { contains: q } }] } : {}),
  };
  const [rows, total, actions] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { at: "desc" }, take: PAGE, skip: (page - 1) * PAGE, include: { admin: true } }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["action"], select: { action: true }, orderBy: { action: "asc" } }),
  ]);
  const qs = (p: number) => new URLSearchParams({ ...(action && { action }), ...(from && { from }), ...(to && { to }), ...(q && { q }), page: String(p) }).toString();
  const today = iso(todayDateOnlyIST());
  return (
    <>
      <Title sub="Every correction and setting change, with who did it and why.">Audit log and reports</Title>
      <section id="reports" className={`${card} mb-5`}>
        <h2 className="mb-3 text-lg font-extrabold">Reports</h2>
        <div className="flex flex-wrap gap-3">
          <a href={`/api/admin/export/attendance?date=${today}`} className={btnGhost}><Download size={18} />Today&apos;s attendance</a>
          <a href="/api/admin/export/children" className={btnGhost}><Download size={18} />Children and parents</a>
          <a href="/api/admin/export/audit" className={btnGhost}><Download size={18} />Audit log</a>
        </div>
        <p className="mt-2 text-sm font-semibold text-muted">For another day, open Attendance, choose the day and press Export day. Downloads are recorded here too.</p>
      </section>
      <form className={`${card} mb-4 flex flex-wrap items-end gap-3`}>
        <label className="text-sm font-extrabold">Action<select name="action" defaultValue={action} className="mt-1 block h-11 rounded-xl border-2 border-line bg-white px-3 font-bold"><option value="">All</option>{actions.map((a) => <option key={a.action}>{a.action}</option>)}</select></label>
        <label className="text-sm font-extrabold">From<input type="date" name="from" defaultValue={from} className="mt-1 block h-11 rounded-xl border-2 border-line bg-white px-3 font-bold" /></label>
        <label className="text-sm font-extrabold">To<input type="date" name="to" defaultValue={to} className="mt-1 block h-11 rounded-xl border-2 border-line bg-white px-3 font-bold" /></label>
        <label className="min-w-48 flex-1 text-sm font-extrabold">Search<input name="q" defaultValue={q} placeholder="Reason, admin or ID" className="mt-1 block h-11 w-full rounded-xl border-2 border-line bg-white px-3 font-bold" /></label>
        <button className={btnGhost}>Filter</button>
      </form>
      <div className={`${card} !p-0 overflow-hidden`}>
        <table className="w-full text-left text-[15px]">
          <thead className="bg-background text-sm text-muted"><tr>{["When", "Who", "What", "What changed", "Reason"].map((h) => <th key={h} className="px-4 py-3 font-extrabold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line align-top">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{r.at.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })}</td>
                <td className="px-4 py-3 font-bold">{r.admin?.name ?? r.adminName ?? "System"}</td>
                <td className="px-4 py-3 font-extrabold">{r.action}</td>
                <td className="px-4 py-3 text-sm font-semibold text-muted">{r.before ? <>{short(r.before)} → </> : null}{short(r.after)}</td>
                <td className="px-4 py-3 font-semibold">{r.reason ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 font-semibold text-muted">Nothing found.</p>}
      </div>
      <p className="mt-3 flex items-center gap-4 text-sm font-bold text-muted">{total} entries · page {page} of {Math.max(1, Math.ceil(total / PAGE))}{page > 1 && <Link href={`?${qs(page - 1)}`} className="underline">Previous</Link>}{page * PAGE < total && <Link href={`?${qs(page + 1)}`} className="underline">Next</Link>}</p>
    </>
  );
}
