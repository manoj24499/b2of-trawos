"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PairForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("Front desk");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const res = await fetch("/api/kiosk/pair", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, name }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error ?? "Could not pair this device."); setBusy(false); return; }
    router.replace("/kiosk");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-extrabold">Set up this kiosk</h1>
      <p className="font-semibold text-muted">Staff only. Enter the pairing code to turn this tablet into a check-in kiosk.</p>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className="text-sm font-extrabold">Device name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-base font-bold outline-none focus:border-primary" /></label>
        <label className="text-sm font-extrabold">Pairing code<input type="password" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-base font-bold outline-none focus:border-primary" /></label>
        {error && <p role="alert" className="rounded-2xl bg-pink-tint p-3 text-sm font-bold text-pink-dark">{error}</p>}
        <button disabled={busy || code.length < 4} className="min-h-14 rounded-full bg-primary text-lg font-extrabold text-white disabled:opacity-50">{busy ? "Pairing…" : "Pair this device"}</button>
      </form>
    </main>
  );
}
