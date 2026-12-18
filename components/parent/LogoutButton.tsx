"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="mt-6 min-h-12 rounded-full border-2 border-[--color-line] bg-white px-6 font-extrabold"
      onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/parent/login"); router.refresh(); }}
    >
      Log out
    </button>
  );
}
