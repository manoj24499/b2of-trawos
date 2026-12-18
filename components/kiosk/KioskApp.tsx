"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Camera, Check, Clock, LogOut, Plus, RefreshCw, X } from "lucide-react";
import CameraCapture, { type CameraCaptureHandle } from "@/components/CameraCapture";
import { Owl } from "@/components/parent/ui";

type Kid = { id: string; name: string; status: "not_in" | "in" | "out"; checkInAt: string | null; checkOutAt: string | null; thumb: string | null };
type Person = { id: string; name: string; relation: string; primary: boolean };
type View = "start" | "mobile" | "otp" | "register" | "children" | "photo" | "pickup" | "done" | "already" | "notin";
type Mode = "in" | "out";

const IDLE_MS = 60_000;
const DONE_SECONDS = 8;
const STEPS: Record<Mode, string[]> = { in: ["Verify", "Choose child", "Photo", "Done"], out: ["Verify", "Choose child", "Pickup person", "Done"] };
const clock = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase() : "");

const bigBtn = "flex min-h-20 items-center justify-center gap-3 rounded-full px-10 text-2xl font-extrabold disabled:opacity-50";

export default function KioskApp({ programName, phase, dayNumber, dayCount, endClock }: { programName: string; phase: string; dayNumber: number; dayCount: number; endClock: string }) {
  const [view, setView] = useState<View>("start");
  const [mode, setMode] = useState<Mode>("in");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [kids, setKids] = useState<Kid[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [kidId, setKidId] = useState<string | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [doneInfo, setDoneInfo] = useState<{ title: string; line1: string; line2: string; at: string } | null>(null);
  const [doneLeft, setDoneLeft] = useState(DONE_SECONDS);
  const [now, setNow] = useState(() => new Date());
  const lastTouch = useRef(Date.now());

  const kid = kids.find((k) => k.id === kidId) ?? null;
  const first = (n: string) => n.split(" ")[0];

  const reset = useCallback(() => {
    setView("start"); setMobile(""); setCode(""); setDevCode(null); setToken(null); setKids([]); setPeople([]);
    setKidId(null); setPersonId(null); setError(null); setBusy(false); setDoneInfo(null);
  }, []);

  // Clock, idle reset after 60 s, countdown on the done screen.
  useEffect(() => {
    const t = setInterval(() => {
      setNow(new Date());
      if (view !== "start" && Date.now() - lastTouch.current > IDLE_MS) reset();
    }, 1000);
    return () => clearInterval(t);
  }, [view, reset]);
  useEffect(() => { if (cooldown > 0) { const t = setTimeout(() => setCooldown((c) => c - 1), 1000); return () => clearTimeout(t); } }, [cooldown]);
  useEffect(() => {
    if (view !== "done") return;
    setDoneLeft(DONE_SECONDS);
    const t = setInterval(() => setDoneLeft((n) => { if (n <= 1) { clearInterval(t); reset(); return 0; } return n - 1; }), 1000);
    return () => clearInterval(t);
  }, [view, reset]);

  async function api(path: string, init: { method?: string; body?: unknown } = {}) {
    try {
      const res = await fetch(path, { method: init.method ?? "GET", headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: init.body ? JSON.stringify(init.body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && data.reason === "expired") { reset(); }
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: { error: "No connection. Please ask a staff member." } };
    }
  }

  async function sendCode() {
    setBusy(true); setError(null);
    const r = await api("/api/kiosk/otp/request", { method: "POST", body: { mobile } });
    setBusy(false);
    if (!r.ok) { setError(String(r.data.error ?? "Something went wrong.")); if (r.data.retryAfterSeconds) setCooldown(Number(r.data.retryAfterSeconds)); return; }
    setDevCode(r.data.devCode ?? null); setCode(""); setCooldown(30); setView("otp");
  }

  async function verify() {
    setBusy(true); setError(null);
    const r = await api("/api/kiosk/otp/verify", { method: "POST", body: { mobile, code } });
    if (!r.ok) { setBusy(false); setCode(""); setError(String(r.data.error ?? "That code is not right.")); return; }
    const tok = String(r.data.token);
    const res = await fetch("/api/kiosk/session", { headers: { authorization: `Bearer ${tok}` }, cache: "no-store" });
    const s = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(String(s.error ?? "Something went wrong.")); return; }
    setToken(tok); setKids(s.children); setPeople(s.people); setPersonId(s.people[0]?.id ?? null);
    setKidId(s.children.length === 1 ? s.children[0].id : null);
    setView("children");
  }

  function chooseKid() {
    if (!kid) return;
    if (mode === "in" && kid.status !== "not_in") { setView("already"); return; }
    if (mode === "out" && kid.status === "not_in") { setView("notin"); return; }
    if (mode === "out" && kid.status === "out") { setView("already"); return; }
    setError(null); setView(mode === "in" ? "photo" : "pickup");
  }

  async function confirmOut() {
    if (!kid || !personId) return;
    setBusy(true); setError(null);
    const r = await api("/api/kiosk/check-out", { method: "POST", body: { childId: kid.id, pickupPersonId: personId } });
    setBusy(false);
    if (!r.ok) { setError(String(r.data.error ?? "Something went wrong.")); return; }
    setDoneInfo({ title: `${first(kid.name)} is going home`, line1: `Collected by ${r.data.collector}`, line2: "Logged with time and date. No staff approval needed.", at: clock(r.data.at as string) });
    setView("done");
  }

  const stepIndex = view === "mobile" || view === "otp" ? 1 : view === "children" || view === "already" || view === "notin" ? 2 : view === "photo" || view === "pickup" ? 3 : view === "done" ? 4 : 0;
  const lockedOut = phase !== "during";

  return (
    <div className="flex min-h-dvh flex-col bg-background px-12 py-6 select-none" onPointerDown={() => { lastTouch.current = Date.now(); }} onClickCapture={() => { lastTouch.current = Date.now(); }} onKeyDown={() => { lastTouch.current = Date.now(); }}>
      <header className="flex h-[72px] items-center justify-between">
        <span className="flex items-center gap-3"><Owl size={52} /><span className="text-2xl font-extrabold">Little Scholars</span></span>
        {stepIndex > 0 && (
          <ol className="flex items-center gap-2" aria-label="Progress">
            {STEPS[mode].map((s, i) => {
              const n = i + 1; const on = n === stepIndex; const done = n < stepIndex;
              return <li key={s} className={`flex items-center gap-2 rounded-full border-2 px-4 py-2 text-[15px] font-extrabold ${on ? "border-primary bg-primary text-white" : done ? "border-mint-tint bg-mint-tint text-mint-dark" : "border-line bg-white text-muted"}`}>{done ? <Check size={16} strokeWidth={3} /> : n}{s}</li>;
            })}
          </ol>
        )}
        <span className="flex items-center gap-3"><span className="rounded-full bg-mint-tint px-4 py-2 text-[15px] font-extrabold text-mint-dark">{phase === "during" ? `Day ${dayNumber} of ${dayCount}` : programName}</span><span className="text-xl font-extrabold tabular-nums">{now.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).toUpperCase()}</span></span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-4">
        {view === "start" && (
          <>
            <div className="flex items-center gap-16">
              <div className="flex size-72 items-center justify-center rounded-[36px] bg-primary-tint"><Owl size={200} /></div>
              <div className="w-[520px]">
                <h1 className="text-5xl font-extrabold leading-tight tracking-tight">Welcome to Little Scholars</h1>
                <p className="mt-3 text-2xl font-semibold leading-snug text-muted">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}{phase === "during" ? ` · Day ${dayNumber} of ${dayCount}` : ""}<br />{lockedOut ? (phase === "before" ? "The program has not started yet." : "The program has finished.") : "Tap a button to begin."}</p>
              </div>
            </div>
            <div className="mt-10 flex gap-6">
              {([["in", "Check in", "Drop-off, morning", Check, "bg-primary text-white"], ["out", "Check out", "Pickup, afternoon", LogOut, "bg-mint text-foreground"]] as const).map(([m, label, sub, Icon, cls]) => (
                <button key={m} disabled={lockedOut} onClick={() => { setMode(m); setError(null); setView("mobile"); }} className={`flex h-32 w-80 items-center gap-5 rounded-[28px] px-7 text-left disabled:opacity-40 ${cls}`}>
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white/25"><Icon size={34} /></span>
                  <span className="leading-tight"><span className="block text-3xl font-extrabold">{label}</span><span className="text-base font-semibold opacity-90">{sub}</span></span>
                </button>
              ))}
              <button onClick={() => setView("register")} className="flex h-32 w-80 items-center gap-5 rounded-[28px] border-2 border-line bg-white px-7 text-left">
                <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-primary-tint"><Plus size={34} /></span>
                <span className="leading-tight"><span className="block text-3xl font-extrabold">Register</span><span className="text-base font-semibold text-muted">First time here</span></span>
              </button>
            </div>
          </>
        )}

        {view === "register" && (
          <div className="max-w-3xl text-center">
            <h1 className="text-5xl font-extrabold">Register on your phone</h1>
            <p className="mt-4 text-2xl font-semibold text-muted">Open this page on your phone and follow the steps. It takes about five minutes, and you only do it once.</p>
            <p className="mt-6 rounded-3xl bg-primary-tint px-8 py-5 text-4xl font-extrabold text-primary-dark">{typeof window !== "undefined" ? `${window.location.host}/parent` : "/parent"}</p>
            <button onClick={reset} className={`${bigBtn} mx-auto mt-10 bg-primary text-white`}>Back to start</button>
          </div>
        )}

        {(view === "mobile" || view === "otp") && (
          <div className="flex items-center gap-24">
            <div className="w-[460px]">
              <h1 className="text-5xl font-extrabold leading-tight tracking-tight">{view === "mobile" ? "Enter your mobile number" : "Enter the code we sent"}</h1>
              <p className="mt-3 text-[21px] font-semibold leading-snug text-muted">{view === "mobile" ? "Use the number you registered with. We will text you a 6-digit code." : `Sent to +91 ${mobile}. A new code is needed each day.`}</p>
              {view === "mobile" ? (
                <div className="mt-7 flex h-[84px] items-center gap-3.5 rounded-[22px] border-[3px] border-primary bg-white px-6"><span className="text-3xl font-extrabold text-muted">+91</span><span className="text-4xl font-extrabold tracking-wider">{mobile.replace(/(\d{5})(\d{0,5})/, "$1 $2")}<span className="ml-0.5 inline-block h-9 w-0.5 animate-pulse bg-primary align-middle" /></span></div>
              ) : (
                <div className="mt-7 flex gap-2.5" aria-label="Code">{Array.from({ length: 6 }, (_, i) => <span key={i} className={`flex h-[84px] w-[62px] items-center justify-center rounded-[18px] border-[3px] bg-white text-4xl font-extrabold ${error ? "border-pink-dark bg-pink-tint" : i === code.length ? "border-primary" : "border-line"}`}>{code[i] ?? ""}</span>)}</div>
              )}
              {devCode && view === "otp" && <p className="mt-3 rounded-xl bg-sun-tint px-3 py-2 text-base font-bold text-sun-dark">Demo mode: your code is {devCode}</p>}
              {error && <p role="alert" className="mt-4 flex items-center gap-2 rounded-2xl bg-pink-tint p-3 text-lg font-bold text-pink-dark"><AlertTriangle size={22} className="shrink-0" />{error}</p>}
              {view === "otp" && (
                <div className="mt-5 flex items-center gap-5 text-lg font-bold">
                  <button disabled={cooldown > 0 || busy} onClick={sendCode} className="min-h-12 text-primary-dark underline disabled:text-muted disabled:no-underline">{cooldown > 0 ? `Resend in 0:${String(cooldown).padStart(2, "0")}` : "Send a new code"}</button>
                  <button onClick={() => { setView("mobile"); setError(null); setCode(""); }} className="min-h-12 text-primary-dark underline">Wrong number?</button>
                </div>
              )}
            </div>
            <Numpad
              value={view === "mobile" ? mobile : code} max={view === "mobile" ? 10 : 6}
              onChange={(v) => { setError(null); view === "mobile" ? setMobile(v) : setCode(v); }}
              cta={busy ? "Please wait…" : view === "mobile" ? "Send code" : "Verify"} ctaDisabled={busy || (view === "mobile" ? mobile.length !== 10 : code.length !== 6)}
              onCta={view === "mobile" ? sendCode : verify}
            />
          </div>
        )}

        {view === "children" && (
          <div className="flex flex-col items-center">
            <h1 className="text-5xl font-extrabold">{mode === "in" ? "Who is checking in?" : "Who is going home?"}</h1>
            <p className="mt-2.5 text-[22px] font-semibold text-muted">Tap your child. Only your own children are shown.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-7">
              {kids.map((k) => {
                const on = k.id === kidId;
                return (
                  <button key={k.id} onClick={() => setKidId(k.id)} aria-pressed={on} className={`relative flex w-80 flex-col items-center gap-3.5 rounded-[28px] border-[3px] bg-white p-7 ${on ? "border-primary ring-4 ring-primary-tint" : "border-line"}`}>
                    {on && <span className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-primary text-white"><Check size={24} strokeWidth={3.4} /></span>}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {k.thumb ? <img src={k.thumb} alt="" className="size-32 rounded-full object-cover" /> : <span className="size-32 rounded-full bg-primary-tint" />}
                    <span className="text-3xl font-extrabold">{k.name}</span>
                    <span className={`flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[17px] font-extrabold ${k.status === "in" ? "bg-mint-tint text-mint-dark" : k.status === "out" ? "bg-primary-tint text-primary-dark" : "bg-sun-tint text-sun-dark"}`}><Clock size={16} />{k.status === "in" ? `In at ${clock(k.checkInAt)}` : k.status === "out" ? "Gone home" : "Not arrived"}</span>
                  </button>
                );
              })}
            </div>
            <button disabled={!kid} onClick={chooseKid} className={`${bigBtn} mt-9 w-[420px] ${mode === "in" ? "bg-primary text-white" : "bg-mint text-foreground"}`}>{mode === "in" ? <Camera size={26} /> : <LogOut size={26} />}{mode === "in" ? "Continue to photo" : "Continue"}</button>
          </div>
        )}

        {view === "photo" && kid && <PhotoView kid={kid} onTaken={async (photo) => {
          setBusy(true); setError(null);
          const r = await api("/api/kiosk/check-in", { method: "POST", body: { childId: kid.id, photo } });
          setBusy(false);
          if (!r.ok) { setError(String(r.data.error ?? "Something went wrong.")); return false; }
          setDoneInfo({ title: `${first(kid.name)} is checked in`, line1: endClock ? `See you at pickup, ${endClock}` : "See you at pickup", line2: "Come back here and choose Check out.", at: clock(r.data.at as string) });
          setView("done"); return true;
        }} busy={busy} error={error} />}

        {view === "pickup" && kid && (
          <div className="flex flex-col items-center">
            <h1 className="text-5xl font-extrabold">Who is collecting {first(kid.name)}?</h1>
            <p className="mt-2.5 text-[22px] font-semibold text-muted">Only people on your pickup list are shown.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-6">
              {people.map((p) => {
                const on = p.id === personId;
                return (
                  <button key={p.id} aria-pressed={on} onClick={() => setPersonId(p.id)} className={`relative flex w-72 flex-col items-center gap-2.5 rounded-[28px] border-[3px] bg-white p-6 ${on ? "border-primary ring-4 ring-primary-tint" : "border-line"}`}>
                    {on && <span className="absolute right-3.5 top-3.5 flex size-9 items-center justify-center rounded-full bg-primary text-white"><Check size={22} strokeWidth={3.4} /></span>}
                    <span className="flex size-24 items-center justify-center rounded-full bg-primary-tint text-4xl font-extrabold text-primary-dark">{p.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
                    <span className="text-2xl font-extrabold">{p.name}</span><span className="text-lg font-bold text-muted">{p.relation}</span>
                  </button>
                );
              })}
            </div>
            {error && <p role="alert" className="mt-5 rounded-2xl bg-pink-tint px-5 py-3 text-lg font-bold text-pink-dark">{error}</p>}
            <button disabled={!personId || busy} onClick={confirmOut} className={`${bigBtn} mt-8 w-[440px] bg-mint text-foreground`}><LogOut size={26} />{busy ? "Saving…" : "Confirm check-out"}</button>
          </div>
        )}

        {view === "done" && doneInfo && (
          <div className="flex flex-col items-center text-center">
            <span className={`flex size-32 items-center justify-center rounded-full ${mode === "in" ? "bg-mint-tint" : "bg-primary-tint"}`}><span className={`flex size-24 items-center justify-center rounded-full ${mode === "in" ? "bg-mint" : "bg-primary text-white"}`}>{mode === "in" ? <Check size={56} strokeWidth={3.4} /> : <LogOut size={50} />}</span></span>
            <h1 className="mt-6 text-5xl font-extrabold">{doneInfo.title}</h1>
            <p className="mt-2.5 text-[22px] font-semibold text-muted">{doneInfo.at} · {now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" })}</p>
            <div className="mt-7 rounded-3xl border-2 border-line bg-white px-8 py-4 text-left"><p className="text-2xl font-extrabold">{doneInfo.line1}</p><p className="text-lg font-semibold text-muted">{doneInfo.line2}</p></div>
            <button onClick={reset} className={`${bigBtn} mt-8 w-72 bg-primary text-white`}><Check size={24} />Done</button>
            <p className="mt-3.5 text-base font-bold text-muted">Returning to the start screen in {doneLeft} seconds</p>
          </div>
        )}

        {(view === "already" || view === "notin") && kid && (
          <div className="flex flex-col items-center text-center">
            <span className={`flex size-32 items-center justify-center rounded-full ${view === "already" ? "bg-sun-tint" : "bg-pink-tint"}`}>{view === "already" ? <AlertTriangle size={64} className="text-sun-dark" /> : <X size={64} className="text-pink-dark" />}</span>
            <h1 className="mt-6 text-5xl font-extrabold">{view === "notin" ? `${first(kid.name)} has not checked in today` : kid.status === "out" ? `${first(kid.name)} has already gone home` : `${first(kid.name)} is already checked in`}</h1>
            <p className="mt-2.5 text-[22px] font-semibold text-muted">{view === "notin" ? "Check-out is only available after check-in." : kid.status === "out" ? `Checked out today at ${clock(kid.checkOutAt)}.` : `${first(kid.name)} arrived today at ${clock(kid.checkInAt)}, so there is nothing more to do.`}</p>
            <div className="mt-9 flex gap-5">
              {view === "already" && kid.status === "in" && <button onClick={() => { setMode("out"); setView("pickup"); }} className={`${bigBtn} w-96 bg-mint text-foreground`}><LogOut size={26} />Check out instead</button>}
              {view === "notin" && <button onClick={() => { setMode("in"); setView("photo"); }} className={`${bigBtn} w-80 bg-primary text-white`}><Check size={26} />Check in now</button>}
              <button onClick={reset} className={`${bigBtn} w-72 border-2 border-line bg-white`}>Back to start</button>
            </div>
            {view === "notin" && <p className="mt-5 text-lg font-bold text-muted">Think this is a mistake? Ask a staff member to correct it.</p>}
          </div>
        )}
      </main>

      <footer className="flex h-16 items-center justify-between">
        {view !== "start" ? <button onClick={reset} className="flex min-h-14 items-center gap-2 rounded-full border-2 border-line bg-white px-7 text-lg font-extrabold"><X size={20} />Cancel</button> : <span />}
        <span className="flex items-center gap-2 text-[15px] font-bold text-muted"><Clock size={18} />Screen resets after 60 seconds of no activity</span>
      </footer>
    </div>
  );
}

function Numpad({ value, max, onChange, cta, ctaDisabled, onCta }: { value: string; max: number; onChange: (v: string) => void; cta: string; ctaDisabled: boolean; onCta: () => void }) {
  const key = "flex h-[72px] items-center justify-center rounded-[20px] text-3xl font-extrabold";
  return (
    <div className="grid w-[380px] grid-cols-3 gap-3">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => <button key={d} onClick={() => value.length < max && onChange(value + d)} className={`${key} border-2 border-line bg-white`}>{d}</button>)}
      <button aria-label="Delete" onClick={() => onChange(value.slice(0, -1))} className={`${key} bg-primary-tint text-primary-dark`}><ArrowLeft size={28} strokeWidth={2.8} /></button>
      <button onClick={() => value.length < max && onChange(value + "0")} className={`${key} border-2 border-line bg-white`}>0</button>
      <button disabled={ctaDisabled} onClick={onCta} className={`${key} bg-primary !text-xl text-white disabled:opacity-50`}>{cta}</button>
    </div>
  );
}

function PhotoView({ kid, onTaken, busy, error }: { kid: Kid; onTaken: (photo: string) => Promise<boolean>; busy: boolean; error: string | null }) {
  const cam = useRef<CameraCaptureHandle>(null);
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  // The parent re-renders every second (clock), so keep the callback in a ref or the countdown timer would restart each tick.
  const taken = useRef(onTaken);
  useEffect(() => { taken.current = onTaken; });

  useEffect(() => {
    if (count === null) return;
    if (count > 0) { const t = setTimeout(() => setCount(count - 1), 1000); return () => clearTimeout(t); }
    const photo = cam.current?.capture();
    setCount(null);
    if (photo) void taken.current(photo);
  }, [count]);

  return (
    <div className="flex items-center gap-16">
      <div className="relative h-[400px] w-[560px] overflow-hidden rounded-[32px] bg-foreground">
        <CameraCapture ref={cam} onReadyChange={setReady} />
        {count !== null && count > 0 && <span className="absolute right-6 top-3 text-6xl font-extrabold text-white drop-shadow">{count}</span>}
      </div>
      <div className="w-[400px]">
        <h1 className="text-4xl font-extrabold leading-tight">Smile, {kid.name.split(" ")[0]}!</h1>
        <p className="mt-2.5 text-xl font-semibold text-muted">Line the face up in the camera. The photo is taken 3 seconds after you tap.</p>
        <ul className="mt-5 flex flex-col gap-2.5 text-lg font-bold"><li className="flex items-center gap-2.5"><Check size={22} strokeWidth={3} className="text-mint-dark" />Face the camera</li><li className="flex items-center gap-2.5"><Check size={22} strokeWidth={3} className="text-mint-dark" />Look up, no hat</li></ul>
        {error && <p role="alert" className="mt-4 rounded-2xl bg-pink-tint p-3 text-lg font-bold text-pink-dark">{error}</p>}
        <div className="mt-7 flex flex-col gap-3.5">
          <button disabled={!ready || busy || count !== null} onClick={() => setCount(3)} className={`${bigBtn} bg-primary text-white`}><Camera size={26} />{busy ? "Saving…" : count !== null ? "Get ready…" : "Take photo"}</button>
          <button disabled={count === null} onClick={() => setCount(null)} className="flex min-h-16 items-center justify-center gap-2 rounded-full border-2 border-line bg-white text-xl font-extrabold disabled:opacity-40"><RefreshCw size={20} />Retake</button>
        </div>
      </div>
    </div>
  );
}
