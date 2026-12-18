import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody, requireParent } from "@/lib/api";
import { decodePhoto } from "@/lib/photoUpload";

const Body = z.object({ photo: z.string().min(50) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const { id } = await params;
  const child = await prisma.child.findFirst({ where: { id, parentId: who.parentId }, select: { id: true } });
  if (!child) return NextResponse.json({ error: "Child not found" }, { status: 404 });
  const body = await parseBody(req, Body, 7 * 1024 * 1024);
  if ("res" in body) return body.res;
  const bytes = await decodePhoto(body.data.photo);
  if (!bytes) return NextResponse.json({ error: "That does not look like a photo. Please try another." }, { status: 400 });
  await prisma.child.update({ where: { id }, data: { photo: bytes, photoMime: "image/jpeg" } });
  return NextResponse.json({ ok: true });
}

// Only the child's own parent can view the photo.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const { id } = await params;
  const child = await prisma.child.findFirst({ where: { id, parentId: who.parentId }, select: { photo: true, photoMime: true } });
  if (!child?.photo) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(child.photo), { headers: { "content-type": child.photoMime ?? "image/jpeg", "cache-control": "private, no-store" } });
}
