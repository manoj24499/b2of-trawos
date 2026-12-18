import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isProductionRuntime } from "@/lib/isProduction";

export const ADMIN_COOKIE = "ls_admin";
const MAX_AGE_S = 12 * 60 * 60;

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (isProductionRuntime() && (!s || s === "change-me" || s.length < 32)) throw new Error("SESSION_SECRET must be set in production");
  return new TextEncoder().encode(s || "dev-only-secret-not-for-production");
}

export async function setAdminCookie(adminId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(adminId).setAudience("admin").setIssuedAt().setExpirationTime(`${MAX_AGE_S}s`).sign(secret());
  (await cookies()).set(ADMIN_COOKIE, token, { httpOnly: true, secure: isProductionRuntime(), sameSite: "strict", path: "/", maxAge: MAX_AGE_S });
}

export async function clearAdminCookie() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function getAdmin() {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: "admin" });
    if (!payload.sub) return null;
    return await prisma.adminUser.findUnique({ where: { id: payload.sub }, select: { id: true, name: true, email: true, role: true } });
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<{ admin: { id: string; name: string; email: string } } | { res: NextResponse }> {
  const admin = await getAdmin();
  return admin ? { admin } : { res: NextResponse.json({ error: "Please sign in again." }, { status: 401 }) };
}
