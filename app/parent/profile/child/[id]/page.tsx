import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { registrationParent } from "@/lib/parent/guard";
import { InnerShell } from "@/components/parent/ui";
import ChildForm from "@/components/parent/ChildForm";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const parent = await registrationParent();
  const c = await prisma.child.findFirst({ where: { id: (await params).id, parentId: parent.id, consentAt: { not: null } } });
  if (!c) notFound();
  return (
    <InnerShell title={`Edit ${c.name.split(" ")[0]}`} back="/parent/profile">
      <ChildForm editId={c.id} initial={{ name: c.name, dob: c.dob.toISOString().slice(0, 10), allergies: c.allergies, medicalNotes: c.medicalNotes ?? "" }} />
    </InnerShell>
  );
}
