import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getParentSession } from "@/lib/auth/session";

export async function GET() {
  const session = await getParentSession();
  if (!session) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const parent = await prisma.parent.findUnique({ where: { id: session.parentId }, select: { id: true, name: true, mobile: true } });
  if (!parent) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ parent });
}
