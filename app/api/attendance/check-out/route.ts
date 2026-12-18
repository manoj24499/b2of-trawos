import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireParent } from "@/lib/api";
import { limitParentAction } from "@/lib/parent/limit";
import { checkOut, notifyCollector } from "@/lib/parent/attendance";

const Body = z.object({ childId: z.string().min(5), pickupPersonId: z.string().min(5) });

export async function POST(req: Request) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const limited = await limitParentAction(who.parentId, "check-out", 20);
  if (limited) return limited;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const r = await checkOut(who.parentId, body.data.childId, body.data.pickupPersonId);
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
  await notifyCollector(r);
  return NextResponse.json({ ok: true });
}
