import { prisma } from "@/lib/prisma";
import { registrationDraft } from "@/lib/parent/guard";
import { activeProgram } from "@/lib/parent/program";
import { ageOn } from "@/lib/parent/age";
import { RegShell } from "@/components/parent/ui";
import ConsentStep from "@/components/parent/ConsentStep";

export default async function Page() {
  const { parent, child } = await registrationDraft({ needsPhoto: true });
  const [program, pickupCount] = await Promise.all([activeProgram(), prisma.pickupPerson.count({ where: { parentId: parent.id, active: true } })]);
  return (
    <RegShell step={6} back="/parent/register/pickup">
      <ConsentStep childId={child.id} name={child.name} age={ageOn(child.dob)} parentName={parent.name ?? ""} pickupCount={pickupCount}
        dates={program?.dates ?? "15 days"} hours={program?.hours ?? ""} allergies={child.allergies} />
    </RegShell>
  );
}
