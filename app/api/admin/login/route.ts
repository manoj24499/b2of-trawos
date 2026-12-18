import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { setAdminCookie } from "@/lib/admin/session";

const Body = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = "$2b$10$CwTycUXWue0Thq9StjUM0uJ8.2zQZ3p0Y0Yl4Gm9c2yJ3zq8K1b2y";

export async function POST(req: Request) {
  const body = await parseBody(req, Body, 2_000);
  if ("res" in body) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
  const { email, password } = body.data;
  if ((await isRateLimited(`admin-login-ip:${getClientIp(req)}`, 15 * 60_000, 20)) || (await isRateLimited(`admin-login-email:${email}`, 15 * 60_000, 8))) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  }
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !ok) return NextResponse.json({ error: "Email or password is not right." }, { status: 401 });
  await setAdminCookie(admin.id);
  return NextResponse.json({ ok: true });
}
