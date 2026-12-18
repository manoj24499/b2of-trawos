"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn, btnGhost, input } from "./ui";

export default function CorrectButton({ childId, name, date, current }: { childId: string; name: string; date: string; current: "in" | "out" | "not_in" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"in" | "out" | "not_in">(current === "not_in" ? "in" : current === "in" ? "out" : "in");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true); setError(null);
    const res = await fetch("/api/admin/attendance/correct", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ childId, date, status, reason, ...(time && status !== "not_in" ? { time } : {}) }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error ?? "Could not save."); return; }
    setOpen(false); setReason(""); setTime(""); router.refresh();
  }

  if (!open) return <button onClick={() => setOpen(true)} className={`${btnGhost} !min-h-9 !px-4 !text-sm`}>Correct</button>;
  return (
    <div role="dialog" aria-label={`Correct ${name}`} className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 text-left">
        <h3 className="text-xl font-extrabold">Correct {name}</h3>
        <p className="mb-4 text-sm font-semibold text-muted">Recorded in the audit log with your name and the reason.</p>
        <label className="text-sm font-extrabold">Change status to
          <select className={`${input} mt-1`} value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            {current !== "in" && <option value="in">Checked in</option>}{current !== "out" && <option value="out">Checked out</option>}{current !== "not_in" && <option value="not_in">Not arrived (absent)</option>}
          </select>
        </label>
        {status !== "not_in" && <label className="mt-3 block text-sm font-extrabold">Time (optional)<input type="time" className={`${input} mt-1`} value={time} onChange={(e) => setTime(e.target.value)} /></label>}
        <label className="mt-3 block text-sm font-extrabold">Reason<textarea className={`${input} mt-1 h-20 py-2.5`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this being changed?" /></label>
        {error && <p role="alert" className="mt-3 rounded-xl bg-pink-tint p-2.5 text-sm font-bold text-pink-dark">{error}</p>}
        <div className="mt-5 flex gap-3"><button disabled={busy || reason.trim().length < 5} onClick={save} className={btn}>{busy ? "Saving…" : "Save with audit entry"}</button><button onClick={() => setOpen(false)} className={btnGhost}>Cancel</button></div>
      </div>
    </div>
  );
}
