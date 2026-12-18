import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function audit(adminId: string, action: string, entity: string, entityId: string, opts: { before?: Prisma.InputJsonValue; after?: Prisma.InputJsonValue; reason?: string } = {}) {
  await prisma.auditLog.create({ data: { adminId, action, entity, entityId, before: opts.before, after: opts.after, reason: opts.reason } });
}
