import { NextResponse } from "next/server";
import { getKioskDevice, kioskParentFromRequest } from "@/lib/kiosk/session";

export async function requireKiosk(): Promise<{ deviceId: string } | { res: NextResponse }> {
  const d = await getKioskDevice();
  return d ? { deviceId: d.id } : { res: NextResponse.json({ error: "This kiosk is not set up. Ask staff to pair it." }, { status: 401 }) };
}

export async function requireKioskParent(req: Request): Promise<{ deviceId: string; parentId: string } | { res: NextResponse }> {
  const k = await requireKiosk();
  if ("res" in k) return k;
  const parentId = await kioskParentFromRequest(req, k.deviceId);
  return parentId ? { deviceId: k.deviceId, parentId } : { res: NextResponse.json({ error: "Your session timed out. Please start again.", reason: "expired" }, { status: 401 }) };
}
