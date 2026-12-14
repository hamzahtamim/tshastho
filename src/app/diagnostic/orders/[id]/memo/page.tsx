"use client";
/* eslint-disable @next/next/no-html-link-for-pages */

import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { useEffect, useState } from "react";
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

  useEffect(() => {
    try {
      const s = localStorage.getItem("diag_memo_fmt") as Fmt | null;
      if (s && FMTS.some((f) => f.key === s)) setFmt(s);
    } catch {}
  }, []);
  const pick = (k: Fmt) => {
    setFmt(k);
    try { localStorage.setItem("diag_memo_fmt", k); } catch {}
  };

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/orders/${id}?memo=1`, { credentials: "include" }).then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setErr(d.message || "Failed")))
      .catch(() => setErr("Failed to load"));
  }, [user, id]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!data) return <p className="p-6 text-slate-500">Loading...</p>;

  const { order: o, center } = data;
  const f = FMTS.find((x) => x.key === fmt)!;
  const small = fmt === "t58" || fmt === "t80";
  const fmtDate = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const delivery = o.items.reduce((m: any, i: any) => (i.promisedAt && (!m || new Date(i.promisedAt) > m) ? new Date(i.promisedAt) : m), null) || o.createdAt;
  const policy: string[] = center.memoPolicy
    ? String(center.memoPolicy).split("\n").map((s: string) => s.trim()).filter(Boolean)
    : DEFAULT_POLICY;
  const portalId = center.id || o.diagnosticId;
  const refName = o.referrer ? doctorLabel(o.referrer, { degree: false }) + (o.referrer.degree ? " (" + o.referrer.degree + ")" : "") : "Self";
  const ageSex = (o.patient.age ? `${o.patient.age}${o.patient.ageUnit}` : "-") + " / " + (o.patient.gender || "-");
  const btn = (on: boolean) => `rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] text-white shadow" : "bg-white border border-slate-300 text-slate-700"}`;

  return (
    <div>
      <style>{`@media print { @page { size: ${f.page}; margin: ${f.margin}; } body { background: #fff !important; } .memo-sheet { width: 100% !important; box-shadow: none !important; border: 0 !important; padding: 0 !important; } }`}</style>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden">
        {FMTS.map((x) => (
          <button key={x.key} onClick={() => pick(x.key)} className={btn(fmt === x.key)}>{x.label}</button>
        ))}
        <button onClick={() => window.print()} className="rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-5 py-1.5 text-sm font-bold text-white shadow">Print</button>
        <a href="/diagnostic/reception" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700">New Order</a>
        <a href="/diagnostic/orders" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700">Orders</a>
      </div>

      <div className="memo-sheet mx-auto bg-white text-black shadow-md" style={{ width: f.width, maxWidth: "100%", fontSize: f.fs, padding: small ? 8 : 24, lineHeight: 1.35 }}>
        <div className="text-center">
          <p className="font-black" style={{ fontSize: small ? f.fs + 3 : f.fs + 8 }}>{center.name}</p>
          <p>{[center.address, center.city].filter(Boolean).join(", ")}</p>
          {center.phone && <p>Phone: {center.phone}</p>}
          <p className={`mt-1 font-bold uppercase ${small ? "" : "inline-block rounded-md border-2 border-black px-4 py-0.5 tracking-widest"}`}>Money Receipt</p>
        </div>
        <hr className="my-2 border-dashed border-black" />

        <div className={small ? "space-y-0.5" : "grid grid-cols-2 gap-x-6 gap-y-1"}>
          <p><b>Memo:</b> {o.orderNo}</p>
          <p><b>Date:</b> {fmtDate(o.createdAt)}</p>
          <p><b>Patient:</b> {o.patient.name} ({o.patient.patientNo})</p>
          <p><b>Age/Sex:</b> {ageSex}</p>
          {o.patient.phone && <p><b>Phone:</b> {o.patient.phone}</p>}
          <p><b>Ref:</b> {refName}</p>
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
                <td className="py-0.5 pr-2">{i.testName}{!small && <span className="text-xs text-gray-500"> ({i.testCode})</span>}</td>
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

        <p className="text-center font-semibold">Report delivery: {fmtDate(delivery)}</p>

        <div className={`mt-2 flex items-center justify-center gap-3 ${small ? "" : "flex-wrap"}`}>
          <Barcode value={o.orderNo} height={small ? 36 : 50} width={small ? 1.2 : 1.6} fontSize={11} margin={0} />
          <QRCodeSVG value={o.orderNo} size={small ? 56 : 72} />
        </div>

        {portalId && (
          <div className="mt-2 flex items-center justify-center gap-2 border-t border-dashed border-slate-300 pt-2">
            <QRCodeSVG value={`${typeof window !== "undefined" ? window.location.origin : ""}/diagnostics/${portalId}/portal`} size={small ? 56 : 64} />
            <div className="text-left leading-tight" style={{ fontSize: f.fs - 1 }}>
              <div className="font-bold">Online report &amp; payment</div>
              <div>Scan to open patient portal</div>
              <div>Login: your phone + Memo no <b>{o.orderNo}</b></div>
            </div>
          </div>
        )}

        <div className="mt-3 rounded-md border border-black p-2" style={{ fontSize: f.fs - 1 }}>
          <p className="mb-0.5 font-bold">Terms &amp; Conditions / শর্তাবলি</p>
          <ol className="list-decimal space-y-0.5 pl-4">
            {policy.map((p, i) => <li key={i}>{p}</li>)}
          </ol>
        </div>

        <p className="mt-3 border-t border-slate-300 pt-1 text-center" style={{ fontSize: f.fs - 2 }}>
          Software by <b>Tshastho</b> &middot; tshastho.com
        </p>
      </div>
    </div>
  );
}
