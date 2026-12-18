import { redirect } from "next/navigation";
import { getParentSession } from "@/lib/auth/session";
import { nextStep } from "@/lib/parent/registration";

// Resume registration at the first unfinished step.
export default async function Register() {
  const s = await getParentSession();
  if (!s) redirect("/parent/login");
  const step = await nextStep(s.parentId);
  redirect(step === "home" ? "/parent" : `/parent/register/${step}`);
}
