import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody } from "@/lib/api";
import { requireKioskParent } from "@/lib/kiosk/api";
import { checkOut, notifyCollector } from "@/lib/parent/attendance";

const Body = z.object({ childId: z.string().min(5), pickupPersonId: z.string().min(5) });

export async function POST(req: Request) {
  const who = await requireKioskParent(req);
  if ("res" in who) return who.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const r = await checkOut(who.parentId, body.data.childId, body.data.pickupPersonId, "KIOSK");
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  await notifyCollector(r);
  return NextResponse.json({ ok: true, at: r.at, collector: r.collector.name });
}
