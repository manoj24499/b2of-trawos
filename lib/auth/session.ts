import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { isProductionRuntime } from "@/lib/isProduction";

export const PARENT_COOKIE = "ls_parent";
const MAX_AGE_S = 30 * 24 * 60 * 60;

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (isProductionRuntime() && (!s || s === "change-me" || s.length < 32)) {
    throw new Error("SESSION_SECRET must be set to a long random value in production");
  }
  return new TextEncoder().encode(s || "dev-only-secret-not-for-production");
}

export interface ParentSession {
  parentId: string;
  mobile: string;
}

export async function signParentToken(s: ParentSession): Promise<string> {
  return new SignJWT({ mobile: s.mobile })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.parentId)
    .setAudience("parent")
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(secret());
}

export async function verifyParentToken(token: string): Promise<ParentSession | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: "parent" });
    if (!payload.sub || typeof payload.mobile !== "string") return null;
    return { parentId: payload.sub, mobile: payload.mobile };
  } catch {
    return null;
  }
}

export async function setParentCookie(s: ParentSession): Promise<void> {
  (await cookies()).set(PARENT_COOKIE, await signParentToken(s), {
    httpOnly: true,
    secure: isProductionRuntime(),
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function clearParentCookie(): Promise<void> {
  (await cookies()).delete(PARENT_COOKIE);
}

export async function getParentSession(): Promise<ParentSession | null> {
  const token = (await cookies()).get(PARENT_COOKIE)?.value;
  return token ? verifyParentToken(token) : null;
}
