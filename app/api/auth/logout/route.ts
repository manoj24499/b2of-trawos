import { NextResponse } from "next/server";
import { clearParentCookie } from "@/lib/auth/session";

export async function POST() {
  await clearParentCookie();
  return NextResponse.json({ ok: true });
}
