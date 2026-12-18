import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { requireKioskParent } from "@/lib/kiosk/api";
import { registeredChildren, statusOf, todayInfo, todayRows } from "@/lib/parent/attendance";

// Everything the kiosk needs after the parent passes the code: their children (with today's status and a small photo) and pickup list.
export async function GET(req: Request) {
  const who = await requireKioskParent(req);
  if ("res" in who) return who.res;
  const info = await todayInfo();
  const children = await registeredChildren(who.parentId);
  const rows = info ? await todayRows(children.map((c) => c.id), info.today) : new Map();
  const withPhoto = await prisma.child.findMany({ where: { id: { in: children.map((c) => c.id) } }, select: { id: true, photo: true } });
  const thumbs = new Map<string, string>();
  for (const c of withPhoto) {
    if (!c.photo) continue;
    const t = await sharp(c.photo).resize(160, 160, { fit: "cover" }).jpeg({ quality: 70 }).toBuffer();
    thumbs.set(c.id, `data:image/jpeg;base64,${t.toString("base64")}`);
  }
  const people = await prisma.pickupPerson.findMany({ where: { parentId: who.parentId, active: true }, orderBy: [{ primary: "desc" }, { createdAt: "asc" }], select: { id: true, name: true, relation: true, primary: true } });
  return NextResponse.json({
    phase: info?.phase ?? "none",
    children: children.map((c) => {
      const r = rows.get(c.id);
      return { id: c.id, name: c.name, status: statusOf(r), checkInAt: r?.checkInAt ?? null, checkOutAt: r?.checkOutAt ?? null, thumb: thumbs.get(c.id) ?? null };
    }),
    people,
  }, { headers: { "cache-control": "no-store" } });
}
