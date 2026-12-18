import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const OTP_TTL_MS = 5 * 60_000;
export const OTP_MAX_ATTEMPTS = 3;
export const OTP_RESEND_COOLDOWN_MS = 30_000;

function key(): string {
  return process.env.SESSION_SECRET || "dev-only-secret-not-for-production";
}

export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashCode(mobile: string, purpose: string, code: string): string {
  return createHmac("sha256", key()).update(`${purpose}:${mobile}:${code}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export type IssueResult = { ok: true; code: string; retryAfterMs?: undefined } | { ok: false; retryAfterMs: number };

/** Creates a fresh code and invalidates earlier unused ones. Enforces the resend cooldown. */
export async function issueOtp(mobile: string, purpose: "LOGIN" | "PICKUP" | "KIOSK"): Promise<IssueResult> {
  const last = await prisma.otpCode.findFirst({ where: { mobile, purpose }, orderBy: { createdAt: "desc" } });
  if (last) {
    const wait = last.createdAt.getTime() + OTP_RESEND_COOLDOWN_MS - Date.now();
    if (wait > 0) return { ok: false, retryAfterMs: wait };
  }
  const code = generateCode();
  await prisma.$transaction([
    prisma.otpCode.updateMany({ where: { mobile, purpose, usedAt: null }, data: { usedAt: new Date() } }),
    prisma.otpCode.create({
      data: { mobile, purpose, codeHash: hashCode(mobile, purpose, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
    }),
  ]);
  return { ok: true, code };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "no_code" | "expired" | "locked" | "wrong"; triesLeft?: number };

export async function verifyOtp(mobile: string, purpose: "LOGIN" | "PICKUP" | "KIOSK", code: string): Promise<VerifyResult> {
  const row = await prisma.otpCode.findFirst({ where: { mobile, purpose, usedAt: null }, orderBy: { createdAt: "desc" } });
  if (!row) return { ok: false, reason: "no_code" };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, reason: "expired" };
  if (row.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: "locked", triesLeft: 0 };

  if (!safeEqual(row.codeHash, hashCode(mobile, purpose, code))) {
    const updated = await prisma.otpCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
    const triesLeft = Math.max(0, OTP_MAX_ATTEMPTS - updated.attempts);
    return { ok: false, reason: triesLeft === 0 ? "locked" : "wrong", triesLeft };
  }
  // Single use: only the request that flips usedAt wins.
  const claimed = await prisma.otpCode.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  return claimed.count === 1 ? { ok: true } : { ok: false, reason: "no_code" };
}
