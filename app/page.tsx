import Link from "next/link";

const areas = [
  { href: "/parent", title: "Parent", note: "Register, check in and out from a phone" },
  { href: "/kiosk", title: "Kiosk", note: "Event tablet for daily check-in and check-out" },
  { href: "/admin", title: "Admin", note: "Monitor, correct and export attendance" },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-extrabold">Little Scholars</h1>
      <p className="text-[--color-muted]">Project scaffold. Screens are built from the design canvas.</p>
      {areas.map((a) => (
        <Link key={a.href} href={a.href} className="rounded-2xl border border-[--color-line] bg-white p-4 font-bold">
          {a.title}
          <span className="block text-sm font-medium text-[--color-muted]">{a.note}</span>
        </Link>
      ))}
    </main>
  );
}
