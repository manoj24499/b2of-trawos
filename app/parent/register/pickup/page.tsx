import { prisma } from "@/lib/prisma";
import { registrationDraft } from "@/lib/parent/guard";
import { ensurePrimaryPickup } from "@/lib/parent/registration";
import { RegShell } from "@/components/parent/ui";
import PickupStep from "@/components/parent/PickupStep";

export default async function Page() {
  const { parent } = await registrationDraft({ needsPhoto: true });
  await ensurePrimaryPickup(parent.id);
  const people = await prisma.pickupPerson.findMany({ where: { parentId: parent.id, active: true }, orderBy: [{ primary: "desc" }, { createdAt: "asc" }], select: { id: true, name: true, relation: true, primary: true } });
  return (
    <RegShell step={5} back="/parent/register/photo">
      <PickupStep initial={people} />
    </RegShell>
  );
}
