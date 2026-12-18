import { prisma } from "@/lib/prisma";

export type Step = "parent" | "child" | "photo" | "pickup" | "consent" | "done";
export const STEP_ORDER: Step[] = ["parent", "child", "photo", "pickup", "consent"];
export const stepNumber = (s: Step) => STEP_ORDER.indexOf(s) + 2; // step 1 is the code screen

/** The child currently being registered (no consent yet), newest first. */
export async function draftChild(parentId: string) {
  return prisma.child.findFirst({ where: { parentId, consentAt: null }, orderBy: { createdAt: "desc" } });
}

/** First step the parent has not finished, so registration can be resumed anywhere. */
export async function nextStep(parentId: string): Promise<Step | "home"> {
  const parent = await prisma.parent.findUnique({ where: { id: parentId } });
  if (!parent?.name || !parent.relation || !parent.emergencyName || !parent.emergencyMobile) return "parent";
  const draft = await draftChild(parentId);
  const registered = await prisma.child.count({ where: { parentId, consentAt: { not: null } } });
  if (!draft) return registered > 0 ? "home" : "child";
  if (!draft.photoMime) return "photo";
  const people = await prisma.pickupPerson.count({ where: { parentId, active: true } });
  if (people < 1) return "pickup";
  return "consent";
}

export async function ensurePrimaryPickup(parentId: string) {
  const parent = await prisma.parent.findUniqueOrThrow({ where: { id: parentId } });
  const existing = await prisma.pickupPerson.findFirst({ where: { parentId, primary: true } });
  if (existing) return existing;
  return prisma.pickupPerson.create({
    data: { parentId, name: parent.name ?? "Parent", relation: parent.relation ?? "Parent", mobile: parent.mobile, primary: true },
  });
}

export async function createChildWithCode(data: { parentId: string; name: string; dob: Date; allergies: string[]; medicalNotes: string | null }) {
  for (let i = 0; i < 5; i++) {
    const n = (await prisma.child.count()) + 1 + i;
    try {
      return await prisma.child.create({ data: { ...data, code: `CH-${String(n).padStart(3, "0")}` } });
    } catch (e) {
      if (!(e instanceof Error && "code" in e && (e as { code?: string }).code === "P2002")) throw e;
    }
  }
  throw new Error("Could not allocate a child code");
}
