import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { registrationParent } from "@/lib/parent/guard";
import { activeProgram } from "@/lib/parent/program";
import { Owl, primaryBtn } from "@/components/parent/ui";

export default async function Done() {
  const parent = await registrationParent();
  const child = await prisma.child.findFirst({ where: { parentId: parent.id, consentAt: { not: null } }, orderBy: { consentAt: "desc" } });
  if (!child) redirect("/parent/register");
  const program = await activeProgram();
  const steps = [
    ["1", `Day 1 starts ${program?.startLabel ?? "soon"}`, `Arrive any time from ${program?.startClock ?? "the start time"}`, "bg-sun-tint"],
    ["2", "Check in each morning", "Pick your child, snap a photo", "bg-mint-tint"],
    ["3", `Pick up at ${program?.endClock ?? "the end time"}`, "Choose who is collecting", "bg-pink-tint"],
  ];
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col pb-6">
      <div className="flex justify-center rounded-b-[40px] bg-mint-tint pb-8 pt-14"><Owl size={150} /></div>
      <div className="flex flex-1 flex-col px-5 pt-5">
        <h1 className="text-center text-3xl font-extrabold">{child.name.split(" ")[0]} is registered!</h1>
        <p className="mt-1.5 text-center font-semibold text-muted">Child ID <b className="text-foreground">{child.code}</b>. No need to register again.</p>
        <ol className="mt-5 flex flex-col gap-3.5 rounded-3xl border border-line bg-white p-4">
          {steps.map(([n, t, d, bg]) => (
            <li key={n} className="flex items-center gap-3"><span className={`flex size-9 shrink-0 items-center justify-center rounded-full font-extrabold ${bg}`}>{n}</span><span className="leading-tight"><span className="block font-extrabold">{t}</span><span className="text-sm font-semibold text-muted">{d}</span></span></li>
          ))}
        </ol>
        <div className="mt-auto pt-5"><Link href="/parent" className={primaryBtn}>Go to my home</Link></div>
      </div>
    </main>
  );
}
