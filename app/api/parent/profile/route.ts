import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseBody, requireParent } from "@/lib/api";
import { normalizeMobile } from "@/lib/auth/mobile";

const Body = z.object({
  name: z.string().trim().min(2, "Enter your full name.").max(80),
  relation: z.enum(["Mother", "Father", "Guardian"], { message: "Choose your relationship to the child." }),
  emergencyName: z.string().trim().min(2, "Enter an emergency contact name.").max(80),
  emergencyMobile: z.string().transform((v) => normalizeMobile(v)).refine((v): v is string => !!v, "Enter a valid emergency mobile number."),
});

export async function PUT(req: Request) {
  const who = await requireParent();
  if ("res" in who) return who.res;
  const body = await parseBody(req, Body);
  if ("res" in body) return body.res;
  const parent = await prisma.parent.findUniqueOrThrow({ where: { id: who.parentId } });
  if (body.data.emergencyMobile === parent.mobile) {
    return NextResponse.json({ error: "The emergency contact must be a different number from yours.", field: "emergencyMobile" }, { status: 400 });
  }
  await prisma.parent.update({ where: { id: who.parentId }, data: body.data });
  return NextResponse.json({ ok: true });
}
