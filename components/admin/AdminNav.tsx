"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, Download, Flag, LayoutGrid, LogOut, ScrollText, ShieldCheck, Users } from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutGrid },
  { href: "/admin/program", label: "Program", icon: Flag },
  { href: "/admin/children", label: "Children", icon: Users },
  { href: "/admin/attendance", label: "Attendance", icon: Calendar },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
  { href: "/admin/admins", label: "Admins", icon: ShieldCheck },
  { href: "/admin/audit#reports", label: "Reports", icon: Download },
];

export default function AdminNav({ name }: { name: string }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href.split("#")[0]) && !href.includes("#"));
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-1.5 border-r border-line bg-white p-4">
      <p className="px-2 pb-5 pt-1 text-lg font-extrabold">Little Scholars</p>
      <p className="px-3 pb-1.5 text-xs font-extrabold tracking-widest text-muted">MANAGE</p>
      {ITEMS.map(({ href, label, icon: I }) => (
        <Link key={label} href={href} className={`flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-[15px] ${active(href) ? "bg-primary-tint font-extrabold text-primary-dark" : "font-bold"}`}><I size={19} className={active(href) ? "" : "text-muted"} />{label}</Link>
      ))}
      <div className="mt-auto flex items-center gap-2.5 rounded-2xl border border-line bg-background p-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary-tint text-sm font-extrabold text-primary-dark">{name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{name}</span>
        <button aria-label="Sign out" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.replace("/admin/login"); router.refresh(); }} className="flex size-9 items-center justify-center rounded-full text-muted"><LogOut size={17} /></button>
      </div>
    </aside>
  );
}
