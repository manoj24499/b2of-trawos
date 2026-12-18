"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, ImagePlus } from "lucide-react";
import CameraCapture, { type CameraCaptureHandle } from "@/components/CameraCapture";
import { ErrorNote, postJson, primaryBtn, whiteBtn } from "./ui";

const TIPS = ["Face the camera, in good light", "No hats or sunglasses", "Only your child in the frame"];

export default function PhotoStep({ childId, firstName, hasPhoto }: { childId: string; firstName: string; hasPhoto: boolean }) {
  const router = useRouter();
  const cam = useRef<CameraCaptureHandle>(null);
  const [mode, setMode] = useState<"preview" | "camera">(hasPhoto ? "preview" : "camera");
  const [shot, setShot] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  function onFile(f: File | undefined) {
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { setError("That photo is too large. Please choose one under 8 MB."); return; }
    const r = new FileReader();
    r.onload = () => { setShot(String(r.result)); setMode("preview"); setError(null); };
    r.readAsDataURL(f);
  }

  async function save() {
    setBusy(true); setError(null);
    if (shot) {
      const { ok, data } = await postJson(`/api/children/${childId}/photo`, "POST", { photo: shot });
      if (!ok) { setError(String(data.error ?? "Could not save the photo.")); setBusy(false); return; }
    }
    router.push("/parent/register/pickup");
  }

  const current = shot ?? (hasPhoto ? `/api/children/${childId}/photo?v=${version}` : null);

  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-3xl font-extrabold">Add {firstName}&apos;s photo</h1>
      <p className="mt-1.5 font-semibold text-muted">Staff see this on the daily list. It is not used for face matching.</p>
      <div className="mx-auto mt-6 size-56 overflow-hidden rounded-full border-4 border-dashed border-primary bg-primary-tint p-2.5">
        <div className="size-full overflow-hidden rounded-full bg-black">
          {mode === "camera" ? <CameraCapture ref={cam} onReadyChange={setReady} /> : current ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={current} alt={`${firstName}'s photo`} className="size-full object-cover" onError={() => setVersion((n) => n)} /> : null}
        </div>
      </div>
      <ul className="mt-6 flex flex-col gap-2.5 px-1">
        {TIPS.map((t) => <li key={t} className="flex items-center gap-2.5 text-[15px] font-bold"><span className="flex size-6 items-center justify-center rounded-full bg-mint"><Check size={14} strokeWidth={3.4} /></span>{t}</li>)}
      </ul>
      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      <div className="mt-auto flex flex-col gap-2.5 pt-5">
        {mode === "camera" ? (
          <>
            <button type="button" disabled={!ready} className={primaryBtn} onClick={() => { const s = cam.current?.capture(); if (s) { setShot(s); setMode("preview"); } }}><Camera size={20} />Take photo</button>
            <label className={`${whiteBtn} cursor-pointer`}><ImagePlus size={18} />Choose from gallery<input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} /></label>
          </>
        ) : (
          <>
            <button type="button" className={whiteBtn} onClick={() => { setShot(null); setMode("camera"); }}><Camera size={18} />Retake photo</button>
            <button type="button" disabled={busy || !current} className={primaryBtn} onClick={save}>{busy ? "Saving…" : "Use this photo"}</button>
          </>
        )}
      </div>
    </div>
  );
}
