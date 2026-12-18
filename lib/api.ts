import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { PayloadTooLargeError, readJsonWithLimit } from "@/lib/readJsonBody";
import { getParentSession } from "@/lib/auth/session";

export async function parseBody<T>(req: Request, schema: ZodType<T>, maxBytes = 20_000): Promise<{ data: T } | { res: NextResponse }> {
  let json: unknown;
  try {
    json = await readJsonWithLimit(req, maxBytes);
  } catch (e) {
    return { res: NextResponse.json({ error: "Invalid request" }, { status: e instanceof PayloadTooLargeError ? 413 : 400 }) };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { res: NextResponse.json({ error: first?.message ?? "Please check the form.", field: first?.path[0] }, { status: 400 }) };
  }
  return { data: parsed.data };
}

export async function requireParent(): Promise<{ parentId: string } | { res: NextResponse }> {
  const s = await getParentSession();
  if (!s) return { res: NextResponse.json({ error: "Please sign in again." }, { status: 401 }) };
  return { parentId: s.parentId };
}
