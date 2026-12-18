"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn, btnGhost, card, input } from "./ui";

async function send(method: string, url: string, body: unknown) {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, error: (data.error as string) ?? "Something went wrong." };
}

function Msg({ m }: { m: { ok: boolean; text: string } | null }) {
  return m ? <p role={m.ok ? "status" : "alert"} className={`rounded-xl p-2.5 text-sm font-bold ${m.ok ? "bg-mint-tint text-mint-dark" : "bg-pink-tint text-pink-dark"}`}>{m.text}</p> : null;
}

export function ProgramForm({ initial }: { initial: { name: string; startDate: string; dayCount: number; startTime: string; endTime: string } }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await send("PUT", "/api/admin/program", { ...v, dayCount: Number(v.dayCount) });
    setBusy(false); setMsg({ ok: r.ok, text: r.ok ? "Saved. The change is in the audit log." : r.error }); if (r.ok) router.refresh();
  }
  const lab = "text-sm font-extrabold";
  return (
    <form onSubmit={save} className={`${card} flex flex-col gap-3.5`}>
      <h2 className="text-lg font-extrabold">Program</h2>
      <label className={lab}>Program name<input className={`${input} mt-1`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className={lab}>Start date<input type="date" className={`${input} mt-1`} value={v.startDate} onChange={(e) => setV({ ...v, startDate: e.target.value })} /></label>
        <label className={lab}>Program days<input type="number" min={1} max={60} className={`${input} mt-1`} value={v.dayCount} onChange={(e) => setV({ ...v, dayCount: Number(e.target.value) })} /></label>
        <label className={lab}>Daily start<input type="time" className={`${input} mt-1`} value={v.startTime} onChange={(e) => setV({ ...v, startTime: e.target.value })} /></label>
        <label className={lab}>Daily end<input type="time" className={`${input} mt-1`} value={v.endTime} onChange={(e) => setV({ ...v, endTime: e.target.value })} /></label>
      </div>
      <Msg m={msg} />
      <button disabled={busy} className={`${btn} self-start`}>{busy ? "Saving…" : "Save program"}</button>
    </form>
  );
}

export function AnnouncementForm({ items }: { items: { id: string; title: string; body: string; when: string }[] }) {
  const router = useRouter();
  const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function post(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await send("POST", "/api/admin/announcements", { title, body });
    setBusy(false); if (r.ok) { setTitle(""); setBody(""); setMsg({ ok: true, text: "Posted. Parents see it on their home screen." }); router.refresh(); } else setMsg({ ok: false, text: r.error });
  }
  async function remove(id: string) { if (!confirm("Delete this announcement?")) return; await send("DELETE", "/api/admin/announcements", { id }); router.refresh(); }
  return (
    <section className={`${card} flex flex-col gap-3`}>
      <h2 className="text-lg font-extrabold">Announcements</h2>
      <form onSubmit={post} className="flex flex-col gap-2.5">
        <input className={input} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className={`${input} h-24 py-2.5`} placeholder="Message for parents" value={body} onChange={(e) => setBody(e.target.value)} />
        <Msg m={msg} />
        <button disabled={busy} className={`${btn} self-start`}>Post announcement</button>
      </form>
      <ul className="divide-y divide-line">{items.map((a) => <li key={a.id} className="flex items-start justify-between gap-3 py-2.5"><div><p className="font-extrabold">{a.title}</p><p className="text-sm font-semibold text-muted">{a.body} · {a.when}</p></div><button onClick={() => remove(a.id)} className="text-sm font-extrabold text-pink-dark underline">Delete</button></li>)}</ul>
    </section>
  );
}

export function DeviceList({ devices }: { devices: { id: string; name: string; seen: string }[] }) {
  const router = useRouter();
  async function revoke(id: string, name: string) { if (!confirm(`Remove "${name}"? That tablet stops working as a kiosk.`)) return; await send("DELETE", "/api/admin/kiosk-devices", { id }); router.refresh(); }
  return (
    <section className={card}>
      <h2 className="mb-1 text-lg font-extrabold">Kiosk tablets</h2>
      <p className="mb-3 text-sm font-semibold text-muted">To add one, open <b>/kiosk/pair</b> on the tablet and enter the pairing code.</p>
      {devices.length === 0 && <p className="font-semibold text-muted">No tablets paired yet.</p>}
      <ul className="divide-y divide-line">{devices.map((d) => <li key={d.id} className="flex items-center justify-between py-2.5"><span><b>{d.name}</b><span className="ml-2 text-sm font-semibold text-muted">last seen {d.seen}</span></span><button onClick={() => revoke(d.id, d.name)} className={btnGhost + " !min-h-9 !px-4 !text-sm"}>Remove</button></li>)}</ul>
    </section>
  );
}
