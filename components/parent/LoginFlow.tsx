"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Phone, ShieldCheck, TriangleAlert } from "lucide-react";

const RESEND_SECONDS = 30;

export default function LoginFlow() {
  const router = useRouter();
  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mobile }) });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSeconds) setCooldown(data.retryAfterSeconds);
        setError(data.error ?? "Something went wrong.");
        return;
      }
      setDevCode(data.devCode ?? null);
      setCode("");
      setCooldown(RESEND_SECONDS);
      setStep("otp");
    } catch {
      setError("No connection. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mobile, code }) });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "That code is not right.");
        setCode("");
        return;
      }
      router.replace(data.next === "register" ? "/parent/register" : "/parent");
      router.refresh();
    } catch {
      setError("No connection. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }

  const btn = "flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[--color-primary] px-6 text-lg font-extrabold text-white disabled:opacity-50";

  if (step === "mobile") {
    return (
      <form className="flex flex-1 flex-col gap-5" onSubmit={(e) => { e.preventDefault(); void sendCode(); }}>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-extrabold">Parent mobile number</span>
          <span className="flex h-14 items-center gap-2 rounded-2xl border-2 border-[--color-primary] bg-white px-4 ring-4 ring-[--color-primary-tint]">
            <Phone size={20} className="text-[--color-primary]" />
            <span className="font-bold text-[--color-muted]">+91</span>
            <input
              inputMode="numeric" autoComplete="tel-national" maxLength={12} placeholder="98450 11234" value={mobile}
              onChange={(e) => setMobile(e.target.value)} className="min-w-0 flex-1 bg-transparent text-base font-bold outline-none"
            />
          </span>
          <span className="text-sm font-semibold text-[--color-muted]">We text you a 6-digit code. No password needed.</span>
        </label>
        {error && <p role="alert" className="flex items-center gap-2 rounded-2xl bg-[--color-pink-tint] p-3 text-sm font-bold text-[--color-pink-dark]"><TriangleAlert size={18} />{error}</p>}
        <div className="mt-auto flex flex-col gap-2">
          <button type="submit" disabled={busy || mobile.replace(/\D/g, "").length < 10} className={btn}>{busy ? "Sending…" : "Send code"}<ChevronRight size={20} /></button>
          <p className="text-center text-sm font-bold text-[--color-muted]">Already registered? Use the kiosk at the venue.</p>
        </div>
      </form>
    );
  }

  return (
    <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
      <h2 className="text-3xl font-extrabold">Enter the code</h2>
      <p className="mt-2 font-semibold text-[--color-muted]">We sent a 6-digit code to <b className="text-[--color-foreground]">+91 {mobile.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "")}</b>.</p>
      <div className="relative mt-6">
        <input
          autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-label="6 digit code" value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        />
        <div className="flex gap-2" aria-hidden>
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i} className={`flex h-16 flex-1 items-center justify-center rounded-2xl border-2 bg-white text-2xl font-extrabold ${error ? "border-[--color-pink-dark] bg-[--color-pink-tint]" : i === code.length ? "border-[--color-primary] ring-4 ring-[--color-primary-tint]" : code[i] ? "border-[--color-line] bg-[--color-primary-tint]" : "border-[--color-line]"}`}>
              {code[i] ?? ""}
            </span>
          ))}
        </div>
      </div>
      {devCode && <p className="mt-3 rounded-xl bg-[--color-sun-tint] p-2 text-sm font-bold text-[--color-sun-dark]">Dev only: code is {devCode}</p>}
      {error && <p role="alert" className="mt-4 flex items-center gap-2 rounded-2xl bg-[--color-pink-tint] p-3 text-sm font-bold text-[--color-pink-dark]"><TriangleAlert size={18} />{error}</p>}
      <div className="mt-4 flex items-center justify-between text-sm font-extrabold">
        <button type="button" disabled={cooldown > 0 || busy} onClick={() => void sendCode()} className="min-h-11 text-[--color-primary-dark] underline disabled:text-[--color-muted] disabled:no-underline">
          {cooldown > 0 ? `Resend in 0:${String(cooldown).padStart(2, "0")}` : "Send a new code"}
        </button>
        <button type="button" onClick={() => { setStep("mobile"); setError(null); }} className="min-h-11 text-[--color-primary-dark] underline">Change number</button>
      </div>
      <p className="mt-4 flex gap-3 rounded-2xl bg-[--color-mint-tint] p-3 text-sm font-bold"><ShieldCheck size={22} className="shrink-0 text-[--color-mint-dark]" />You verify once. After that, the kiosk asks for a fresh code each day so only you can check in or pick up.</p>
      <button type="submit" disabled={busy || code.length !== 6} className={`${btn} mt-auto`}>{busy ? "Checking…" : "Verify and continue"}</button>
    </form>
  );
}
