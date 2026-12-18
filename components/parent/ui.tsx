import Link from "next/link";
import { ChevronLeft, TriangleAlert } from "lucide-react";

export function Owl({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Hoot the owl mascot">
      <ellipse cx="60" cy="113" rx="30" ry="4.5" fill="#1e1245" opacity=".12" />
      <path d="M14 70q-6 22 10 32q-2-20 2-32z M106 70q6 22-10 32q2-20-2-32z" fill="#3e1fa8" />
      <path d="M22 64q0-38 38-38t38 38v24q0 20-38 20T22 88z" fill="#5b35d5" />
      <ellipse cx="60" cy="86" rx="22" ry="20" fill="#fff6e3" />
      <circle cx="45" cy="58" r="14" fill="#fff" /><circle cx="75" cy="58" r="14" fill="#fff" />
      <circle cx="47" cy="59" r="6.5" fill="#1e1245" /><circle cx="73" cy="59" r="6.5" fill="#1e1245" />
      <circle cx="49" cy="57" r="2.2" fill="#fff" /><circle cx="75" cy="57" r="2.2" fill="#fff" />
      <path d="M54 68h12l-6 11z" fill="#ffd23f" />
      <path d="M30 30l30-14 30 14-30 14z" fill="#58e2b8" /><path d="M46 38v10q14 8 28 0V38" fill="#2fb48d" />
      <path d="M90 30v16" stroke="#1e1245" strokeWidth="2" /><circle cx="90" cy="49" r="4.5" fill="#ffd23f" />
    </svg>
  );
}

/** Registration frame: back button, "Step n of 7" chip and the 7-segment progress bar. */
export function RegShell({ step, back, children }: { step: number; back: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-6 pt-5">
      <div className="flex h-12 items-center justify-between">
        <Link href={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-full border border-line bg-white"><ChevronLeft size={22} /></Link>
        <span className="rounded-full bg-sun-tint px-3.5 py-1 text-sm font-extrabold text-sun-dark">Step {step} of 7</span>
        <span className="w-11" />
      </div>
      <div className="mb-6 mt-3 flex gap-1.5" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={7}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={`h-2.5 flex-1 rounded-full ${i < step - 1 ? "bg-primary" : i === step - 1 ? "bg-mint" : "bg-line"}`} />
        ))}
      </div>
      {children}
    </main>
  );
}

export const inputBox = "flex h-14 items-center gap-2.5 rounded-2xl border-2 border-line bg-white px-4 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary-tint";
export const inputEl = "min-w-0 flex-1 bg-transparent text-base font-bold outline-none placeholder:font-semibold placeholder:text-muted/60";
export const primaryBtn = "flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-lg font-extrabold text-white disabled:opacity-50";
export const whiteBtn = "flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-line bg-white px-6 text-base font-extrabold";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-extrabold">{label}</span>
      {children}
      {error ? <span role="alert" className="text-sm font-bold text-pink-dark">{error}</span> : hint ? <span className="text-sm font-semibold text-muted">{hint}</span> : null}
    </label>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return <p role="alert" className="flex items-center gap-2 rounded-2xl bg-pink-tint p-3 text-sm font-bold text-pink-dark"><TriangleAlert size={18} className="shrink-0" />{children}</p>;
}

export async function postJson(url: string, method: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, data: { error: "No connection. Check your internet and try again." } };
  }
}

/** Frame for pages opened from Home: round back button and a yellow title chip. */
export function InnerShell({ title, back = "/parent", children }: { title: string; back?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-6 pt-5">
      <div className="mb-4 flex h-12 items-center justify-between">
        <Link href={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-full border border-line bg-white"><ChevronLeft size={22} /></Link>
        <span className="rounded-full bg-sun-tint px-4 py-1 text-[15px] font-extrabold text-sun-dark">{title}</span>
        <span className="w-11" />
      </div>
      {children}
    </main>
  );
}

export function ChildPhoto({ id, name, size = 54 }: { id: string; name: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/api/children/${id}/photo`} alt={`${name}'s photo`} width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full bg-mint-tint object-cover" />;
}
