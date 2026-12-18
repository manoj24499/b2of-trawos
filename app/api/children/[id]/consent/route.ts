import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensurePrimaryPickup } from "@/lib/parent/registration";
import { parseBody, requireParent } from "@/lib/api";

const Body = z.object({ details: z.literal(true), pickup: z.literal(true), rules: z.literal(true) }, { message: "Please tick all three boxes to continue." });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const { id } = await params;
  const body = await parseBody(req, Body);
  if ("res" in body) return NextResponse.json({ error: "Please tick all three boxes to continue." }, { status: 400 });
  const child = await prisma.child.findFirst({ where: { id, parentId: who.parentId }, select: { id: true, photoMime: true } });
  if (!child) return NextResponse.json({ error: "Child not found" }, { status: 404 });
  if (!child.photoMime) return NextResponse.json({ error: "Add a photo first." }, { status: 400 });
  await ensurePrimaryPickup(who.parentId); // the parent is always on their own pickup list
  await prisma.child.update({ where: { id }, data: { consentAt: new Date() } });
  return NextResponse.json({ ok: true });
}
