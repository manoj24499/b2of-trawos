import { redirect } from "next/navigation";
import { getKioskDevice } from "@/lib/kiosk/session";
import { todayInfo } from "@/lib/parent/attendance";
import KioskApp from "@/components/kiosk/KioskApp";

export const dynamic = "force-dynamic";

export default async function Page() {
  if (!(await getKioskDevice())) redirect("/kiosk/pair");
  const info = await todayInfo();
  return <KioskApp programName={info?.program.name ?? "Little Scholars"} phase={info?.phase ?? "none"} dayNumber={info?.dayNumber ?? 0} dayCount={info?.program.dayCount ?? 15} endClock={info?.program.endClock ?? ""} />;
}
