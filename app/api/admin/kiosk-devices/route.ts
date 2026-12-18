import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";

// Removing a device signs that tablet out of kiosk mode at its next request.
export async function DELETE(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, z.object({ id: z.string().min(5) }));
  if ("res" in body) return body.res;
  const d = await prisma.kioskDevice.findUnique({ where: { id: body.data.id } });
  if (!d) return NextResponse.json({ error: "Not found." }, { status: 404 });
  await prisma.kioskDevice.delete({ where: { id: d.id } });
  await audit(a.admin.id, "kiosk.revoke", "KioskDevice", d.id, { before: { name: d.name } });
  return NextResponse.json({ ok: true });
}
