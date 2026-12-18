import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";
import { statusOf } from "@/lib/parent/attendance";

const Body = z.object({
  childId: z.string().min(5),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["not_in", "in", "out"]),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:00.").optional(),
  reason: z.string().trim().min(5, "Write a reason (at least 5 characters).").max(300),
});
const ist = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00+05:30`);

// Staff correction of one child's day. Always recorded in the audit log with who, before/after and why.
export async function POST(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const { childId, date, status, time, reason } = body.data;
  const program = await prisma.program.findFirst({ where: { active: true }, orderBy: { startDate: "desc" } });
  const child = await prisma.child.findFirst({ where: { id: childId, consentAt: { not: null } }, select: { id: true, name: true } });
  if (!program || !child) return NextResponse.json({ error: "Child not found." }, { status: 404 });
  const day = new Date(`${date}T00:00:00Z`);
  const dayNumber = Math.round((day.getTime() - program.startDate.getTime()) / 86_400_000) + 1;
  if (dayNumber < 1 || dayNumber > program.dayCount) return NextResponse.json({ error: "That date is outside the program." }, { status: 400 });
  if (day.getTime() > Date.now() + 86_400_000) return NextResponse.json({ error: "You cannot correct a future day." }, { status: 400 });

  const row = await prisma.attendanceDay.findUnique({ where: { childId_date: { childId, date: day } } });
  const before = statusOf(row);
  if (before === status) return NextResponse.json({ error: "That is already the status." }, { status: 409 });
  const snap = (r: typeof row) => (r ? { status: statusOf(r), checkInAt: r.checkInAt?.toISOString() ?? null, checkOutAt: r.checkOutAt?.toISOString() ?? null } : { status: "not_in" });

  if (status === "not_in") {
    await prisma.attendanceDay.delete({ where: { id: row!.id } });
  } else if (status === "in") {
    const at = ist(date, time ?? program.startTime);
    if (row) await prisma.attendanceDay.update({ where: { id: row.id }, data: { checkOutAt: null, checkOutSource: null, collectedById: null, pickupCode: null } });
    else await prisma.attendanceDay.create({ data: { programId: program.id, childId, dayNumber, date: day, checkInAt: at, checkInSource: "ADMIN" } });
  } else {
    const at = ist(date, time ?? program.endTime);
    if (row) await prisma.attendanceDay.update({ where: { id: row.id }, data: { checkOutAt: at, checkOutSource: "ADMIN" } });
    else await prisma.attendanceDay.create({ data: { programId: program.id, childId, dayNumber, date: day, checkInAt: ist(date, program.startTime), checkInSource: "ADMIN", checkOutAt: at, checkOutSource: "ADMIN" } });
  }
  const after = await prisma.attendanceDay.findUnique({ where: { childId_date: { childId, date: day } } });
  await audit(a.admin.id, "attendance.correct", "AttendanceDay", `${childId}:${date}`, { before: { child: child.name, day: dayNumber, ...snap(row) }, after: snap(after), reason });
  return NextResponse.json({ ok: true });
}
