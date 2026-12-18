import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, Check, Clock, LogOut, Megaphone, Camera, User, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getParentSession } from "@/lib/auth/session";
import { nextStep } from "@/lib/parent/registration";
import { istClock, registeredChildren, statusOf, todayInfo, todayRows } from "@/lib/parent/attendance";
import { ChildPhoto, Owl } from "@/components/parent/ui";

const dayLabel = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).replace(",", "");

export default async function ParentHome() {
  const session = await getParentSession();
  if (!session) redirect("/parent/login");
  const parent = await prisma.parent.findUnique({ where: { id: session.parentId } });
  if (!parent) redirect("/parent/login");
  // Only first-time registration is forced. A parent adding another child can leave and use the app meanwhile.
  if ((await nextStep(parent.id)) !== "home" && (await prisma.child.count({ where: { parentId: parent.id, consentAt: { not: null } } })) === 0) redirect("/parent/register");

  const [info, children] = await Promise.all([todayInfo(), registeredChildren(parent.id)]);
  const rows = info ? await todayRows(children.map((c) => c.id), info.today) : new Map();
  const notice = info ? await prisma.announcement.findFirst({ where: { programId: info.program.id, publishAt: { lte: new Date() } }, orderBy: { publishAt: "desc" } }) : null;
  const first = parent.name?.split(" ")[0] ?? "there";
  const during = info?.phase === "during";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-5 pt-4">
      <header className="flex h-12 items-center justify-between">
        <span className="flex items-center gap-2.5"><Owl size={38} /><span className="text-lg font-extrabold">Little Scholars</span></span>
        <Link href="/parent/profile" aria-label="Profile" className="flex size-11 items-center justify-center rounded-full bg-pink-tint font-extrabold text-pink-dark">{(parent.name ?? "P").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</Link>
      </header>

      <section className="mt-2.5 overflow-hidden rounded-[28px] bg-primary p-4 text-white">
        <p className="text-sm font-bold opacity-90">Hi {first}{info ? ` · ${dayLabel(info.today)}` : ""}</p>
        {info && (
          <>
            <p className="mt-0.5 text-4xl font-extrabold leading-none">
              {during ? <>Day {info.dayNumber} <span className="text-xl text-[#ffd23f]">of {info.program.dayCount}</span></> : info.phase === "before" ? <span className="text-2xl">Starts {info.program.startLabel}</span> : <span className="text-2xl">Program complete</span>}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-1.5 gap-y-2" aria-label="Program days">
              {Array.from({ length: info.program.dayCount }, (_, i) => i + 1).map((d) => {
                const done = info.phase === "after" || (info.phase === "during" && d < info.dayNumber);
                const today = info.phase === "during" && d === info.dayNumber;
                return (
                  <span key={d} className={`flex size-[30px] items-center justify-center rounded-full text-xs font-extrabold ${done ? "bg-mint text-foreground" : today ? "bg-[#ffd23f] text-foreground ring-2 ring-white" : "border-2 border-dashed border-white/60"}`}>
                    {done ? <Check size={16} strokeWidth={3.6} /> : d}
                  </span>
                );
              })}
            </div>
          </>
        )}
      </section>

      {notice && (
        <div className="mt-3.5 flex items-center gap-3 rounded-2xl bg-sun-tint p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white"><Megaphone size={20} /></span>
          <span className="leading-tight"><span className="block text-[15px] font-extrabold">{notice.title}</span><span className="text-[13px] font-bold">{notice.body}</span></span>
        </div>
      )}

      <div className="mb-2.5 mt-4 flex items-baseline justify-between">
        <h2 className="text-xl font-extrabold">Today</h2>
        {during && <span className="text-sm font-extrabold text-muted">Pickup from {info!.program.endClock}</span>}
      </div>
      <div className="flex flex-col gap-3">
        {children.map((c) => {
          const row = rows.get(c.id);
          const st = statusOf(row);
          const name = c.name.split(" ")[0];
          return (
            <div key={c.id} className="rounded-3xl border border-line bg-white p-3">
              <div className="flex items-center gap-3">
                <ChildPhoto id={c.id} name={c.name} />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-lg font-extrabold">{name}</p>
                  <p className="text-sm font-semibold text-muted">{st === "not_in" ? (during ? "Not arrived yet" : "No class today") : st === "in" ? `In at ${istClock(row!.checkInAt!)}` : `Home at ${istClock(row!.checkOutAt!)}`}</p>
                </div>
                <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${st === "in" ? "bg-mint-tint text-mint-dark" : st === "out" ? "bg-primary-tint text-primary-dark" : "bg-sun-tint text-sun-dark"}`}>
                  {st === "in" ? <Check size={13} strokeWidth={3} /> : st === "out" ? <LogOut size={13} /> : <Clock size={13} />}{st === "in" ? "Checked in" : st === "out" ? "Checked out" : "Not in"}
                </span>
              </div>
              {during && st === "not_in" && <Link href={`/parent/check-in?child=${c.id}`} className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary text-base font-extrabold text-white"><Camera size={18} />Check in {name}</Link>}
              {during && st === "in" && <Link href={`/parent/check-out?child=${c.id}`} className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-mint text-base font-extrabold"><LogOut size={18} />Check out {name}</Link>}
            </div>
          );
        })}
      </div>

      <nav aria-label="More" className="mt-auto flex gap-2.5 pt-4">
        {[["/parent/attendance", "Attendance", Calendar, "bg-mint-tint"], ["/parent/pickup-people", "Pickup", Users, "bg-pink-tint"], ["/parent/profile", "Profile", User, "bg-primary-tint"]].map(([href, label, Icon, bg]) => {
          const I = Icon as typeof Calendar;
          return <Link key={href as string} href={href as string} className={`flex flex-1 flex-col items-center gap-1.5 rounded-3xl py-3 text-sm font-extrabold ${bg}`}><span className="flex size-9 items-center justify-center rounded-xl bg-white"><I size={19} /></span>{label as string}</Link>;
        })}
      </nav>
    </main>
  );
}
