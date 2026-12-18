import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody } from "@/lib/api";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use a time like 09:00.");
const Body = z.object({
  name: z.string().trim().min(2, "Enter a program name.").max(80),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date."),
  dayCount: z.number().int().min(1, "At least 1 day.").max(60),
  startTime: hhmm, endTime: hhmm,
}).refine((b) => b.startTime < b.endTime, { message: "End time must be after start time.", path: ["endTime"] });

// One active program at a time: this edits it, or creates it if none exists.
export async function PUT(req: Request) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const d = body.data;
  const data = { name: d.name, startDate: new Date(`${d.startDate}T00:00:00Z`), dayCount: d.dayCount, startTime: d.startTime, endTime: d.endTime };
  const current = await prisma.program.findFirst({ where: { active: true }, orderBy: { startDate: "desc" } });
  const saved = current ? await prisma.program.update({ where: { id: current.id }, data }) : await prisma.program.create({ data: { ...data, active: true } });
  await audit(a.admin.id, current ? "program.update" : "program.create", "Program", saved.id, { before: current ? { name: current.name, startDate: current.startDate.toISOString().slice(0, 10), dayCount: current.dayCount, startTime: current.startTime, endTime: current.endTime } : undefined, after: d });
  return NextResponse.json({ ok: true });
}
