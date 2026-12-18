import { NextResponse } from "next/server";
import { parseBody, requireParent } from "@/lib/api";
import { parseDob } from "@/lib/parent/age";
import { ChildBody } from "@/lib/parent/childSchema";
import { prisma } from "@/lib/prisma";

// A parent edits their own registered child. Another parent's child looks the same as a missing one.
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const body = await parseBody(req, ChildBody);
  if ("res" in body) return body.res;
  const child = await prisma.child.findFirst({ where: { id: (await ctx.params).id, parentId: who.parentId, consentAt: { not: null } }, select: { id: true } });
  if (!child) return NextResponse.json({ error: "Child not found." }, { status: 404 });
  await prisma.child.update({ where: { id: child.id }, data: { name: body.data.name, dob: parseDob(body.data.dob)!, allergies: body.data.allergies, medicalNotes: body.data.medicalNotes } });
  return NextResponse.json({ ok: true });
}
