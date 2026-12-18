import Link from "next/link";
import { Check, LogOut } from "lucide-react";
import { Owl, primaryBtn } from "./ui";

export default function ActionDone({ tone, title, subtitle, rows }: { tone: "in" | "out"; title: string; subtitle: string; rows: [string, string][] }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col pb-6">
      <div className={`flex justify-center rounded-b-[40px] pb-8 pt-14 ${tone === "in" ? "bg-mint-tint" : "bg-pink-tint"}`}>
        <div className="relative"><Owl size={140} /><span className={`absolute -right-5 bottom-1 flex size-14 items-center justify-center rounded-full ${tone === "in" ? "bg-mint" : "bg-primary text-white"}`}>{tone === "in" ? <Check size={30} strokeWidth={3.4} /> : <LogOut size={26} />}</span></div>
      </div>
      <div className="flex flex-1 flex-col px-5 pt-5">
        <h1 className="text-center text-3xl font-extrabold">{title}</h1>
        <p className="mt-1.5 text-center font-semibold text-muted">{subtitle}</p>
        <dl className="mt-5 rounded-3xl border border-line bg-white px-4 py-1.5">
          {rows.map(([k, v], i) => <div key={k} className={`flex justify-between gap-3 py-3 ${i ? "border-t border-dashed border-line" : ""}`}><dt className="font-bold text-muted">{k}</dt><dd className="text-right font-extrabold">{v}</dd></div>)}
        </dl>
        <div className="mt-auto pt-5"><Link href="/parent" className={primaryBtn}>Back to home</Link></div>
      </div>
    </main>
  );
}
