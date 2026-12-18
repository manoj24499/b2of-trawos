"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Heart, Phone, User } from "lucide-react";
import { ErrorNote, Field, inputBox, inputEl, postJson, primaryBtn } from "./ui";

type Initial = { name: string; relation: string; emergencyName: string; emergencyMobile: string; mobile: string };

export default function ParentForm({ initial, editing = false }: { initial: Initial; editing?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const set = (k: keyof Initial) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const err = (f: string) => (error?.field === f ? error.message : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { ok, data } = await postJson("/api/parent/profile", "PUT", { name: v.name, relation: v.relation, emergencyName: v.emergencyName, emergencyMobile: v.emergencyMobile });
    if (!ok) { setError({ message: String(data.error ?? "Something went wrong."), field: data.field as string | undefined }); setBusy(false); return; }
    if (editing) { router.push("/parent/profile"); router.refresh(); } else router.push("/parent/register/child");
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">About you</h1>
      <p className="mt-1.5 font-semibold text-muted">{editing ? "Update your details. Your mobile number cannot be changed here." : "The parent or guardian managing this registration."}</p>
      <div className="mt-5 flex flex-col gap-4">
        <Field label="Full name" error={err("name")}><span className={inputBox}><User size={20} className="text-primary" /><input className={inputEl} autoComplete="name" value={v.name} onChange={set("name")} /></span></Field>
        <Field label="Relationship to child" error={err("relation")}>
          <span className={inputBox}><Heart size={20} className="text-primary" />
            <select className={inputEl} value={v.relation} onChange={set("relation")}><option value="">Choose…</option><option>Mother</option><option>Father</option><option>Guardian</option></select>
          </span>
        </Field>
        <Field label="Mobile number"><span className="flex h-14 items-center justify-between rounded-2xl bg-mint-tint px-4 font-bold"><span className="flex items-center gap-2.5"><Phone size={20} className="text-primary" />{v.mobile}</span><span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-extrabold">Verified</span></span></Field>
        <h2 className="mt-1 text-lg font-extrabold">Emergency contact <span className="ml-1 rounded-full bg-sun-tint px-2 py-0.5 text-xs text-sun-dark">Someone else</span></h2>
        <Field label="Contact name" error={err("emergencyName")}><span className={inputBox}><input className={inputEl} value={v.emergencyName} onChange={set("emergencyName")} /></span></Field>
        <Field label="Contact mobile" error={err("emergencyMobile")}><span className={inputBox}><Phone size={20} className="text-primary" /><input className={inputEl} inputMode="numeric" autoComplete="off" value={v.emergencyMobile} onChange={set("emergencyMobile")} placeholder="98450 55610" /></span></Field>
      </div>
      {error && !error.field && <div className="mt-4"><ErrorNote>{error.message}</ErrorNote></div>}
      <div className="mt-auto pt-5"><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Continue"}<ChevronRight size={20} /></button></div>
    </form>
  );
}
