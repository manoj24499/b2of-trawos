import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";

const password = z.string().min(12, "Use at least 12 characters.").max(100);
const Create = z.object({ name: z.string().trim().min(2, "Enter a name.").max(80), email: z.string().trim().toLowerCase().email("Enter a valid email."), password });
const Reset = z.object({ id: z.string().min(5), password });

export async function POST(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, Create);
  if ("res" in body) return body.res;
  if (await prisma.adminUser.findUnique({ where: { email: body.data.email } })) return NextResponse.json({ error: "An admin with that email already exists.", field: "email" }, { status: 409 });
  const u = await prisma.adminUser.create({ data: { name: body.data.name, email: body.data.email, passwordHash: await bcrypt.hash(body.data.password, 12) } });
  await audit(a.admin.id, "admin.create", "AdminUser", u.id, { after: { name: u.name, email: u.email } });
  return NextResponse.json({ ok: true });
}

export async function PUT(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, Reset);
  if ("res" in body) return body.res;
  const u = await prisma.adminUser.findUnique({ where: { id: body.data.id } });
  if (!u) return NextResponse.json({ error: "Admin not found." }, { status: 404 });
  await prisma.adminUser.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(body.data.password, 12) } });
  await audit(a.admin.id, "admin.password_reset", "AdminUser", u.id, { after: { email: u.email } });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, z.object({ id: z.string().min(5) }));
  if ("res" in body) return body.res;
  if (body.data.id === a.admin.id) return NextResponse.json({ error: "You cannot remove your own account." }, { status: 400 });
  const u = await prisma.adminUser.findUnique({ where: { id: body.data.id } });
  if (!u) return NextResponse.json({ error: "Admin not found." }, { status: 404 });
  // History stays: audit rows keep their admin link cleared rather than being deleted.
  await prisma.$transaction([prisma.auditLog.updateMany({ where: { adminId: u.id }, data: { adminId: null } }), prisma.adminUser.delete({ where: { id: u.id } })]);
  await audit(a.admin.id, "admin.remove", "AdminUser", u.id, { before: { name: u.name, email: u.email } });
  return NextResponse.json({ ok: true });
}
