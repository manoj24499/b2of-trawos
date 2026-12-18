export const card = "rounded-3xl border border-line bg-white p-5";
export const input = "h-11 w-full rounded-xl border-2 border-line bg-white px-3.5 text-[15px] font-bold outline-none focus:border-primary focus:ring-4 focus:ring-primary-tint";
export const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[15px] font-extrabold text-white disabled:opacity-50";
export const btnGhost = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-line bg-white px-5 text-[15px] font-extrabold";

export function Title({ children, sub, right }: { children: React.ReactNode; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div><h1 className="text-3xl font-extrabold tracking-tight">{children}</h1>{sub && <p className="mt-1 font-semibold text-muted">{sub}</p>}</div>
      {right}
    </div>
  );
}

const CHIP = { in: "bg-mint-tint text-mint-dark", out: "bg-primary-tint text-primary-dark", not_in: "bg-sun-tint text-sun-dark" } as const;
const LABEL = { in: "Checked in", out: "Checked out", not_in: "Not arrived" } as const;
export function StatusChip({ status }: { status: "in" | "out" | "not_in" }) {
  return <span className={`inline-block rounded-full px-3 py-1 text-[13px] font-extrabold ${CHIP[status]}`}>{LABEL[status]}</span>;
}

export const fmtClock = (d: Date | null) => (d ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase() : "");
export const iso = (d: Date) => d.toISOString().slice(0, 10);
