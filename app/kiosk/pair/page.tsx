import { redirect } from "next/navigation";
import { getKioskDevice } from "@/lib/kiosk/session";
import PairForm from "@/components/kiosk/PairForm";

export default async function Page() {
  if (await getKioskDevice()) redirect("/kiosk");
  return <PairForm />;
}
