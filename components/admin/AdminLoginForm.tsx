"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Owl } from "@/components/parent/ui";

export default function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Could not sign in."); setBusy(false); return; }
    router.replace("/admin"); router.refresh();
  }

  const input = "mt-1 h-12 w-full rounded-2xl border-2 border-line bg-white px-4 text-base font-bold outline-none focus:border-primary focus:ring-4 focus:ring-primary-tint";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 p-6">
      <div className="flex items-center gap-3"><Owl size={56} /><div><p className="text-2xl font-extrabold">Little Scholars</p><p className="font-semibold text-muted">Admin sign in</p></div></div>
      <form onSubmit={submit} className="flex flex-col gap-3.5 rounded-3xl border border-line bg-white p-5">
        <label className="text-sm font-extrabold">Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
        <label className="text-sm font-extrabold">Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} /></label>
        {error && <p role="alert" className="rounded-2xl bg-pink-tint p-3 text-sm font-bold text-pink-dark">{error}</p>}
        <button disabled={busy || !email || !password} className="min-h-12 rounded-full bg-primary font-extrabold text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
