import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin/session";
import { audit } from "@/lib/admin/audit";
import { buildCsv, csvField as f, CSV_EXPORT_ROW_CAP } from "@/lib/csv";
import { statusOf } from "@/lib/parent/attendance";

const ist = (d: Date | null) => (d ? d.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour12: false }) : "");

export async function GET(req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const a = await requireAdmin();
  if ("res" in a) return a.res;
  const { kind } = await ctx.params;
  const url = new URL(req.url);
  let name: string, csv: string;

  if (kind === "attendance") {
    const date = url.searchParams.get("date") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "Bad date." }, { status: 400 });
    const rows = await prisma.attendanceDay.findMany({ where: { date: new Date(`${date}T00:00:00Z`) }, include: { child: { include: { parent: true } }, collectedBy: true }, orderBy: { child: { name: "asc" } }, take: CSV_EXPORT_ROW_CAP });
    name = `attendance-${date}`;
    csv = buildCsv("Child,Child code,Parent mobile,Status,Check-in,Check-in via,Check-out,Check-out via,Collected by", rows.map((r) => [r.child.name, r.child.code, r.child.parent.mobile, statusOf(r), ist(r.checkInAt), r.checkInSource ?? "", ist(r.checkOutAt), r.checkOutSource ?? "", r.collectedBy?.name ?? ""].map((v) => f(String(v))).join(",")));
  } else if (kind === "children") {
    const rows = await prisma.child.findMany({ where: { consentAt: { not: null } }, include: { parent: true }, orderBy: { code: "asc" }, take: CSV_EXPORT_ROW_CAP });
    name = "children";
    csv = buildCsv("Code,Child,Date of birth,Allergies,Medical notes,Parent,Parent mobile,Emergency contact,Emergency mobile", rows.map((c) => [c.code, c.name, c.dob.toISOString().slice(0, 10), c.allergies.join("; "), c.medicalNotes ?? "", c.parent.name ?? "", c.parent.mobile, c.parent.emergencyName ?? "", c.parent.emergencyMobile ?? ""].map((v) => f(String(v))).join(",")));
  } else if (kind === "audit") {
    const rows = await prisma.auditLog.findMany({ include: { admin: true }, orderBy: { at: "desc" }, take: CSV_EXPORT_ROW_CAP });
    name = "audit-log";
    csv = buildCsv("When (IST),Admin,Action,Entity,Entity id,Before,After,Reason", rows.map((r) => [ist(r.at), r.admin?.name ?? r.adminName ?? "", r.action, r.entity, r.entityId, JSON.stringify(r.before ?? ""), JSON.stringify(r.after ?? ""), r.reason ?? ""].map((v) => f(String(v))).join(",")));
  } else return NextResponse.json({ error: "Unknown export." }, { status: 404 });

  await audit(a.admin.id, "export", "Export", kind, { after: { file: name } });
  return new NextResponse(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}.csv"`, "cache-control": "no-store" } });
}
