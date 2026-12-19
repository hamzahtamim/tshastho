"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const dt = (d: string | null) =>
  d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "—";

export default function ErSlipPrintPage() {
  const { id, caseId } = useParams<{ id: string; caseId: string }>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [s, setS] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/hospitals/${id}/emergency/${caseId}/slip`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => (d.slip ? setS(d.slip) : setError(d.error || "Could not load slip")))
      .catch(() => setError("Network error"));
  }, [id, caseId]);

  if (error) return <p className="p-6 text-sm font-semibold text-red-600">{error}</p>;
  if (!s) return <p className="p-6 text-sm text-slate-500">Loading…</p>;

  const vitals: [string, unknown][] =
    s.vitals && typeof s.vitals === "object" ? Object.entries(s.vitals).filter(([, v]) => v !== "" && v != null) : [];

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 pb-20" style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap');
@page { size: A4; margin: 12mm; }
@media print { header, nav, footer { display: none !important; } body { background: #fff !important; } .doc { box-shadow: none !important; border: none !important; padding: 0 !important; } }`}</style>
      <div className="mb-3 flex gap-2 print:hidden">
        <button onClick={() => window.print()} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Print / Save as PDF</button>
        <button onClick={() => window.history.back()} className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-700">Back</button>
      </div>
      <div className="doc rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-[0_8px_30px_rgba(30,64,175,0.08)]">
        <div className="border-b-2 border-red-600 pb-3">
          <h1 className="text-xl font-bold text-red-700">{s.hospitalName}</h1>
          <p className="text-sm text-slate-600">{[s.branchName, s.branchCity].filter(Boolean).join(", ")}</p>
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Emergency Case Slip / জরুরি কেস স্লিপ</h2>
            <p className="text-sm">Case / কেস নং: <b>{s.caseNo}</b></p>
            <p className="text-sm">Arrived / আগমন: {dt(s.arrivedAt)}</p>
            {s.closedAt && <p className="text-sm">Closed / সমাপ্ত: {dt(s.closedAt)}</p>}
          </div>
          <div className="text-right text-sm">
            <p className="rounded-xl bg-red-50 px-3 py-1 text-base font-bold text-red-700">Triage: {s.triage}</p>
            <p className="mt-1 text-slate-600">Status: {s.status}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 text-sm">
          <p>Patient / রোগী: <b>{s.patientName}</b></p>
          <p>Phone / ফোন: {s.patientPhone || "—"}</p>
          <p>Age / বয়স: {s.age ?? "—"}</p>
          <p>Gender / লিঙ্গ: {s.gender || "—"}</p>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
          <p className="font-semibold">Complaint / সমস্যা</p>
          <p>{s.complaint}</p>
        </div>

        {vitals.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-semibold">Vitals / ভাইটালস</p>
            <div className="mt-1 grid grid-cols-3 gap-2 text-sm">
              {vitals.map(([k, v]) => (
                <div key={k} className="rounded-lg border border-slate-200 px-2 py-1">
                  <span className="text-xs uppercase text-slate-500">{k}</span>
                  <div className="font-semibold">{String(v)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {s.notes && <p className="mt-4 text-sm">Notes / মন্তব্য: {s.notes}</p>}

        <div className="mt-10 flex justify-end">
          <div className="w-48 border-t border-slate-400 pt-1 text-center text-xs text-slate-600">Doctor signature / ডাক্তারের স্বাক্ষর</div>
        </div>
        <p className="mt-4 border-t border-slate-200 pt-2 text-center text-xs text-slate-500">Computer generated slip / কম্পিউটারে তৈরি স্লিপ</p>
      </div>
    </main>
  );
}
