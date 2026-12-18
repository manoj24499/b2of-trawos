import { redirect } from "next/navigation";
import { getParentSession } from "@/lib/auth/session";
import LogoutButton from "@/components/parent/LogoutButton";

export default async function Register() {
  if (!(await getParentSession())) redirect("/parent/login");
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-extrabold">Registration</h1>
      <p className="text-[--color-muted]">Signed in. Parent and child steps come next.</p>
      <LogoutButton />
    </main>
  );
}
