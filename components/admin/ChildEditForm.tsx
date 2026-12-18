"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn, card, input } from "./ui";

const OPTIONS = ["Peanuts", "Dairy", "Gluten", "Eggs", "Other"];

export default function ChildEditForm({ id, initial }: { id: string; initial: { name: string; dob: string; allergies: string[]; medicalNotes: string } }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const toggle = (o: string) => setV({ ...v, allergies: v.allergies.includes(o) ? v.allergies.filter((x) => x !== o) : [...v.allergies, o] });

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const res = await fetch(`/api/admin/children/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...v, reason }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setMsg({ ok: false, text: data.error ?? "Could not save." }); return; }
    setReason(""); setMsg({ ok: true, text: "Saved. The change is in the audit log." }); router.refresh();
  }

  const lab = "text-sm font-extrabold";
  return (
    <form onSubmit={save} className={`${card} flex flex-col gap-3.5`}>
      <h2 className="text-lg font-extrabold">Details</h2>
      <label className={lab}>Full name<input className={`${input} mt-1`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <label className={lab}>Date of birth<input type="date" className={`${input} mt-1`} value={v.dob} onChange={(e) => setV({ ...v, dob: e.target.value })} /></label>
      <div><span className={lab}>Allergies</span>
        <div className="mt-1.5 flex flex-wrap gap-2">{OPTIONS.map((o) => { const on = v.allergies.includes(o); return <button type="button" key={o} aria-pressed={on} onClick={() => toggle(o)} className={`min-h-10 rounded-full border-2 px-4 text-sm font-extrabold ${on ? "border-pink-dark bg-pink-tint text-pink-dark" : "border-line bg-white"}`}>{o}</button>; })}</div>
      </div>
      <label className={lab}>Medical notes<textarea className={`${input} mt-1 h-20 py-2.5`} maxLength={500} value={v.medicalNotes} onChange={(e) => setV({ ...v, medicalNotes: e.target.value })} /></label>
      <label className={lab}>Reason for the change<input className={`${input} mt-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this being changed?" /></label>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-xl p-2.5 text-sm font-bold ${msg.ok ? "bg-mint-tint text-mint-dark" : "bg-pink-tint text-pink-dark"}`}>{msg.text}</p>}
      <button disabled={busy || reason.trim().length < 5} className={`${btn} self-start`}>{busy ? "Saving…" : "Save with audit entry"}</button>
    </form>
  );
}
