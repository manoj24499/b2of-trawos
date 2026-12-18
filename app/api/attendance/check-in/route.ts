import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireParent } from "@/lib/api";
import { limitParentAction } from "@/lib/parent/limit";
import { decodePhoto } from "@/lib/photoUpload";
import { checkIn } from "@/lib/parent/attendance";

const Body = z.object({ childId: z.string().min(5), photo: z.string().min(50) });

export async function POST(req: Request) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const limited = await limitParentAction(who.parentId, "check-in", 20);
  if (limited) return limited;
  const body = await parseBody(req, Body, 7 * 1024 * 1024);
  if ("res" in body) return body.res;
  const bytes = await decodePhoto(body.data.photo);
  if (!bytes) return NextResponse.json({ error: "That does not look like a photo. Please retake it." }, { status: 400 });
  const r = await checkIn(who.parentId, body.data.childId, bytes);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
}
