"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn, btnGhost, card, input } from "./ui";

async function send(method: string, body: unknown) {
  const res = await fetch("/api/admin/admins", { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, error: (data.error as string) ?? "Something went wrong." };
}

export default function AdminManager({ admins, me }: { admins: { id: string; name: string; email: string; created: string }[]; me: string }) {
  const router = useRouter();
  const [v, setV] = useState({ name: "", email: "", password: "" });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await send("POST", v); setBusy(false);
    if (r.ok) { setV({ name: "", email: "", password: "" }); setMsg({ ok: true, text: "Admin added. Share the password with them privately." }); router.refresh(); } else setMsg({ ok: false, text: r.error });
  }
  async function reset(id: string, name: string) {
    const password = prompt(`New password for ${name} (at least 12 characters):`);
    if (!password) return;
    const r = await send("PUT", { id, password }); setMsg({ ok: r.ok, text: r.ok ? `Password reset for ${name}.` : r.error });
  }
  async function remove(id: string, name: string) {
    if (!confirm(`Remove ${name}? They can no longer sign in. Their past actions stay in the audit log.`)) return;
    const r = await send("DELETE", { id }); if (r.ok) router.refresh(); else setMsg({ ok: false, text: r.error });
  }

  return (
    <div className="grid grid-cols-2 items-start gap-4">
      <section className={card}>
        <h2 className="mb-2 text-lg font-extrabold">Admins</h2>
        <ul className="divide-y divide-line">
          {admins.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-3">
              <span className="min-w-0 leading-tight"><span className="block truncate font-extrabold">{a.name}{a.id === me && <span className="ml-2 rounded-full bg-mint-tint px-2 py-0.5 text-xs text-mint-dark">You</span>}</span><span className="text-sm font-semibold text-muted">{a.email} · since {a.created}</span></span>
              <span className="flex shrink-0 gap-2"><button onClick={() => reset(a.id, a.name)} className={`${btnGhost} !min-h-9 !px-3.5 !text-sm`}>Reset password</button>{a.id !== me && <button onClick={() => remove(a.id, a.name)} className={`${btnGhost} !min-h-9 !px-3.5 !text-sm !text-pink-dark`}>Remove</button>}</span>
            </li>
          ))}
        </ul>
      </section>
      <form onSubmit={add} className={`${card} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Add an admin</h2>
        <input className={input} placeholder="Full name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <input className={input} type="email" placeholder="Email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        <input className={input} type="password" autoComplete="new-password" placeholder="Password (12+ characters)" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
        {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-xl p-2.5 text-sm font-bold ${msg.ok ? "bg-mint-tint text-mint-dark" : "bg-pink-tint text-pink-dark"}`}>{msg.text}</p>}
        <button disabled={busy || !v.name || !v.email || v.password.length < 12} className={`${btn} self-start`}>Add admin</button>
      </form>
    </div>
  );
}
