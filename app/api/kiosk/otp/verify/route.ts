import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireKiosk } from "@/lib/kiosk/api";
import { isRateLimited } from "@/lib/rateLimit";
import { normalizeMobile } from "@/lib/auth/mobile";
import { verifyOtp } from "@/lib/auth/otp";
import { signKioskParentToken } from "@/lib/kiosk/session";

const Body = z.object({ mobile: z.string(), code: z.string().regex(/^\d{6}$/) });

export async function POST(req: Request) {
  const k = await requireKiosk();
  if ("res" in k) return k.res;
  const body = await parseBody(req, Body, 2_000);
  if ("res" in body) return body.res;
  const mobile = normalizeMobile(body.data.mobile);
  if (!mobile) return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });
  if (await isRateLimited(`kiosk-verify:${k.deviceId}`, 10 * 60_000, 60)) return NextResponse.json({ error: "Too many tries. Please ask a staff member." }, { status: 429 });
  const r = await verifyOtp(mobile, "KIOSK", body.data.code);
  if (!r.ok) {
    const error = r.reason === "wrong" ? `That code is not right. ${r.triesLeft} ${r.triesLeft === 1 ? "try" : "tries"} left.` : r.reason === "expired" ? "That code has expired. Ask for a new one." : r.reason === "locked" ? "Too many wrong codes. Ask for a new one." : "Ask for a code first.";
    return NextResponse.json({ error, reason: r.reason }, { status: 401 });
  }
  const parent = await prisma.parent.findUnique({ where: { mobile }, select: { id: true, name: true } });
  if (!parent) return NextResponse.json({ error: "We could not find that number." }, { status: 404 });
  return NextResponse.json({ ok: true, token: await signKioskParentToken(k.deviceId, parent.id), parentName: parent.name });
}
