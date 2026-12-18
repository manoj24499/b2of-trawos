import { registrationDraft } from "@/lib/parent/guard";
import { RegShell } from "@/components/parent/ui";
import PhotoStep from "@/components/parent/PhotoStep";

export default async function Page() {
  const { child } = await registrationDraft();
  return (
    <RegShell step={4} back="/parent/register/child">
      <PhotoStep childId={child.id} firstName={child.name.split(" ")[0]} hasPhoto={!!child.photoMime} />
    </RegShell>
  );
}
