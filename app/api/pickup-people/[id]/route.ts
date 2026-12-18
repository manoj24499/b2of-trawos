import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireParent } from "@/lib/api";

// Soft delete: past check-outs keep pointing at the person. The primary person cannot be removed.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const { id } = await params;
  const res = await prisma.pickupPerson.updateMany({ where: { id, parentId: who.parentId, primary: false, active: true }, data: { active: false } });
  return res.count === 1 ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Person not found" }, { status: 404 });
}
