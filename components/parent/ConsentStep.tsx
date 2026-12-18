"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil } from "lucide-react";
import Link from "next/link";
import { ErrorNote, postJson, primaryBtn } from "./ui";

const ITEMS = [
  ["details", "I confirm the details above are correct."],
  ["pickup", "My child may be released only to the people on the pickup list."],
  ["rules", "I agree to the program rules and photo use for attendance only."],
] as const;

export default function ConsentStep({ childId, name, age, parentName, pickupCount, dates, hours, allergies }: {
  childId: string; name: string; age: number; parentName: string; pickupCount: number; dates: string; hours: string; allergies: string[];
}) {
  const router = useRouter();
  const [on, setOn] = useState({ details: false, pickup: false, rules: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const all = on.details && on.pickup && on.rules;

  async function submit() {
    setBusy(true); setError(null);
    const { ok, data } = await postJson(`/api/children/${childId}/consent`, "POST", on);
    if (!ok) { setError(String(data.error ?? "Something went wrong.")); setBusy(false); return; }
    router.push("/parent/register/done");
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">Review and agree</h1>
      <p className="mt-1.5 font-semibold text-muted">One last look before we create the profile.</p>
      <div className="mt-4 rounded-3xl border border-line bg-white p-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/children/${childId}/photo`} alt={`${name}'s photo`} className="size-14 rounded-full object-cover" />
          <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-lg font-extrabold">{name}, {age}</div><div className="text-sm font-semibold text-muted">Parent: {parentName} · {pickupCount} pickup {pickupCount === 1 ? "person" : "people"}</div></div>
          <Link href="/parent/register/child" aria-label="Edit details" className="flex size-11 items-center justify-center text-primary-dark"><Pencil size={19} /></Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-extrabold">
          <span className="rounded-full bg-primary-tint px-3 py-1 text-primary-dark">{dates}</span>
          <span className="rounded-full bg-mint-tint px-3 py-1 text-mint-dark">{hours}</span>
          {allergies.map((a) => <span key={a} className="rounded-full bg-pink-tint px-3 py-1 text-pink-dark">{a}</span>)}
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-1.5">
        {ITEMS.map(([k, t]) => (
          <label key={k} className="flex min-h-12 cursor-pointer items-start gap-3">
            <input type="checkbox" className="peer sr-only" checked={on[k]} onChange={(e) => setOn({ ...on, [k]: e.target.checked })} />
            <span className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-line bg-white peer-focus-visible:ring-4 peer-focus-visible:ring-primary-tint ${on[k] ? "!border-mint !bg-mint" : ""}`}>{on[k] && <Check size={18} strokeWidth={3.6} />}</span>
            <span className="pt-0.5 text-[15px] font-bold leading-snug">{t}</span>
          </label>
        ))}
      </div>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      <div className="mt-auto pt-5"><button disabled={!all || busy} onClick={submit} className={`${primaryBtn} !bg-mint !text-foreground`}><Check size={20} />{busy ? "Saving…" : "Complete registration"}</button></div>
    </div>
  );
}
