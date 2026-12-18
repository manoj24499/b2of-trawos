import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { PayloadTooLargeError, readJsonWithLimit } from "@/lib/readJsonBody";
import { normalizeMobile } from "@/lib/auth/mobile";
import { verifyOtp } from "@/lib/auth/otp";
import { setParentCookie } from "@/lib/auth/session";

const Body = z.object({ mobile: z.string(), code: z.string().regex(/^\d{6}$/) });

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await readJsonWithLimit(req, 2_000);
  } catch (e) {
    return NextResponse.json({ error: "Invalid request" }, { status: e instanceof PayloadTooLargeError ? 413 : 400 });
  }
  const parsed = Body.safeParse(json);
  const mobile = parsed.success ? normalizeMobile(parsed.data.mobile) : null;
  if (!parsed.success || !mobile) return NextResponse.json({ error: "Enter the 6-digit code." }, { status: 400 });

  if (await isRateLimited(`otp-verify-ip:${getClientIp(req)}`, 10 * 60_000, 30)) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const result = await verifyOtp(mobile, "LOGIN", parsed.data.code);
  if (!result.ok) {
    const message =
      result.reason === "wrong" ? `That code is not right. ${result.triesLeft} ${result.triesLeft === 1 ? "try" : "tries"} left.`
      : result.reason === "locked" ? "Too many wrong codes. Ask for a new code."
      : result.reason === "expired" ? "That code has expired. Ask for a new code."
      : "Ask for a new code first.";
    return NextResponse.json({ error: message, reason: result.reason, triesLeft: result.triesLeft ?? 0 }, { status: 401 });
  }

  const parent = await prisma.parent.upsert({
    where: { mobile },
    update: { verifiedAt: new Date() },
    create: { mobile, verifiedAt: new Date() },
    include: { _count: { select: { children: { where: { consentAt: { not: null } } } } } },
  });
  await setParentCookie({ parentId: parent.id, mobile });
  // New parents (no children yet) continue to registration; others go home.
  return NextResponse.json({ ok: true, next: parent._count.children === 0 ? "register" : "home" });
}
