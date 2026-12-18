import { Download } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { btnGhost, card, iso, Title } from "@/components/admin/ui";
import { todayDateOnlyIST } from "@/lib/istTime";

const short = (v: unknown) => (v ? JSON.stringify(v).replace(/[{}"]/g, "").replace(/,/g, ", ") : "");

export default async function Page() {
  const rows = await prisma.auditLog.findMany({ orderBy: { at: "desc" }, take: 100, include: { admin: true } });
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
      <div className={`${card} !p-0 overflow-hidden`}>
        <table className="w-full text-left text-[15px]">
          <thead className="bg-background text-sm text-muted"><tr>{["When", "Who", "What", "What changed", "Reason"].map((h) => <th key={h} className="px-4 py-3 font-extrabold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line align-top">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 font-semibold">{r.at.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })}</td>
                <td className="px-4 py-3 font-bold">{r.admin?.name ?? "System"}</td>
                <td className="px-4 py-3 font-extrabold">{r.action}</td>
                <td className="px-4 py-3 text-sm font-semibold text-muted">{r.before ? <>{short(r.before)} → </> : null}{short(r.after)}</td>
                <td className="px-4 py-3 font-semibold">{r.reason ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 font-semibold text-muted">Nothing recorded yet.</p>}
      </div>
    </>
  );
}
