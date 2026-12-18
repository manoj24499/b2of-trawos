import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getParentSession } from "@/lib/auth/session";
import { nextStep } from "@/lib/parent/registration";
import LogoutButton from "@/components/parent/LogoutButton";

export default async function ParentHome() {
  const session = await getParentSession();
  if (!session) redirect("/parent/login");
  const parent = await prisma.parent.findUnique({ where: { id: session.parentId } });
  if (!parent) redirect("/parent/login");
  if ((await nextStep(parent.id)) !== "home") redirect("/parent/register");
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-extrabold">Hi {parent.name ?? "there"}</h1>
      <p className="text-muted">Home screen comes next.</p>
      <LogoutButton />
    </main>
  );
}
