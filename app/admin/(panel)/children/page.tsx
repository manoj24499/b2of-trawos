import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Download } from "lucide-react";
import { btnGhost, card, Title } from "@/components/admin/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? "").trim().slice(0, 60);
  const children = await prisma.child.findMany({
    where: { consentAt: { not: null }, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { code: { contains: q, mode: "insensitive" } }, { parent: { mobile: { contains: q.replace(/\D/g, "") || "~none~" } } }] } : {}) },
    include: { parent: true }, orderBy: { code: "asc" }, take: 200,
  });
  return (
    <>
      <Title sub="Children whose parents finished registration." right={<a href="/api/admin/export/children" className={btnGhost}><Download size={18} />Export CSV</a>}>Children</Title>
      <form className="mb-4"><input name="q" defaultValue={q} placeholder="Search by child name, code or parent mobile" className="h-12 w-full max-w-lg rounded-2xl border-2 border-line bg-white px-4 font-bold outline-none focus:border-primary" /></form>
      <div className={`${card} !p-0 overflow-hidden`}>
        <table className="w-full text-left text-[15px]">
          <thead className="bg-background text-sm text-muted"><tr>{["Code", "Child", "Parent", "Mobile", "Allergies"].map((h) => <th key={h} className="px-4 py-3 font-extrabold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {children.map((c) => (
              <tr key={c.id}><td className="px-4 py-3 font-bold text-muted">{c.code}</td><td className="px-4 py-3 font-extrabold"><Link href={`/admin/children/${c.id}`} className="underline decoration-line underline-offset-4">{c.name}</Link></td><td className="px-4 py-3 font-semibold">{c.parent.name ?? "—"}</td><td className="px-4 py-3 font-semibold">{c.parent.mobile}</td><td className="px-4 py-3">{c.allergies.length ? <span className="rounded-full bg-pink-tint px-3 py-1 text-[13px] font-extrabold text-pink-dark">{c.allergies.join(", ")}</span> : <span className="text-muted">None</span>}</td></tr>
            ))}
          </tbody>
        </table>
        {children.length === 0 && <p className="p-6 font-semibold text-muted">No children found.</p>}
      </div>
      <p className="mt-3 text-sm font-semibold text-muted">{children.length} shown. <Link href="/admin/attendance" className="underline">Go to attendance</Link></p>
    </>
  );
}
