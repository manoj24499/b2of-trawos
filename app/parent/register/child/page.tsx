import { registrationParent } from "@/lib/parent/guard";
import { redirect } from "next/navigation";
import { draftChild } from "@/lib/parent/registration";
import { RegShell } from "@/components/parent/ui";
import ChildForm from "@/components/parent/ChildForm";

export default async function Page() {
  const p = await registrationParent();
  if (!p.name || !p.emergencyMobile) redirect("/parent/register/parent");
  const c = await draftChild(p.id);
  return (
    <RegShell step={3} back="/parent/register/parent">
      <ChildForm initial={{ name: c?.name ?? "", dob: c?.dob.toISOString().slice(0, 10) ?? "", allergies: c?.allergies ?? [], medicalNotes: c?.medicalNotes ?? "" }} />
    </RegShell>
  );
}
