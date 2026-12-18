import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireParent } from "@/lib/api";
import { limitParentAction } from "@/lib/parent/limit";
import { checkOut, istClock } from "@/lib/parent/attendance";
import { sendSms } from "@/lib/sms";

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
  // Tell the person collecting. Best effort: the check-out is already recorded.
  await sendSms(r.collector.mobile, `Little Scholars: your child was checked out at ${istClock(r.at)}. Pickup code ${r.code}. Show it to staff if asked.`).catch((e) => console.error("pickup sms failed", e));
  return NextResponse.json({ ok: true });
}
