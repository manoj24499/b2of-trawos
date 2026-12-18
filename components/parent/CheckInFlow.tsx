"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check } from "lucide-react";
import CameraCapture, { type CameraCaptureHandle } from "@/components/CameraCapture";
import { ErrorNote, postJson, primaryBtn } from "./ui";

type Kid = { id: string; name: string };

export default function CheckInFlow({ kids, initial }: { kids: Kid[]; initial: string }) {
  const router = useRouter();
  const cam = useRef<CameraCaptureHandle>(null);
  const [childId, setChildId] = useState(initial);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    const photo = cam.current?.capture();
    if (!photo) { setError("The camera is not ready yet."); return; }
    setBusy(true); setError(null);
    const { ok, data } = await postJson("/api/attendance/check-in", "POST", { childId, photo });
    if (!ok) { setError(String(data.error ?? "Something went wrong.")); setBusy(false); return; }
    router.push(`/parent/check-in/done?child=${childId}`);
  }

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">Who is here today?</h1>
      <p className="mt-1.5 font-semibold text-muted">Choose your child and take today&apos;s photo.</p>
      <div className="mt-4 flex flex-col gap-2.5" role="radiogroup" aria-label="Child">
        {kids.map((k) => {
          const on = k.id === childId;
          return (
            <button key={k.id} type="button" role="radio" aria-checked={on} onClick={() => setChildId(k.id)} className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 text-left ${on ? "border-primary bg-primary-tint" : "border-line bg-white"}`}>
              <span className="flex-1 text-lg font-extrabold">{k.name}</span>
              <span className={`flex size-7 items-center justify-center rounded-full border-2 ${on ? "border-mint bg-mint" : "border-line bg-white"}`}>{on && <Check size={16} strokeWidth={3.6} />}</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 aspect-[4/3] overflow-hidden rounded-3xl bg-foreground"><CameraCapture ref={cam} onReadyChange={setReady} /></div>
      {error && <div className="mt-3"><ErrorNote>{error}</ErrorNote></div>}
      <div className="mt-auto pt-5"><button disabled={!ready || busy} onClick={go} className={primaryBtn}><Camera size={20} />{busy ? "Checking in…" : "Take photo and check in"}</button></div>
    </div>
  );
}
