import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody, requireParent } from "@/lib/api";
import { normalizeMobile } from "@/lib/auth/mobile";

const Body = z.object({
  name: z.string().trim().min(2, "Enter the person's name.").max(80),
  relation: z.string().trim().min(2, "Enter how they are related.").max(40),
  mobile: z.string().transform((v) => normalizeMobile(v)).refine((v): v is string => !!v, "Enter a valid mobile number."),
});

export async function GET() {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const people = await prisma.pickupPerson.findMany({ where: { parentId: who.parentId, active: true }, orderBy: [{ primary: "desc" }, { createdAt: "asc" }], select: { id: true, name: true, relation: true, mobile: true, primary: true } });
  return NextResponse.json({ people });
}

export async function POST(req: Request) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const count = await prisma.pickupPerson.count({ where: { parentId: who.parentId, active: true } });
  if (count >= 8) return NextResponse.json({ error: "You can add up to 8 pickup people." }, { status: 400 });
  const dupe = await prisma.pickupPerson.findFirst({ where: { parentId: who.parentId, active: true, mobile: body.data.mobile } });
  if (dupe) return NextResponse.json({ error: "That number is already on your list.", field: "mobile" }, { status: 400 });
  const person = await prisma.pickupPerson.create({ data: { parentId: who.parentId, ...body.data } });
  return NextResponse.json({ ok: true, id: person.id });
}
