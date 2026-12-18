"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Pencil, Plus, X } from "lucide-react";
import { ErrorNote, Field, inputBox, inputEl, postJson, primaryBtn } from "./ui";

type Person = { id: string; name: string; relation: string; mobile: string; primary: boolean };
const blank = { name: "", relation: "", mobile: "" };

export default function PickupManager({ initial }: { initial: Person[] }) {
  const router = useRouter();
  const [people, setPeople] = useState(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [f, setF] = useState(blank);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const err = (k: string) => (error?.field === k ? error.message : undefined);
  const pretty = (m: string) => `${m.slice(0, 3)} ${m.slice(3, 8)} ${m.slice(8)}`;

  async function save() {
    setBusy(true); setError(null);
    const { ok, data } = editing ? await postJson(`/api/pickup-people/${editing}`, "PUT", f) : await postJson("/api/pickup-people", "POST", f);
    setBusy(false);
    if (!ok) { setError({ message: String(data.error ?? "Something went wrong."), field: data.field as string | undefined }); return; }
    setF(blank); setEditing(null); setOpen(false);
    router.refresh();
    // refresh server data into local state
    const fresh = await fetch("/api/pickup-people").then((r) => r.json()).catch(() => null);
    if (fresh?.people) setPeople(fresh.people);
  }

  async function remove(id: string) {
    if (!confirm("Remove this person from your pickup list?")) return;
    const res = await fetch(`/api/pickup-people/${id}`, { method: "DELETE" });
    if (res.ok) setPeople(people.filter((p) => p.id !== id));
  }

  return (
    <div className="flex flex-1 flex-col">
      <p className="font-semibold text-muted">Only these people can collect your children at check-out.</p>
      <ul className="mt-4 flex flex-col gap-2.5">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-tint font-extrabold text-primary-dark">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[17px] font-extrabold">{p.name}</span><span className="block truncate text-sm font-semibold text-muted">{p.relation} · {pretty(p.mobile)}</span></span>
            {p.primary ? <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-extrabold">Primary</span> : (
              <>
                <button aria-label={`Edit ${p.name}`} onClick={() => { setEditing(p.id); setF({ name: p.name, relation: p.relation, mobile: p.mobile.replace("+91", "") }); setOpen(true); setError(null); }} className="flex size-11 items-center justify-center rounded-full bg-primary-tint text-primary-dark"><Pencil size={17} /></button>
                <button aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)} className="flex size-11 items-center justify-center rounded-full text-muted"><X size={18} /></button>
              </>
            )}
          </li>
        ))}
      </ul>
      {open ? (
        <form onSubmit={(e) => { e.preventDefault(); void save(); }} className="mt-3.5 flex flex-col gap-3 rounded-3xl border-2 border-dashed border-primary bg-primary-tint/60 p-4">
          <span className="font-extrabold">{editing ? "Edit person" : "Add a person"}</span>
          <Field label="Name" error={err("name")}><span className={inputBox}><input className={inputEl} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></span></Field>
          <div className="flex gap-3">
            <div className="min-w-0 flex-1"><Field label="Relation" error={err("relation")}><span className={inputBox}><input className={inputEl} value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })} /></span></Field></div>
            <div className="min-w-0 flex-[1.2]"><Field label="Mobile" error={err("mobile")}><span className={inputBox}><input className={inputEl} inputMode="numeric" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} /></span></Field></div>
          </div>
          {error && !error.field && <ErrorNote>{error.message}</ErrorNote>}
          <div className="flex gap-2.5">
            <button type="button" onClick={() => { setOpen(false); setEditing(null); setF(blank); setError(null); }} className="flex min-h-12 flex-1 items-center justify-center rounded-full border-2 border-line bg-white font-extrabold">Cancel</button>
            <button disabled={busy} className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-primary font-extrabold text-white disabled:opacity-50">{busy ? "Saving…" : "Save"}</button>
          </div>
        </form>
      ) : (
        <button onClick={() => { setOpen(true); setEditing(null); setF(blank); }} className="mt-3.5 flex min-h-16 items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed border-primary bg-primary-tint text-[17px] font-extrabold text-primary-dark"><Plus size={22} strokeWidth={3} />Add a person</button>
      )}
      <p className="mt-auto flex items-center gap-3 rounded-2xl bg-sun-tint p-3 text-sm font-bold"><Lock size={20} className="shrink-0" />Changes apply from the next check-out. Only people on this list can be chosen.</p>
    </div>
  );
}
