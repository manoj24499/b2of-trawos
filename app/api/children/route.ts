import { NextResponse } from "next/server";
import { parseBody, requireParent } from "@/lib/api";
import { parseDob } from "@/lib/parent/age";
import { ChildBody } from "@/lib/parent/childSchema";
import { createChildWithCode, draftChild } from "@/lib/parent/registration";
import { prisma } from "@/lib/prisma";

// Creates the child being registered, or updates the existing draft if the parent comes back to this step.
export async function POST(req: Request) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const body = await parseBody(req, ChildBody);
  if ("res" in body) return body.res;
  const data = { name: body.data.name, dob: parseDob(body.data.dob)!, allergies: body.data.allergies, medicalNotes: body.data.medicalNotes };
  const draft = await draftChild(who.parentId);
  const child = draft
    ? await prisma.child.update({ where: { id: draft.id }, data })
    : await createChildWithCode({ parentId: who.parentId, ...data });
  return NextResponse.json({ ok: true, id: child.id, code: child.code });
}
