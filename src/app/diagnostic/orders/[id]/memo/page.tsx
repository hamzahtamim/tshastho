"use client";
/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */

import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useParams } from "next/navigation";
import Barcode from "react-barcode";
import { QRCodeSVG } from "qrcode.react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

type Fmt = "t58" | "t80" | "a5" | "a4";
const FMTS: { key: Fmt; label: string; page: string; margin: string; width: string; fs: number }[] = [
  { key: "t58", label: "58mm", page: "58mm auto", margin: "2mm", width: "58mm", fs: 10 },
  { key: "t80", label: "80mm Thermal", page: "80mm auto", margin: "2mm", width: "80mm", fs: 11 },
  { key: "a5", label: "A5", page: "A5", margin: "8mm", width: "148mm", fs: 12.5 },
  { key: "a4", label: "A4", page: "A4", margin: "12mm", width: "210mm", fs: 14 },
];
// printable area (mm) of paper formats: memo is scaled to fit ONE page
const FIT: Partial<Record<Fmt, { cw: number; ch: number }>> = { a5: { cw: 132, ch: 190 }, a4: { cw: 186, ch: 269 } };
const PCA: any = { WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" };
const RAINBOW = "linear-gradient(90deg,#ff6b6b,#ffd93d,#6bcb77,#4d96ff,#c77dff,#ff6b6b)";
const SHEEN = "linear-gradient(120deg,rgba(77,150,255,.07),rgba(199,125,255,.07) 30%,rgba(255,217,61,.07) 55%,rgba(107,203,119,.07) 80%,rgba(77,150,255,.07))";

const DEFAULT_POLICY = [
  "রিপোর্টের হার্ড কপি ৭ দিনের মধ্যে সংগ্রহ করতে হবে।",
  "দুর্ঘটনা, বিদ্যুৎ বিভ্রাট বা অনিবার্য কারণে রিপোর্ট দিতে দেরি হলে কর্তৃপক্ষ দায়ী থাকবে না।",
  "রিপোর্ট নেওয়ার সময় এই মেমো সঙ্গে আনুন।",
];

export default function Memo() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [fmt, setFmt] = useState<Fmt>("t80");
  const [copies, setCopies] = useState<1 | 2>(1);
  const [room, setRoomState] = useState("");
  const [mpo, setMpo] = useState<any>(null);

  useEffect(() => {
    try {
      const s = localStorage.getItem("diag_memo_fmt") as Fmt | null;
      if (s && FMTS.some((f) => f.key === s)) setFmt(s);
      if (localStorage.getItem("diag_memo_copies") === "2") setCopies(2);
    } catch {}
  }, []);
  useEffect(() => {
    try { setRoomState(localStorage.getItem("diag_memo_room_" + id) || ""); } catch {}
  }, [id]);

  const pick = (k: Fmt) => {
    setFmt(k);
    try { localStorage.setItem("diag_memo_fmt", k); } catch {}
  };
  const pickCopies = (n: 1 | 2) => {
    setCopies(n);
    try { localStorage.setItem("diag_memo_copies", String(n)); } catch {}
  };
  const setRoom = (v: string) => {
    setRoomState(v);
    try { localStorage.setItem("diag_memo_room_" + id, v); } catch {}
  };
  const chgMp = (patch: any, api: any) => {
    setMpo((p: any) => ({ ...(p || {}), ...patch }));
    fetch("/api/diagnostic/branding", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(api) }).catch(() => {});
  };

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/orders/${id}?memo=1`, { credentials: "include" }).then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setErr(d.message || "Failed")))
      .catch(() => setErr("Failed to load"));
  }, [user, id]);

  const printRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  useLayoutEffect(() => {
    const run = () => {
      const root = printRef.current;
      if (!root) return;
      const pg = FIT[fmt];
      root.querySelectorAll<HTMLElement>(".memo-zoom").forEach((w) => {
        w.style.zoom = "1";
        if (!pg) return;
        const sh = w.querySelector<HTMLElement>(".memo-sheet");
        if (!sh) return;
        const mm = (sh.offsetHeight * 25.4) / 96;
        if (mm > pg.ch) w.style.zoom = String(Math.max(0.4, pg.ch / mm));
      });
    };
    run();
    window.addEventListener("beforeprint", run);
    const t = setTimeout(run, 400);
    try { (document as any).fonts?.ready.then(run); } catch {}
    return () => { window.removeEventListener("beforeprint", run); clearTimeout(t); };
  }, [data, fmt, copies, room, mpo, mounted]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!data) return <p className="p-6 text-slate-500">Loading...</p>;

  const { order: o, center } = data;
  const f = FMTS.find((x) => x.key === fmt)!;
  const small = fmt === "t58" || fmt === "t80";
  const mp: any = { ...(center.memoPrefs || {}), ...(mpo || {}) };
  const showLogo = mp.logo !== false && !!center.logo;
  const logoSize = small ? 34 : fmt === "a5" ? 46 : 58;
  const pad = small ? 8 : fmt === "a5" ? 16 : 22;
  const fmtDate = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const delivery = o.items.reduce((m: any, i: any) => (i.promisedAt && (!m || new Date(i.promisedAt) > m) ? new Date(i.promisedAt) : m), null) || o.createdAt;
  const policy: string[] = center.memoPolicy
    ? String(center.memoPolicy).split("\n").map((s: string) => s.trim()).filter(Boolean)
    : DEFAULT_POLICY;
  const portalId = center.id || o.diagnosticId;
  const refName = o.referrer ? doctorLabel(o.referrer, { degree: false }) + (o.referrer.degree ? " (" + o.referrer.degree + ")" : "") : "Self";
  const ageSex = (o.patient.age ? `${o.patient.age}${o.patient.ageUnit}` : "-") + " / " + (o.patient.gender || "-");
  const isDue = Number(o.due) > 0;
  const rm = (code: string) => {
    const v = mp.rooms?.[code];
    return v ? String(v).replace(/^(room|rm)\.?\s*/i, "") : "";
  };
  const btn = (on: boolean) => `rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] text-white shadow" : "bg-white border border-slate-300 text-slate-700"}`;
  const labels = copies === 2 ? ["PATIENT COPY", "OFFICE COPY"] : [""];

  const stamp = (
    <span
      className="inline-block rounded border-2 px-2 py-0.5 font-black tracking-widest"
      style={{ fontSize: small ? 11 : 15, transform: "rotate(-8deg)", opacity: 0.8, color: isDue ? "#b91c1c" : "#047857", borderColor: isDue ? "#b91c1c" : "#047857", ...PCA }}
    >
      {isDue ? "DUE" : "PAID"}
    </span>
  );

  const pgFit = FIT[fmt];
  const sheet = (label: string, idx: number, pr = false) => (
    <div key={(pr ? "p" : "s") + idx} className="memo-page">
      <div className={pr ? "memo-zoom" : ""} style={pr ? { width: pgFit ? pgFit.cw + "mm" : f.width, margin: "0 auto" } : undefined}>
      <div className={`memo-sheet relative mx-auto overflow-hidden bg-white text-black ${pr ? "" : "shadow-md"}`} style={{ width: pr ? "100%" : f.width, maxWidth: "100%", fontSize: f.fs, lineHeight: 1.35, padding: pad, ...(mp.holo ? { backgroundImage: SHEEN, ...PCA } : {}) }}>
        {mp.holo && (
          <>
            {center.logo && <div aria-hidden className="pointer-events-none absolute inset-0" style={{ backgroundImage: `url(${center.logo})`, backgroundRepeat: "no-repeat", backgroundPosition: "center", backgroundSize: "44%", opacity: 0.07, filter: "grayscale(1)", WebkitMaskImage: "radial-gradient(circle at center,#000 22%,transparent 66%)", maskImage: "radial-gradient(circle at center,#000 22%,transparent 66%)", ...PCA }} />}
            <div aria-hidden className="pointer-events-none absolute left-0 right-0 top-0" style={{ height: 5, background: RAINBOW, ...PCA }} />
            <div aria-hidden className="pointer-events-none absolute bottom-0 left-0 right-0" style={{ height: 5, background: RAINBOW, ...PCA }} />
          </>
        )}

        <div className="flex items-center gap-2">
          {showLogo && <img src={center.logo} alt="" className="shrink-0 rounded object-contain" style={{ height: logoSize, width: logoSize }} />}
          <div className="min-w-0 flex-1 text-center">
            <p className="font-black leading-tight" style={{ fontSize: small ? f.fs + 3 : f.fs + 8 }}>{center.name}</p>
            <p>{[center.address, center.city].filter(Boolean).join(", ")}</p>
            {center.phone && <p>Phone: {center.phone}</p>}
          </div>
          {showLogo && <div className="shrink-0" style={{ width: logoSize }} />}
        </div>

        <div className="relative mt-1 flex items-center justify-center">
          <span className={`font-bold uppercase ${small ? "" : "inline-block rounded-md border-2 border-black px-4 py-0.5 tracking-widest"}`}>Money Receipt</span>
          {!small && <span className="absolute right-0 top-1/2 -translate-y-1/2">{stamp}</span>}
        </div>
        {small && <div className="mt-1 text-center">{stamp}</div>}
        {label && <p className="mt-0.5 text-center font-bold tracking-widest" style={{ fontSize: f.fs - 2 }}>— {label} —</p>}
        <hr className="my-2 border-dashed border-black" />

        <div className={small ? "space-y-0.5" : "grid grid-cols-2 gap-x-6 gap-y-1"}>
          <p><b>Memo:</b> {o.orderNo}</p>
          <p><b>Date:</b> {fmtDate(o.createdAt)}</p>
          <p><b>Patient:</b> {o.patient.name} ({o.patient.patientNo})</p>
          <p><b>Age/Sex:</b> {ageSex}</p>
          {o.patient.phone && <p><b>Phone:</b> {o.patient.phone}</p>}
          <p><b>Ref:</b> {refName}</p>
          {room && <p><b>Room:</b> <span className="font-black">{room}</span></p>}
        </div>
        <hr className="my-2 border-dashed border-black" />

        <table className="w-full">
          <thead>
            <tr className="border-b border-black text-left">
              {!small && <th className="w-8 py-1">SL</th>}
              <th className="py-1">Test</th>
              <th className="py-1 text-right">Price</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i: any, n: number) => (
              <tr key={i.id} className={small ? "" : "border-b border-slate-200"}>
                {!small && <td className="py-1 align-top">{n + 1}</td>}
                <td className="py-0.5 pr-2">
                  {i.testName}
                  {rm(i.testCode) && <span className="ml-1 font-bold">[Room {rm(i.testCode)}]</span>}
                  {!small && <span className="text-xs text-gray-500"> ({i.testCode})</span>}
                </td>
                <td className="py-0.5 text-right align-top">{Number(i.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="my-2 border-dashed border-black" />

        <div className="ml-auto w-full space-y-0.5" style={{ maxWidth: small ? 260 : 300 }}>
          <p className="flex justify-between"><span>Subtotal</span><span>{Number(o.subtotal)}</span></p>
          <p className="flex justify-between"><span>Discount</span><span>{Number(o.discount)}</span></p>
          <p className="flex justify-between border-t border-black pt-0.5 font-bold"><span>Total</span><span>{Number(o.total)}</span></p>
          <p className="flex justify-between"><span>Paid</span><span>{Number(o.paid)}</span></p>
          <p className="flex justify-between border-t border-black pt-0.5 font-black" style={{ fontSize: f.fs + 2 }}><span>Due</span><span>{Number(o.due)}</span></p>
        </div>
        <hr className="my-2 border-dashed border-black" />

        <div className="rounded-md border-2 border-black py-1 text-center font-black" style={{ fontSize: f.fs + 1 }}>
          Collect report on: {fmtDate(delivery)}
        </div>

        <div className={`mt-2 flex items-center justify-center gap-3 ${small ? "" : "flex-wrap"}`}>
          <Barcode value={o.orderNo} height={small ? 36 : 44} width={small ? 1.2 : 1.5} fontSize={11} margin={0} />
          <QRCodeSVG value={o.orderNo} size={small ? 56 : 60} />
        </div>

        {portalId && (
          <div className="mt-2 flex items-center justify-center gap-2 border-t border-dashed border-slate-300 pt-2">
            <QRCodeSVG value={`${typeof window !== "undefined" ? window.location.origin : ""}/diagnostics/${portalId}/portal`} size={small ? 56 : 60} />
            <div className="text-left leading-tight" style={{ fontSize: f.fs - 1 }}>
              <div className="font-bold">Online report &amp; payment</div>
              <div>Scan to open patient portal</div>
              <div>Login: your phone + Memo no <b>{o.orderNo}</b></div>
            </div>
          </div>
        )}

        {mp.holo && (
          <div className="mt-2 flex items-center justify-center gap-2" style={{ fontSize: f.fs - 1 }}>
            <span className="inline-flex items-center justify-center rounded-full font-black text-white" style={{ width: 26, height: 26, background: "conic-gradient(#ff6b6b,#ffd93d,#6bcb77,#4d96ff,#c77dff,#ff6b6b)", ...PCA }}>
              <span className="inline-flex items-center justify-center rounded-full bg-white text-black" style={{ width: 16, height: 16, fontSize: 10 }}>✓</span>
            </span>
            <span className="font-bold tracking-wide">Authentic Memo &middot; {o.orderNo}</span>
          </div>
        )}

        <div className="mt-2 rounded-md border border-black p-2" style={{ fontSize: f.fs - 1.5 }}>
          <p className="mb-0.5 font-bold">Terms &amp; Conditions / শর্তাবলি</p>
          {policy.map((t, n) => <p key={n}>{n + 1}. {t}</p>)}
        </div>

        <div className="mt-2 flex items-center justify-center gap-1.5 border-t border-slate-300 pt-1.5" style={{ fontSize: f.fs - 2 }}>
          <span>Powered by</span>
          <img src="/logo.png" alt="Tshastho" className="object-contain" style={{ height: small ? 12 : 16 }} />
          <span>&middot; tshastho.com</span>
        </div>
      </div>
      </div>
    </div>
  );

  return (
    <div>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden">
        {FMTS.map((x) => (
          <button key={x.key} onClick={() => pick(x.key)} className={btn(fmt === x.key)}>{x.label}</button>
        ))}
        <button onClick={() => pickCopies(1)} className={btn(copies === 1)}>1 Copy</button>
        <button onClick={() => pickCopies(2)} className={btn(copies === 2)}>2 Copies</button>
        <button onClick={() => window.print()} className="rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-5 py-1.5 text-sm font-bold text-white shadow">Print</button>
        <input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room no" className="w-24 rounded-full border border-slate-300 px-3 py-1.5 text-sm" />
        <label className="flex items-center gap-1 text-sm font-semibold text-slate-700"><input type="checkbox" checked={mp.logo !== false} onChange={(e) => chgMp({ logo: e.target.checked }, { memoLogo: e.target.checked })} />Logo</label>
        <label className="flex items-center gap-1 text-sm font-semibold text-slate-700"><input type="checkbox" checked={!!mp.holo} onChange={(e) => chgMp({ holo: e.target.checked }, { memoHolo: e.target.checked })} />Hologram</label>
        <a href="/diagnostic/reception" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700">New Order</a>
        <a href="/diagnostic/orders" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700">Orders</a>
      </div>

      <div className="memo-screen">{labels.map((l, i) => sheet(l, i))}</div>
      {mounted && createPortal(
        <div className="memo-print-root" ref={printRef}>
          <style>{`
            .memo-print-root { position: absolute; left: -99999px; top: 0; visibility: hidden; width: ${pgFit ? pgFit.cw + "mm" : f.width}; }
            @media print {
              @page { size: ${f.page}; margin: ${f.margin}; }
              html, body { background: #fff !important; height: auto !important; margin: 0 !important; padding: 0 !important; }
              body > *:not(.memo-print-root) { display: none !important; }
              .memo-print-root { position: static !important; left: auto !important; visibility: visible !important; width: auto !important; }
              .memo-sheet { box-shadow: none !important; margin: 0 auto !important; }
              .memo-page { break-inside: avoid; page-break-inside: avoid; }
              .memo-page + .memo-page { break-before: page; page-break-before: always; }
              * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            }
          `}</style>
          {labels.map((l, i) => sheet(l, i, true))}
        </div>,
        document.body
      )}
    </div>
  );
}
