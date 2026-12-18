import Link from "next/link";
import { Pencil, Plus } from "lucide-react";
import { registrationParent } from "@/lib/parent/guard";
import { registeredChildren } from "@/lib/parent/attendance";
import { ageOn } from "@/lib/parent/age";
import { ChildPhoto, InnerShell } from "@/components/parent/ui";
import LogoutButton from "@/components/parent/LogoutButton";

const pretty = (m: string) => `${m.slice(0, 3)} ${m.slice(3, 8)} ${m.slice(8)}`;

export default async function Page() {
  const parent = await registrationParent();
  const children = await registeredChildren(parent.id);
  const rows: [string, string][] = [["Emergency contact", parent.emergencyName ?? "-"], ["Emergency mobile", parent.emergencyMobile ? pretty(parent.emergencyMobile) : "-"], ["Language", "English"]];
  return (
    <InnerShell title="My profile">
      <div className="flex items-center gap-3.5">
        <span className="flex size-16 items-center justify-center rounded-full bg-pink-tint text-xl font-extrabold text-pink-dark">{(parent.name ?? "P").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
        <div className="leading-tight"><p className="text-2xl font-extrabold">{parent.name}</p><p className="font-semibold text-muted">{parent.relation} · {pretty(parent.mobile)}</p></div>
      </div>
      <dl className="mt-4 rounded-3xl border border-line bg-white px-4 py-1">
        {rows.map(([k, v], i) => <div key={k} className={`flex justify-between gap-3 py-3 ${i ? "border-t border-dashed border-line" : ""}`}><dt className="font-bold text-muted">{k}</dt><dd className="text-right font-extrabold">{v}</dd></div>)}
      </dl>
      <h2 className="mb-2.5 mt-5 text-xl font-extrabold">My children</h2>
      <ul className="flex flex-col gap-2.5">
        {children.map((c) => (
          <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
            <ChildPhoto id={c.id} name={c.name} size={52} />
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[17px] font-extrabold">{c.name}</span><span className="text-sm font-semibold text-muted">{ageOn(c.dob)} yrs · {c.code}</span></span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${c.allergies.length ? "bg-pink-tint text-pink-dark" : "bg-mint-tint text-mint-dark"}`}>{c.allergies.length ? c.allergies.join(", ") : "No allergy"}</span>
            <Link href={`/parent/profile/child/${c.id}`} aria-label={`Edit ${c.name}`} className="flex size-10 shrink-0 items-center justify-center rounded-full border border-line"><Pencil size={16} /></Link>
          </li>
        ))}
      </ul>
      <Link href="/parent/register/child" className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-dashed border-line bg-white font-extrabold text-primary-dark"><Plus size={18} />Add another child</Link>
      <div className="mt-auto flex justify-center pt-5"><LogoutButton /></div>
    </InnerShell>
  );
}
