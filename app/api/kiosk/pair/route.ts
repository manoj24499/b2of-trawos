import { NextResponse } from "next/server";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { setDeviceCookie } from "@/lib/kiosk/session";

const Body = z.object({ code: z.string().min(4).max(100), name: z.string().trim().min(2).max(60).default("Kiosk") });

// Until the admin screen can mint pairing codes, a staff-held KIOSK_PAIR_CODE pairs a device.
export async function POST(req: Request) {
  const expected = process.env.KIOSK_PAIR_CODE;
  if (!expected) return NextResponse.json({ error: "Kiosk pairing is not enabled on this server." }, { status: 503 });
  if (await isRateLimited(`kiosk-pair:${getClientIp(req)}`, 15 * 60_000, 10)) return NextResponse.json({ error: "Too many tries. Please wait." }, { status: 429 });
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const a = createHash("sha256").update(body.data.code).digest(), b = createHash("sha256").update(expected).digest();
  if (!timingSafeEqual(a, b)) return NextResponse.json({ error: "That pairing code is not right." }, { status: 401 });
  const device = await prisma.kioskDevice.create({ data: { name: body.data.name, tokenHash: createHash("sha256").update(randomBytes(32)).digest("hex") } });
  await setDeviceCookie(device.id);
  return NextResponse.json({ ok: true });
}
