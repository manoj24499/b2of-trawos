import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ChildEditForm from "@/components/admin/ChildEditForm";
import { card, Title } from "@/components/admin/ui";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const c = await prisma.child.findFirst({ where: { id: (await params).id, consentAt: { not: null } }, include: { parent: true, _count: { select: { attendance: true } } }, omit: { photo: false } });
  if (!c) notFound();
  const people = await prisma.pickupPerson.findMany({ where: { parentId: c.parentId, active: true }, orderBy: [{ primary: "desc" }, { createdAt: "asc" }] });
  return (
    <>
      <Title sub={`${c.code} · registered ${c.consentAt!.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })} · ${c._count.attendance} days attended`}>{c.name}</Title>
      <p className="-mt-3 mb-5"><Link href="/admin/children" className="font-extrabold text-primary-dark underline">Back to children</Link></p>
      <div className="grid grid-cols-2 items-start gap-4">
        <ChildEditForm id={c.id} initial={{ name: c.name, dob: c.dob.toISOString().slice(0, 10), allergies: c.allergies, medicalNotes: c.medicalNotes ?? "" }} />
        <div className="flex flex-col gap-4">
          <section className={`${card} flex items-center gap-4`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {c.photo ? <img src={`/api/admin/photo/child/${c.id}`} alt="" className="size-24 rounded-2xl object-cover" /> : <span className="size-24 rounded-2xl bg-primary-tint" />}
            <div className="leading-snug"><p className="text-sm font-extrabold text-muted">Parent</p><p className="text-lg font-extrabold">{c.parent.name}</p><p className="font-semibold">{c.parent.relation} · {c.parent.mobile}</p><p className="text-sm font-semibold text-muted">Emergency: {c.parent.emergencyName} · {c.parent.emergencyMobile}</p></div>
          </section>
          <section className={card}>
            <h2 className="mb-2 text-lg font-extrabold">Pickup people</h2>
            <ul className="divide-y divide-line">{people.map((p) => <li key={p.id} className="flex justify-between py-2.5"><span className="font-extrabold">{p.name}<span className="ml-2 font-semibold text-muted">{p.relation}{p.primary ? " · primary" : ""}</span></span><span className="font-semibold">{p.mobile}</span></li>)}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
