"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const dt = (d: any) =>
  d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "—";

export default function DischargeSummaryPage() {
  const { id, admId } = useParams<{ id: string; admId: string }>();
  const [a, setA] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/hospitals/${id}/admissions/${admId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => (d.admission ? setA(d.admission) : setError(d.error || d.message || "Could not load")))
      .catch(() => setError("Network error"));
  }, [id, admId]);

  if (error) return <p className="p-6 text-sm font-semibold text-red-600">{error}</p>;
  if (!a) return <p className="p-6 text-sm text-slate-500">Loading…</p>;

  const row = "flex justify-between gap-3 border-b border-slate-100 py-1.5 text-sm";
  const box = "mt-4 rounded-2xl border border-slate-200 p-3";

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
          <h1 className="text-xl font-bold text-blue-800">{a.hospitalName}</h1>
          <p className="text-sm text-slate-600">{[a.branchName, a.branchCity].filter(Boolean).join(", ")}</p>
        </div>
        <h2 className="mt-3 text-lg font-bold">Discharge Summary / ডিসচার্জ সামারি</h2>
        {a.status === "ADMITTED" && (
          <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
            Provisional: patient is not discharged yet / প্রাথমিক, রোগী এখনো ডিসচার্জ হননি
          </p>
        )}
        <div className={box}>
          <div className={row}><span>Patient / রোগী</span><b>{a.patientName}</b></div>
          <div className={row}><span>Age · Gender / বয়স · লিঙ্গ</span><span>{a.age ?? "—"} · {a.gender ?? "—"}</span></div>
          {a.patientPhone && <div className={row}><span>Phone / ফোন</span><span>{a.patientPhone}</span></div>}
          <div className={row}><span>Ward · Bed / ওয়ার্ড · বেড</span><span>{a.wardName} · {a.bedNo}</span></div>
          <div className={row}><span>Admitted / ভর্তি</span><span>{dt(a.admittedAt)}</span></div>
          <div className={row}><span>Discharged / ছাড়পত্র</span><span>{dt(a.dischargedAt)}</span></div>
          <div className={row}><span>Length of stay / থাকার সময়</span><b>{a.days} day{a.days > 1 ? "s" : ""} / দিন</b></div>
        </div>
        <div className={box}>
          <p className="text-xs font-bold text-slate-700">Diagnosis / রোগ নির্ণয়</p>
          <p className="mt-1 min-h-[2.5rem] whitespace-pre-wrap text-sm">{a.diagnosis || ""}</p>
        </div>
        <div className={box}>
          <p className="text-xs font-bold text-slate-700">Discharge note &amp; advice / ডিসচার্জ নোট ও পরামর্শ</p>
          <p className="mt-1 min-h-[4rem] whitespace-pre-wrap text-sm">{a.dischargeNote || ""}</p>
        </div>
        <div className={box}>
          <p className="text-xs font-bold text-slate-700">Bed charge / বেড চার্জ</p>
          <p className="mt-1 text-sm">৳{a.dailyRate.toFixed(2)} × {a.days} = <b>৳{a.bedCharge.toFixed(2)}</b></p>
        </div>
        <div className="mt-12 flex justify-between gap-6">
          <div className="w-44 border-t border-slate-400 pt-1 text-center text-xs text-slate-600">Doctor / ডাক্তার</div>
          <div className="w-44 border-t border-slate-400 pt-1 text-center text-xs text-slate-600">Patient or guardian / রোগী বা অভিভাবক</div>
        </div>
        <p className="mt-4 border-t border-slate-200 pt-2 text-center text-xs text-slate-500">Computer generated document / কম্পিউটারে তৈরি</p>
      </div>
    </main>
  );
}
