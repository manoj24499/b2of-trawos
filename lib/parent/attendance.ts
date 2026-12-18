import { prisma } from "@/lib/prisma";
import { todayDateOnlyIST } from "@/lib/istTime";
import { activeProgram } from "@/lib/parent/program";

const DAY_MS = 86_400_000;

export type Phase = "before" | "during" | "after";
export type ChildStatus = "not_in" | "in" | "out";

export async function todayInfo() {
  const program = await activeProgram();
  if (!program) return null;
  const today = todayDateOnlyIST();
  const dayNumber = Math.round((today.getTime() - program.startDate.getTime()) / DAY_MS) + 1;
  const phase: Phase = dayNumber < 1 ? "before" : dayNumber > program.dayCount ? "after" : "during";
  return { program, today, dayNumber, phase };
}

export const statusOf = (row: { checkInAt: Date | null; checkOutAt: Date | null } | null | undefined): ChildStatus =>
  !row?.checkInAt ? "not_in" : row.checkOutAt ? "out" : "in";

export function istClock(d: Date): string {
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase();
}

export async function registeredChildren(parentId: string) {
  return prisma.child.findMany({ where: { parentId, consentAt: { not: null } }, orderBy: { createdAt: "asc" } });
}

export async function todayRows(childIds: string[], today: Date) {
  const rows = await prisma.attendanceDay.findMany({ where: { childId: { in: childIds }, date: today } });
  return new Map(rows.map((r) => [r.childId, r]));
}

type Fail = { ok: false; error: string; status: number };

export type Source = "PHONE" | "KIOSK";

export async function checkIn(parentId: string, childId: string, photoBytes: Uint8Array<ArrayBuffer>, source: Source = "PHONE"): Promise<{ ok: true; at: Date } | Fail> {
  const info = await todayInfo();
  if (!info || info.phase !== "during") return { ok: false, error: info?.phase === "before" ? "The program has not started yet." : "The program has finished.", status: 400 };
  const child = await prisma.child.findFirst({ where: { id: childId, parentId, consentAt: { not: null } }, select: { id: true } });
  if (!child) return { ok: false, error: "Child not found.", status: 404 };
  const now = new Date();
  try {
    await prisma.attendanceDay.create({
      data: { programId: info.program.id, childId, dayNumber: info.dayNumber, date: info.today, checkInAt: now, checkInSource: source, checkInPhoto: photoBytes, checkInPhotoMime: "image/jpeg" },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, error: "Already checked in today.", status: 409 };
    throw e;
  }
  return { ok: true, at: now };
}

export async function checkOut(parentId: string, childId: string, pickupPersonId: string, source: Source = "PHONE"): Promise<{ ok: true; at: Date; collector: { name: string; mobile: string }; code: string } | Fail> {
  const info = await todayInfo();
  if (!info || info.phase !== "during") return { ok: false, error: "There is no program today.", status: 400 };
  const [child, person] = await Promise.all([
    prisma.child.findFirst({ where: { id: childId, parentId, consentAt: { not: null } }, select: { id: true } }),
    prisma.pickupPerson.findFirst({ where: { id: pickupPersonId, parentId, active: true } }),
  ]);
  if (!child) return { ok: false, error: "Child not found.", status: 404 };
  if (!person) return { ok: false, error: "Choose someone from your pickup list.", status: 400 };
  const row = await prisma.attendanceDay.findUnique({ where: { childId_date: { childId, date: info.today } } });
  if (!row?.checkInAt) return { ok: false, error: "This child has not been checked in today.", status: 400 };
  if (row.checkOutAt) return { ok: false, error: "Already checked out today.", status: 409 };
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const now = new Date();
  const res = await prisma.attendanceDay.updateMany({
    where: { id: row.id, checkOutAt: null },
    data: { checkOutAt: now, checkOutSource: source, collectedById: person.id, pickupCode: code },
  });
  if (res.count !== 1) return { ok: false, error: "Already checked out today.", status: 409 };
  return { ok: true, at: now, collector: { name: person.name, mobile: person.mobile }, code };
}

/** Tell the person collecting. Best effort: the check-out is already recorded. */
export async function notifyCollector(r: { at: Date; collector: { mobile: string }; code: string }) {
  const { sendSms } = await import("@/lib/sms");
  await sendSms(r.collector.mobile, `Little Scholars: your child was checked out at ${istClock(r.at)}. Pickup code ${r.code}. Show it to staff if asked.`).catch((e) => console.error("pickup sms failed", e));
}
