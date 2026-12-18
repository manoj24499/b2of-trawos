import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";
import { parseDob } from "@/lib/parent/age";
import { ChildBody } from "@/lib/parent/childSchema";

const Body = ChildBody.safeExtend({ reason: z.string().trim().min(5, "Write a reason (at least 5 characters).").max(300) });

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const child = await prisma.child.findFirst({ where: { id: (await ctx.params).id, consentAt: { not: null } } });
  if (!child) return NextResponse.json({ error: "Child not found." }, { status: 404 });
  const { reason, ...d } = body.data;
  const snap = (c: { name: string; dob: Date | string; allergies: string[]; medicalNotes: string | null }) => ({ name: c.name, dob: typeof c.dob === "string" ? c.dob : c.dob.toISOString().slice(0, 10), allergies: c.allergies, medicalNotes: c.medicalNotes });
  await prisma.child.update({ where: { id: child.id }, data: { name: d.name, dob: parseDob(d.dob)!, allergies: d.allergies, medicalNotes: d.medicalNotes } });
  await audit(a.admin.id, "child.update", "Child", child.id, { before: snap(child), after: snap(d), reason });
  return NextResponse.json({ ok: true });
}
