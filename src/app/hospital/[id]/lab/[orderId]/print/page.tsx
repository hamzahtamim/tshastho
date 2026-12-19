"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const dt = (d: any) =>
  d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "—";

export default function LabReportPrintPage() {
  const { id, orderId } = useParams<{ id: string; orderId: string }>();
  const [o, setO] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/hospitals/${id}/lab-orders/${orderId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => (d.order ? setO(d.order) : setError(d.error || d.message || "Could not load report")))
      .catch(() => setError("Network error"));
  }, [id, orderId]);

  if (error) return <p className="p-6 text-sm font-semibold text-red-600">{error}</p>;
  if (!o) return <p className="p-6 text-sm text-slate-500">Loading…</p>;

  const th = "border-b border-slate-300 px-2 py-1.5 text-left text-xs font-bold text-slate-700";
  const td = "border-b border-slate-100 px-2 py-1.5 text-sm text-slate-900";
  const done = o.status === "COMPLETED";

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20" style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap');
@page { size: A4; margin: 12mm; }
@media print { header, nav, footer { display: none !important; } body { background: #fff !important; } .doc { box-shadow: none !important; border: none !important; padding: 0 !important; } }`}</style>
      <div className="mb-3 flex gap-2 print:hidden">
        <button onClick={() => window.print()} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Print / Save as PDF</button>
        <button onClick={() => window.history.back()} className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-700">Back</button>
      </div>
      <div className="doc rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-[0_8px_30px_rgba(30,64,175,0.08)]">
        <div className="border-b-2 border-blue-700 pb-3">
          <h1 className="text-xl font-bold text-blue-800">{o.hospitalName || "Hospital"}</h1>
          <p className="text-sm text-slate-600">{[o.branchName, o.branchCity].filter(Boolean).join(", ")}</p>
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Laboratory Report / ল্যাব রিপোর্ট</h2>
            <p className="text-sm">Order / অর্ডার: <b>{o.orderNo}</b></p>
            <p className="text-sm">Ordered / অর্ডার সময়: {dt(o.createdAt)}</p>
            <p className="text-sm">Sample / নমুনা সংগ্রহ: {dt(o.sampleCollectedAt)}</p>
            <p className="text-sm">Reported / রিপোর্ট সময়: {dt(o.completedAt)}</p>
          </div>
          <div className="text-right text-sm">
            <p>Patient / রোগী: <b>{o.patientName}</b></p>
            {o.patientPhone && <p>Phone / ফোন: {o.patientPhone}</p>}
            {o.doctorName && <p>Doctor / ডাক্তার: {o.doctorName}</p>}
          </div>
        </div>
        {!done && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">Preliminary: not all results are final / প্রাথমিক রিপোর্ট, সব ফলাফল চূড়ান্ত নয়</p>}
        <table className="mt-4 w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Test / পরীক্ষা</th>
              <th className={th}>Result / ফলাফল</th>
              <th className={th}>Unit / একক</th>
              <th className={th}>Reference / স্বাভাবিক মান</th>
            </tr>
          </thead>
          <tbody>
            {(o.items || []).map((it: any) => (
              <tr key={it.id}>
                <td className={td}>{it.testName}{it.remarks ? <span className="block text-xs text-slate-500">{it.remarks}</span> : null}</td>
                <td className={`${td} ${it.isAbnormal ? "font-bold text-red-700" : ""}`}>
                  {it.resultValue ?? "—"}{it.isAbnormal ? " *" : ""}
                </td>
                <td className={td}>{it.unit || ""}</td>
                <td className={td}>{it.referenceRange || ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">* Outside reference range / স্বাভাবিক মানের বাইরে</p>
        {o.notes && <p className="mt-3 text-sm">Notes / মন্তব্য: {o.notes}</p>}
        <div className="mt-10 flex justify-end">
          <div className="w-48 border-t border-slate-400 pt-1 text-center text-xs text-slate-600">Lab signature / ল্যাব স্বাক্ষর</div>
        </div>
        <p className="mt-4 border-t border-slate-200 pt-2 text-center text-xs text-slate-500">Computer generated report / কম্পিউটারে তৈরি রিপোর্ট</p>
      </div>
    </main>
  );
}
