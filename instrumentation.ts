// Runs once when the server starts. In production a misconfigured server refuses to boot instead of running unsafely.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production") return;
  const problems: string[] = [];
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32 || secret === "change-me") problems.push("SESSION_SECRET must be a random string of at least 32 characters");
  if (!process.env.DATABASE_URL) problems.push("DATABASE_URL is not set");
  if (process.env.SMS_PROVIDER === "demo") console.warn("\n*** SMS_PROVIDER=demo: login codes are shown on screen. TESTING ONLY, never with real families. ***\n");
  else if (!process.env.SMS_PROVIDER || process.env.SMS_PROVIDER === "console") problems.push("SMS_PROVIDER must be a real provider (codes cannot be sent otherwise)");
  const pair = process.env.KIOSK_PAIR_CODE;
  if (pair && pair.length < 12) problems.push("KIOSK_PAIR_CODE must be at least 12 characters (or unset to disable pairing)");
  if (!process.env.APP_URL?.startsWith("https://")) problems.push("APP_URL must be an https:// address");
  if (problems.length) throw new Error(`Refusing to start:\n - ${problems.join("\n - ")}`);
}
