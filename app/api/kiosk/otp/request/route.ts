import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireKiosk } from "@/lib/kiosk/api";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { normalizeMobile } from "@/lib/auth/mobile";
import { issueOtp } from "@/lib/auth/otp";
import { isProductionRuntime } from "@/lib/isProduction";
import { otpMessage, sendSms } from "@/lib/sms";

const Body = z.object({ mobile: z.string() });

export async function POST(req: Request) {
  const k = await requireKiosk();
  if ("res" in k) return k.res;
  const body = await parseBody(req, Body, 2_000);
  if ("res" in body) return body.res;
  const mobile = normalizeMobile(body.data.mobile);
  if (!mobile) return NextResponse.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  if ((await isRateLimited(`kiosk-otp-device:${k.deviceId}`, 60 * 60_000, 120)) || (await isRateLimited(`kiosk-otp-mobile:${mobile}`, 60 * 60_000, 8)) || (await isRateLimited(`kiosk-otp-ip:${getClientIp(req)}`, 60 * 60_000, 200))) {
    return NextResponse.json({ error: "Too many codes requested. Please ask a staff member for help." }, { status: 429 });
  }
  const parent = await prisma.parent.findUnique({ where: { mobile }, select: { id: true, _count: { select: { children: true } } } });
  const registered = parent ? await prisma.child.count({ where: { parentId: parent.id, consentAt: { not: null } } }) : 0;
  if (!registered) return NextResponse.json({ error: "We could not find that number. If you are new, choose Register on the start screen.", reason: "not_registered" }, { status: 404 });
  const issued = await issueOtp(mobile, "KIOSK");
  if (!issued.ok) return NextResponse.json({ error: `Please wait ${Math.ceil(issued.retryAfterMs / 1000)} seconds before asking again.`, retryAfterSeconds: Math.ceil(issued.retryAfterMs / 1000) }, { status: 429 });
  try {
    await sendSms(mobile, otpMessage(issued.code));
  } catch (e) {
    console.error("sms failed", e);
    await prisma.otpCode.deleteMany({ where: { mobile, purpose: "KIOSK", usedAt: null } });
    return NextResponse.json({ error: "We could not send the code. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, ...(isProductionRuntime() ? {} : { devCode: issued.code }) });
}
