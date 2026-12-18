"use client";

import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="min-h-12 rounded-full border-2 border-line bg-white px-6 font-extrabold text-pink-dark"
      onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); router.replace("/parent/login"); router.refresh(); }}
    >
      Log out
    </button>
  );
}
