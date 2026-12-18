import { redirect } from "next/navigation";
import { getParentSession } from "@/lib/auth/session";
import LoginFlow from "@/components/parent/LoginFlow";

export default async function ParentLogin() {
  if (await getParentSession()) redirect("/parent");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="rounded-b-[44px] bg-[--color-primary] px-6 pb-8 pt-6 text-white">
        <p className="text-lg font-extrabold">Little Scholars</p>
        <h1 className="mt-10 text-center text-3xl font-extrabold leading-tight">Register once.<br /><span className="text-[#ffd23f]">Check in for 15 days.</span></h1>
      </header>
      <div className="flex flex-1 flex-col p-6"><LoginFlow /></div>
    </main>
  );
}
