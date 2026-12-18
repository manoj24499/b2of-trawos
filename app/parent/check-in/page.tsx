import { redirect } from "next/navigation";
import { registrationParent } from "@/lib/parent/guard";
import { registeredChildren, statusOf, todayInfo, todayRows } from "@/lib/parent/attendance";
import { InnerShell } from "@/components/parent/ui";
import CheckInFlow from "@/components/parent/CheckInFlow";

export default async function Page({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const parent = await registrationParent();
  const info = await todayInfo();
  if (!info || info.phase !== "during") redirect("/parent");
  const children = await registeredChildren(parent.id);
  const rows = await todayRows(children.map((c) => c.id), info.today);
  const waiting = children.filter((c) => statusOf(rows.get(c.id)) === "not_in");
  if (waiting.length === 0) redirect("/parent");
  const { child } = await searchParams;
  const initial = waiting.find((c) => c.id === child)?.id ?? waiting[0].id;
  return <InnerShell title="Check in"><CheckInFlow kids={waiting.map((c) => ({ id: c.id, name: c.name }))} initial={initial} /></InnerShell>;
}
