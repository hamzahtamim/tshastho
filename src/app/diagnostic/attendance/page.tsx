"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readQ, enqueue, toDataUrl, syncQueue } from "@/lib/diagnostic/offlineQueue";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Camera, CheckCircle2, Loader2, LogIn, LogOut, MapPin, QrCode, Clock } from "lucide-react";

type Rec = { checkIn: string | null; checkOut: string | null; status: string; lateMin: number; workedMin: number; overtimeMin: number } | null;
type Info = {
  date: string; record: Rec; isOff: boolean;
  shift: { name: string; startTime: string; endTime: string } | null;
  methods: string[]; requireSelfie: boolean;
  geo: { lat: number; lng: number; radiusM: number } | null;
};

function dist(a: number, b: number, c: number, d: number) {
  const R = 6371000, r = Math.PI / 180;
  const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(x)));
}
const tm = (s: string | null) => (s ? new Date(s).toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit" }) : "--:--");
const hm = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;

async function shrink(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const s = Math.min(1, 640 / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
  cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
  return await new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("img"))), "image/jpeg", 0.72));
}
function deviceId() {
  try {
    let v = localStorage.getItem("tsh_dev");
    if (!v) { v = crypto.randomUUID(); localStorage.setItem("tsh_dev", v); }
    return v;
  } catch { return undefined; }
}

export default function AttendancePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF", "DIAGNOSTIC_OWNER"]);
  const [info, setInfo] = useState<Info | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number; acc: number } | null>(null);
  const [gpsErr, setGpsErr] = useState("");
  const [selfie, setSelfie] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [qr, setQr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    let r: Response;
    try { r = await fetch("/api/diagnostic/hr/attendance/punch", { credentials: "include" }); }
    catch { try { const c = JSON.parse(localStorage.getItem("diag_att_info") || "null"); if (c) { setInfo(c); setMsg("Offline mode: showing last known info"); } else setErr("No internet"); } catch {} return; }
    const d = await r.json();
    if (!r.ok) return setErr(d.message || "Load hoyni");
    setInfo(d); try { localStorage.setItem("diag_att_info", JSON.stringify(d)); } catch {}
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => { try { const q = new URLSearchParams(location.search).get("qr"); if (q) setQr(q); } catch {} }, []);

  const getPos = useCallback(() => {
    setGpsErr("");
    if (!navigator.geolocation) return setGpsErr("GPS is not available on this phone");
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      () => setGpsErr("Allow location permission and turn GPS on"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, []);
  useEffect(() => { if (info && info.methods.includes("SELFIE_GPS")) getPos(); }, [info, getPos]);

  const method = info ? (qr && info.methods.includes("QR") ? "QR" : info.methods.includes("SELFIE_GPS") ? "SELFIE_GPS" : info.methods[0]) : "";
  const d = pos && info?.geo ? dist(pos.lat, pos.lng, info.geo.lat, info.geo.lng) : null;
  const inside = d != null && info?.geo ? d <= info.geo.radiusM : null;
  const rec = info?.record;
  const action: "IN" | "OUT" | null = !rec?.checkIn ? "IN" : !rec?.checkOut ? "OUT" : null;

  async function pickSelfie(f?: File | null) {
    if (!f) return;
    setSelfie(f); setPreview(URL.createObjectURL(f));
  }

  const [queued, setQueued] = useState(0);
  async function queueIt(body: any) {
    const item: any = { id: String(Date.now()), at: Date.now(), body: { ...body } };
    if (!body.selfieUrl && selfie) item.selfieData = await toDataUrl(await shrink(selfie));
    enqueue(item);
    setQueued(readQ().length);
    setMsg("Offline: punch saved on this phone. It will sync automatically when online.");
    setSelfie(null); setPreview("");
  }
  async function syncNow() {
    const r = await syncQueue();
    setQueued(r.left);
    if (r.sent) { setMsg(r.sent + " offline punch(es) synced"); load(); }
    if (r.failed.length) setErr(r.failed.join(" | "));
  }
  useEffect(() => {
    setQueued(readQ().length);
    const f = () => { syncNow(); };
    window.addEventListener("online", f);
    if (navigator.onLine && readQ().length) f();
    return () => window.removeEventListener("online", f);
  }, []);

  async function punch() {
    if (!action || !info) return;
    setBusy(true); setMsg(""); setErr("");
    let body: any = null;
    try {
      body = { action, method, deviceId: deviceId() };
      if (method === "SELFIE_GPS") {
        if (!pos) { getPos(); throw new Error("Could not get location, please try again"); }
        if (info.requireSelfie && !selfie) throw new Error("Age selfie tulun");
        body.lat = pos.lat; body.lng = pos.lng; body.accuracy = pos.acc;
        if (!navigator.onLine) { await queueIt(body); setBusy(false); return; }
        if (selfie) {
          const fd = new FormData();
          fd.append("file", await shrink(selfie), "selfie.jpg");
          const u = await fetch("/api/upload?private=1", { method: "POST", credentials: "include", body: fd });
          const ud = await u.json();
          if (!u.ok || !ud.url) throw new Error(ud.error || "Selfie upload hoyni");
          body.selfieUrl = ud.url;
        }
      } else if (method === "QR") body.qrToken = qr;
      const r = await fetch("/api/diagnostic/hr/attendance/punch", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Hoyni");
      setMsg(j.message || "Hoyeche"); setSelfie(null); setPreview(""); load();
    } catch (e: any) { if (body && e instanceof TypeError) await queueIt(body); else setErr(e.message || "Hoyni"); }
    setBusy(false);
  }

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="mx-auto max-w-md space-y-4 p-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] p-5 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <Clock size={140} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 -right-4 text-white/10" />
        <div className="relative">
          <div className="flex items-center gap-2 text-sm font-semibold opacity-90"><Clock size={16} /> Attendance</div>
          <div className="mt-1 text-2xl font-black">{info?.date || "..."}</div>
          <div className="mt-1 text-sm opacity-90">
            {info?.isOff ? "Today is your day off" : info?.shift ? `${info.shift.name} · ${info.shift.startTime} - ${info.shift.endTime}` : "No shift set"}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-white/15 p-2"><div className="text-[11px] opacity-80">In</div><div className="font-bold">{tm(rec?.checkIn ?? null)}</div></div>
            <div className="rounded-2xl bg-white/15 p-2"><div className="text-[11px] opacity-80">Out</div><div className="font-bold">{tm(rec?.checkOut ?? null)}</div></div>
            <div className="rounded-2xl bg-white/15 p-2"><div className="text-[11px] opacity-80">Kaj</div><div className="font-bold">{rec?.workedMin ? hm(rec.workedMin) : "--"}</div></div>
          </div>
          {rec?.status && rec.status !== "PRESENT" && <div className="mt-3 text-sm font-semibold">Status: {rec.status}{rec.lateMin ? ` (${rec.lateMin} min late)` : ""}</div>}
        </div>
      </div>

      {queued > 0 && <div className={CARD + " !p-4 text-sm text-amber-700"}>{queued} punch(es) saved offline; will auto sync when online. <button onClick={syncNow} className="ml-1 underline">Ekhoni sync</button></div>}

      {err && !info && <div className={CARD + " !p-4 text-sm text-red-600"}>{err}</div>}

      {info && method === "SELFIE_GPS" && (
        <div className={CARD + " !p-4 space-y-3"}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold"><MapPin size={16} /> Location</div>
            <button onClick={getPos} className="text-xs font-semibold text-blue-600">Refresh</button>
          </div>
          {gpsErr ? <div className="text-sm text-red-600">{gpsErr}</div>
            : !pos ? <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="animate-spin" size={14} /> Location khujchi...</div>
            : info.geo ? (
              <div className={"rounded-xl p-3 text-sm font-semibold " + (inside ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>
                {inside ? `Inside the branch (${d}m)` : `${d}m from the branch (limit ${info.geo.radiusM}m)`}
              </div>
            ) : <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">Branch location is not set; ask the owner</div>}
          {action && info.requireSelfie && (
            <div>
              <input ref={fileRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => pickSelfie(e.target.files?.[0])} />
              {preview ? (
                <div className="flex items-center gap-3">
                  <img src={preview} alt="selfie" className="h-20 w-20 rounded-2xl object-cover" />
                  <button onClick={() => fileRef.current?.click()} className={ui.btnGhost}>Abar tulun</button>
                </div>
              ) : (
                <button onClick={() => fileRef.current?.click()} className={ui.btnGhost + " flex w-full items-center justify-center gap-2"}><Camera size={16} /> Selfie tulun</button>
              )}
            </div>
          )}
        </div>
      )}

      {info && method === "QR" && action && (
        <div className={CARD + " !p-4 space-y-2"}>
          <div className="flex items-center gap-2 text-sm font-bold"><QrCode size={16} /> Branch QR</div>
          <input value={qr} onChange={(e) => setQr(e.target.value)} placeholder="QR token (scan korle auto ashe)" className={ui.field} />
        </div>
      )}

      {msg && <div className="rounded-2xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{msg}</div>}
      {err && info && <div className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-red-700">{err}</div>}

      {info && (action ? (
        <button onClick={punch} disabled={busy || info.isOff && false} className={ui.btn + " flex w-full items-center justify-center gap-2 !py-4 text-base"}>
          {busy ? <Loader2 className="animate-spin" size={18} /> : action === "IN" ? <LogIn size={18} /> : <LogOut size={18} />}
          {action === "IN" ? "Check in" : "Check out"}
        </button>
      ) : (
        <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-700"><CheckCircle2 size={18} /> Ajker attendance shesh</div>
      ))}
    </div>
  );
}
