import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody, requireParent } from "@/lib/api";
import { normalizeMobile } from "@/lib/auth/mobile";

// Soft delete: past check-outs keep pointing at the person. The primary person cannot be removed.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const { id } = await params;
  const res = await prisma.pickupPerson.updateMany({ where: { id, parentId: who.parentId, primary: false, active: true }, data: { active: false } });
  return res.count === 1 ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Person not found" }, { status: 404 });
}

const Body = z.object({
  name: z.string().trim().min(2, "Enter the person's name.").max(80),
  relation: z.string().trim().min(2, "Enter how they are related.").max(40),
  mobile: z.string().transform((v) => normalizeMobile(v)).refine((v): v is string => !!v, "Enter a valid mobile number."),
});

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const { id } = await params;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const person = await prisma.pickupPerson.findFirst({ where: { id, parentId: who.parentId, active: true } });
  if (!person) return NextResponse.json({ error: "Person not found" }, { status: 404 });
  if (person.primary) return NextResponse.json({ error: "Your own details are edited in your profile." }, { status: 400 });
  const dupe = await prisma.pickupPerson.findFirst({ where: { parentId: who.parentId, active: true, mobile: body.data.mobile, NOT: { id } } });
  if (dupe) return NextResponse.json({ error: "That number is already on your list.", field: "mobile" }, { status: 400 });
  await prisma.pickupPerson.update({ where: { id }, data: body.data });
  return NextResponse.json({ ok: true });
}
