import { prisma } from "@/lib/prisma";
import { registrationParent } from "@/lib/parent/guard";
import { InnerShell } from "@/components/parent/ui";
import PickupManager from "@/components/parent/PickupManager";

export default async function Page() {
  const parent = await registrationParent();
  const people = await prisma.pickupPerson.findMany({ where: { parentId: parent.id, active: true }, orderBy: [{ primary: "desc" }, { createdAt: "asc" }], select: { id: true, name: true, relation: true, mobile: true, primary: true } });
  return <InnerShell title="Pickup people"><PickupManager initial={people} /></InnerShell>;
}
