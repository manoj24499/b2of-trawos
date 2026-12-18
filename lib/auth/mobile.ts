// Indian mobile numbers only for now. Stored as "+91XXXXXXXXXX".
export function normalizeMobile(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const digits = input.replace(/[\s\-()]/g, "").replace(/^\+?91/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export function maskMobile(mobile: string): string {
  return `${mobile.slice(0, 3)} ${mobile.slice(3, 8)} ${mobile.slice(8)}`;
}
