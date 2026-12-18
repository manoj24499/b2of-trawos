"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Plus, X } from "lucide-react";
import { ErrorNote, Field, inputBox, inputEl, postJson, primaryBtn, whiteBtn } from "./ui";

type Person = { id: string; name: string; relation: string; primary: boolean };

export default function PickupStep({ initial }: { initial: Person[] }) {
  const router = useRouter();
  const [people, setPeople] = useState(initial);
  const [f, setF] = useState({ name: "", relation: "", mobile: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const err = (k: string) => (error?.field === k ? error.message : undefined);

  async function add() {
    setBusy(true); setError(null);
    const { ok, data } = await postJson("/api/pickup-people", "POST", f);
    setBusy(false);
    if (!ok) { setError({ message: String(data.error ?? "Something went wrong."), field: data.field as string | undefined }); return; }
    setPeople([...people, { id: String(data.id), name: f.name.trim(), relation: f.relation.trim(), primary: false }]);
    setF({ name: "", relation: "", mobile: "" });
  }

  async function remove(id: string) {
    const res = await fetch(`/api/pickup-people/${id}`, { method: "DELETE" });
    if (res.ok) setPeople(people.filter((p) => p.id !== id));
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">Who can pick up?</h1>
      <p className="mt-1.5 font-semibold text-muted">Only these people appear at check-out. You can change the list any time.</p>
      <ul className="mt-4 flex flex-col gap-2.5">
        {people.map((p) => (
          <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-primary-tint font-extrabold text-primary-dark">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-extrabold">{p.name}</span><span className="text-sm font-semibold text-muted">{p.relation}{p.primary ? ", you" : ""}</span></span>
            {p.primary ? <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-extrabold">Primary</span> : <button type="button" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)} className="flex size-11 items-center justify-center rounded-full text-muted"><X size={18} /></button>}
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => { e.preventDefault(); void add(); }} className="mt-4 flex flex-col gap-3 rounded-3xl border-2 border-dashed border-primary bg-primary-tint/60 p-4">
        <span className="font-extrabold">Add a person</span>
        <Field label="Name" error={err("name")}><span className={inputBox}><input className={inputEl} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></span></Field>
        <div className="flex gap-3">
          <div className="min-w-0 flex-1"><Field label="Relation" error={err("relation")}><span className={inputBox}><input className={inputEl} placeholder="Grandmother" value={f.relation} onChange={(e) => setF({ ...f, relation: e.target.value })} /></span></Field></div>
          <div className="min-w-0 flex-[1.2]"><Field label="Mobile" error={err("mobile")}><span className={inputBox}><input className={inputEl} inputMode="numeric" value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} /></span></Field></div>
        </div>
        {error && !error.field && <ErrorNote>{error.message}</ErrorNote>}
        <button disabled={busy || !f.name || !f.relation || !f.mobile} className={whiteBtn}><Plus size={18} />Add to list</button>
      </form>
      <div className="mt-auto pt-5"><button type="button" className={primaryBtn} onClick={() => router.push("/parent/register/consent")}>Continue<ChevronRight size={20} /></button></div>
    </div>
  );
}
