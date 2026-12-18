"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Check, ChevronRight, User } from "lucide-react";
import { ErrorNote, Field, inputBox, inputEl, postJson, primaryBtn } from "./ui";

const OPTIONS = ["Peanuts", "Dairy", "Gluten", "Eggs", "Other"];

function ageFrom(dob: string): number | null {
  const d = new Date(`${dob}T00:00:00Z`);
  if (!dob || Number.isNaN(d.getTime())) return null;
  const n = new Date();
  let a = n.getUTCFullYear() - d.getUTCFullYear();
  if (n.getUTCMonth() < d.getUTCMonth() || (n.getUTCMonth() === d.getUTCMonth() && n.getUTCDate() < d.getUTCDate())) a--;
  return a;
}

export default function ChildForm({ initial, editId }: { initial: { name: string; dob: string; allergies: string[]; medicalNotes: string }; editId?: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const err = (f: string) => (error?.field === f ? error.message : undefined);
  const age = ageFrom(v.dob);
  const toggle = (o: string) => setV({ ...v, allergies: v.allergies.includes(o) ? v.allergies.filter((x) => x !== o) : [...v.allergies, o] });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { ok, data } = editId ? await postJson(`/api/children/${editId}`, "PUT", v) : await postJson("/api/children", "POST", v);
    if (!ok) { setError({ message: String(data.error ?? "Something went wrong."), field: data.field as string | undefined }); setBusy(false); return; }
    if (editId) { router.push("/parent/profile"); router.refresh(); } else router.push("/parent/register/photo");
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">Your child</h1>
      <p className="mt-1.5 font-semibold text-muted">Tell us about who is joining the 15-day program.</p>
      <div className="mt-5 flex flex-col gap-4">
        <Field label="Child's full name" error={err("name")}><span className={inputBox}><User size={20} className="text-primary" /><input className={inputEl} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></span></Field>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1"><Field label="Date of birth" error={err("dob")}><span className={inputBox}><Calendar size={20} className="text-primary" /><input type="date" className={inputEl} max={new Date().toISOString().slice(0, 10)} value={v.dob} onChange={(e) => setV({ ...v, dob: e.target.value })} /></span></Field></div>
          <div className="w-24"><Field label="Age"><span className="flex h-14 items-center rounded-2xl bg-primary-tint px-4 font-extrabold" aria-live="polite">{age !== null && age >= 0 ? age : "–"}</span></Field></div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-extrabold">Allergies <span className="font-bold text-muted">(tick any)</span></span>
          <div className="flex flex-wrap gap-2">
            {OPTIONS.map((o) => {
              const on = v.allergies.includes(o);
              return <button type="button" key={o} aria-pressed={on} onClick={() => toggle(o)} className={`flex min-h-11 items-center gap-1.5 rounded-full border-2 px-4 text-sm font-extrabold ${on ? "border-pink-dark bg-pink-tint text-pink-dark" : "border-line bg-white"}`}>{on && <Check size={14} strokeWidth={3.4} />}{o}</button>;
            })}
          </div>
        </div>
        <Field label="Medical notes (optional)" error={err("medicalNotes")}>
          <textarea rows={3} maxLength={500} value={v.medicalNotes} onChange={(e) => setV({ ...v, medicalNotes: e.target.value })} placeholder="Anything staff should know, such as an inhaler." className="w-full resize-none rounded-2xl border-2 border-line bg-white px-4 py-3 text-base font-bold outline-none focus:border-primary focus:ring-4 focus:ring-primary-tint" />
        </Field>
      </div>
      {error && !error.field && <div className="mt-4"><ErrorNote>{error.message}</ErrorNote></div>}
      <div className="mt-auto pt-5"><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Continue"}<ChevronRight size={20} /></button></div>
    </form>
  );
}
