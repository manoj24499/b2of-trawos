import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";

const Body = z.object({ title: z.string().trim().min(2, "Enter a title.").max(80), body: z.string().trim().min(2, "Enter the message.").max(500) });

export async function POST(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const program = await prisma.program.findFirst({ where: { active: true }, orderBy: { startDate: "desc" } });
  if (!program) return NextResponse.json({ error: "Create the program first." }, { status: 400 });
  const n = await prisma.announcement.create({ data: { programId: program.id, ...body.data } });
  await audit(a.admin.id, "announcement.create", "Announcement", n.id, { after: body.data });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, z.object({ id: z.string().min(5) }));
  if ("res" in body) return body.res;
  const n = await prisma.announcement.findUnique({ where: { id: body.data.id } });
  if (!n) return NextResponse.json({ error: "Not found." }, { status: 404 });
  await prisma.announcement.delete({ where: { id: n.id } });
  await audit(a.admin.id, "announcement.delete", "Announcement", n.id, { before: { title: n.title, body: n.body } });
  return NextResponse.json({ ok: true });
}
