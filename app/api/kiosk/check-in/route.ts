import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody } from "@/lib/api";
import { requireKioskParent } from "@/lib/kiosk/api";
import { decodePhoto } from "@/lib/photoUpload";
import { checkIn } from "@/lib/parent/attendance";

const Body = z.object({ childId: z.string().min(5), photo: z.string().min(50) });

export async function POST(req: Request) {
  const who = await requireKioskParent(req);
  if ("res" in who) return who.res;
  const body = await parseBody(req, Body, 7 * 1024 * 1024);
  if ("res" in body) return body.res;
  const bytes = await decodePhoto(body.data.photo);
  if (!bytes) return NextResponse.json({ error: "The photo did not work. Please try again." }, { status: 400 });
  const r = await checkIn(who.parentId, body.data.childId, bytes, "KIOSK");
  return r.ok ? NextResponse.json({ ok: true, at: r.at }) : NextResponse.json({ error: r.error }, { status: r.status });
}
