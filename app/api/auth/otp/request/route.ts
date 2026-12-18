import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { PayloadTooLargeError, readJsonWithLimit } from "@/lib/readJsonBody";
import { isProductionRuntime } from "@/lib/isProduction";
import { normalizeMobile } from "@/lib/auth/mobile";
import { issueOtp } from "@/lib/auth/otp";
import { otpMessage, sendSms } from "@/lib/sms";

const Body = z.object({ mobile: z.string() });

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await readJsonWithLimit(req, 2_000);
  } catch (e) {
    return NextResponse.json({ error: "Invalid request" }, { status: e instanceof PayloadTooLargeError ? 413 : 400 });
  }
  const parsed = Body.safeParse(json);
  const mobile = parsed.success ? normalizeMobile(parsed.data.mobile) : null;
  if (!mobile) return NextResponse.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });

  const ip = getClientIp(req);
  if ((await isRateLimited(`otp-ip:${ip}`, 60 * 60_000, 30)) || (await isRateLimited(`otp-mobile:${mobile}`, 60 * 60_000, 6))) {
    return NextResponse.json({ error: "Too many codes requested. Please try again later." }, { status: 429 });
  }

  const issued = await issueOtp(mobile, "LOGIN");
  if (!issued.ok) {
    const secs = Math.ceil(issued.retryAfterMs / 1000);
    return NextResponse.json({ error: `Please wait ${secs}s before asking for a new code.`, retryAfterSeconds: secs }, { status: 429 });
  }

  try {
    await sendSms(mobile, otpMessage(issued.code));
  } catch (e) {
    console.error("sms failed", e);
    // The code was stored but never delivered; free the cooldown so the parent can retry.
    await prisma.otpCode.deleteMany({ where: { mobile, purpose: "LOGIN", usedAt: null } });
    return NextResponse.json({ error: "We could not send the code. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, ...(isProductionRuntime() ? {} : { devCode: issued.code }) });
}
