"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LogOut, ShieldCheck } from "lucide-react";
import { ErrorNote, postJson, primaryBtn } from "./ui";

type Person = { id: string; name: string; relation: string; primary: boolean };

export default function CheckOutFlow({ childId, childName, people }: { childId: string; childName: string; people: Person[] }) {
  const router = useRouter();
  const [sel, setSel] = useState(people[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true); setError(null);
    const { ok, data } = await postJson("/api/attendance/check-out", "POST", { childId, pickupPersonId: sel });
    if (!ok) { setError(String(data.error ?? "Something went wrong.")); setBusy(false); return; }
    router.push(`/parent/check-out/done?child=${childId}`);
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">Who is collecting {childName}?</h1>
      <p className="mt-1.5 font-semibold text-muted">Only your approved people are listed.</p>
      <div className="mt-4 flex flex-col gap-2.5" role="radiogroup" aria-label="Pickup person">
        {people.map((p) => {
          const on = p.id === sel;
          return (
            <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => setSel(p.id)} className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 text-left ${on ? "border-primary bg-primary-tint" : "border-line bg-white"}`}>
              <span className="flex-1 leading-tight"><span className="block text-lg font-extrabold">{p.name}</span><span className="text-sm font-semibold text-muted">{p.relation}{p.primary ? ", you" : ""}</span></span>
              <span className={`flex size-7 items-center justify-center rounded-full border-2 ${on ? "border-mint bg-mint" : "border-line bg-white"}`}>{on && <Check size={16} strokeWidth={3.6} />}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 flex items-center gap-3 rounded-2xl bg-mint-tint p-3 text-sm font-bold"><ShieldCheck size={22} className="shrink-0 text-mint-dark" />We text a pickup code to the person collecting, so you know it is really them.</p>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      <div className="mt-auto pt-5"><button disabled={!sel || busy} onClick={go} className={`${primaryBtn} !bg-mint !text-foreground`}><LogOut size={20} />{busy ? "Saving…" : "Confirm check-out"}</button></div>
    </div>
  );
}
