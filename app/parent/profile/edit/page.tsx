import { registrationParent } from "@/lib/parent/guard";
import { InnerShell } from "@/components/parent/ui";
import ParentForm from "@/components/parent/ParentForm";

export default async function Page() {
  const p = await registrationParent();
  return (
    <InnerShell title="Edit my details" back="/parent/profile">
      <ParentForm editing initial={{ name: p.name ?? "", relation: p.relation ?? "", emergencyName: p.emergencyName ?? "", emergencyMobile: p.emergencyMobile?.replace("+91", "") ?? "", mobile: `${p.mobile.slice(0, 3)} ${p.mobile.slice(3, 8)} ${p.mobile.slice(8)}` }} />
    </InnerShell>
  );
}
