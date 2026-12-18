import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rateLimit";

export async function limitParentAction(parentId: string, action: string, max: number, windowMs = 60 * 60_000): Promise<NextResponse | null> {
  if (await isRateLimited(`parent-action:${action}:${parentId}`, windowMs, max)) {
    return NextResponse.json({ error: "Too many tries. Please wait a few minutes and try again." }, { status: 429 });
  }
  return null;
}
