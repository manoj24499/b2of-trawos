import { registrationParent } from "@/lib/parent/guard";
import { redirect } from "next/navigation";
import { draftChild } from "@/lib/parent/registration";
import { prisma } from "@/lib/prisma";
import { RegShell } from "@/components/parent/ui";
import ChildForm from "@/components/parent/ChildForm";

export default async function Page() {
  const p = await registrationParent();
  if (!p.name || !p.emergencyMobile) redirect("/parent/register/parent");
  const c = await draftChild(p.id);
  const hasChild = (await prisma.child.count({ where: { parentId: p.id, consentAt: { not: null } } })) > 0;
  return (
    <RegShell step={3} back={hasChild ? "/parent/profile" : "/parent/register/parent"}>
      <ChildForm initial={{ name: c?.name ?? "", dob: c?.dob.toISOString().slice(0, 10) ?? "", allergies: c?.allergies ?? [], medicalNotes: c?.medicalNotes ?? "" }} />
    </RegShell>
  );
}
