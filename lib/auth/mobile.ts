// Indian mobile numbers only for now. Stored as "+91XXXXXXXXXX".
export function normalizeMobile(input: unknown): string | null {
  if (typeof input !== "string") return null;
  let digits = input.replace(/[\s\-()]/g, "");
  // Strip a country code only when the number is longer than 10 digits (a real number can itself start with 91).
  if (digits.length > 10) digits = digits.replace(/^\+?91/, "").replace(/^0/, "");
  digits = digits.replace(/^\+/, "");
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export function maskMobile(mobile: string): string {
  return `${mobile.slice(0, 3)} ${mobile.slice(3, 8)} ${mobile.slice(8)}`;
}
