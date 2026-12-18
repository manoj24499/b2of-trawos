import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { registrationParent } from "@/lib/parent/guard";
import { registeredChildren, statusOf, todayInfo, todayRows } from "@/lib/parent/attendance";
import { InnerShell } from "@/components/parent/ui";
import CheckOutFlow from "@/components/parent/CheckOutFlow";

export default async function Page({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const parent = await registrationParent();
  const info = await todayInfo();
  if (!info || info.phase !== "during") redirect("/parent");
  const { child: childId } = await searchParams;
  const children = await registeredChildren(parent.id);
  const rows = await todayRows(children.map((c) => c.id), info.today);
  const child = children.find((c) => c.id === childId && statusOf(rows.get(c.id)) === "in");
  if (!child) redirect("/parent");
  const people = await prisma.pickupPerson.findMany({ where: { parentId: parent.id, active: true }, orderBy: [{ primary: "desc" }, { createdAt: "asc" }], select: { id: true, name: true, relation: true, primary: true } });
  return <InnerShell title="Check out"><CheckOutFlow childId={child.id} childName={child.name.split(" ")[0]} people={people} /></InnerShell>;
}
