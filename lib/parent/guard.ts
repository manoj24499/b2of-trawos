import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getParentSession } from "@/lib/auth/session";
import { draftChild } from "@/lib/parent/registration";

/** Signed-in parent for a registration page; sends everyone else back to sign-in. */
export async function registrationParent() {
  const s = await getParentSession();
  if (!s) redirect("/parent/login");
  const parent = await prisma.parent.findUnique({ where: { id: s.parentId } });
  if (!parent) redirect("/parent/login");
  return parent;
}

/** Same, plus the child being registered. Redirects to `fallback` if prerequisites are missing. */
export async function registrationDraft(opts: { needsPhoto?: boolean } = {}) {
  const parent = await registrationParent();
  if (!parent.name || !parent.emergencyMobile) redirect("/parent/register/parent");
  const child = await draftChild(parent.id);
  if (!child) redirect("/parent/register/child");
  if (opts.needsPhoto && !child.photoMime) redirect("/parent/register/photo");
  return { parent, child };
}
