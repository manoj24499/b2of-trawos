import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { isProductionRuntime } from "@/lib/isProduction";

export const KIOSK_COOKIE = "ls_kiosk";
const DEVICE_MAX_AGE_S = 365 * 24 * 60 * 60;
const PARENT_TOKEN_TTL = "10m";

function secret(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (isProductionRuntime() && (!s || s === "change-me" || s.length < 32)) throw new Error("SESSION_SECRET must be set in production");
  return new TextEncoder().encode(s || "dev-only-secret-not-for-production");
}

/** Pairs this browser as a kiosk device (cookie). Revoke a device by deleting its KioskDevice row. */
export async function setDeviceCookie(deviceId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(deviceId).setAudience("kiosk-device").setIssuedAt().setExpirationTime(`${DEVICE_MAX_AGE_S}s`).sign(secret());
  (await cookies()).set(KIOSK_COOKIE, token, { httpOnly: true, secure: isProductionRuntime(), sameSite: "strict", path: "/", maxAge: DEVICE_MAX_AGE_S });
}

export async function getKioskDevice(): Promise<{ id: string; name: string } | null> {
  const token = (await cookies()).get(KIOSK_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: "kiosk-device" });
    if (!payload.sub) return null;
    const device = await prisma.kioskDevice.findUnique({ where: { id: payload.sub }, select: { id: true, name: true } });
    if (device) await prisma.kioskDevice.update({ where: { id: device.id }, data: { lastSeen: new Date() } }).catch(() => {});
    return device;
  } catch {
    return null;
  }
}

/** Short-lived token proving one parent passed the daily code on this kiosk. Held in memory by the kiosk page. */
export async function signKioskParentToken(deviceId: string, parentId: string): Promise<string> {
  return new SignJWT({ device: deviceId }).setProtectedHeader({ alg: "HS256" }).setSubject(parentId).setAudience("kiosk-parent").setIssuedAt().setExpirationTime(PARENT_TOKEN_TTL).sign(secret());
}

export async function kioskParentFromRequest(req: Request, deviceId: string): Promise<string | null> {
  const m = /^Bearer (.+)$/.exec(req.headers.get("authorization") ?? "");
  if (!m) return null;
  try {
    const { payload } = await jwtVerify(m[1], secret(), { audience: "kiosk-parent" });
    return payload.sub && payload.device === deviceId ? payload.sub : null;
  } catch {
    return null;
  }
}
