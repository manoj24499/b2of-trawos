import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin/session";

// kind "child" = registration photo, "checkin" = the photo taken at check-in. Staff only; always a small copy.
export async function GET(_req: Request, ctx: { params: Promise<{ kind: string; id: string }> }) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const { kind, id } = await ctx.params;
  let bytes: Uint8Array | null | undefined;
  if (kind === "child") bytes = (await prisma.child.findUnique({ where: { id }, select: { photo: true } }))?.photo;
  else if (kind === "checkin") bytes = (await prisma.attendanceDay.findUnique({ where: { id }, select: { checkInPhoto: true } }))?.checkInPhoto;
  else return new NextResponse(null, { status: 404 });
  if (!bytes) return new NextResponse(null, { status: 404 });
  const small = await sharp(bytes).rotate().resize(480, 480, { fit: "inside" }).jpeg({ quality: 75 }).toBuffer();
  return new NextResponse(new Uint8Array(small), { headers: { "content-type": "image/jpeg", "cache-control": "private, no-store" } });
}
