"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const dt = (d: string | null) =>
  d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "—";

export default function TripSlipPrintPage() {
  const { id, tripId } = useParams<{ id: string; tripId: string }>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [s, setS] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/hospitals/${id}/ambulance-trips/${tripId}/slip`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => (d.slip ? setS(d.slip) : setError(d.error || "Could not load slip")))
      .catch(() => setError("Network error"));
  }, [id, tripId]);

  if (error) return <p className="p-6 text-sm font-semibold text-red-600">{error}</p>;
  if (!s) return <p className="p-6 text-sm text-slate-500">Loading…</p>;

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
        <div className="border-b-2 border-blue-700 pb-3">
          <h1 className="text-xl font-bold text-blue-800">{s.hospitalName}</h1>
          <p className="text-sm text-slate-600">{[s.branchName, s.branchCity].filter(Boolean).join(", ")}</p>
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Ambulance Trip Slip / অ্যাম্বুলেন্স ট্রিপ স্লিপ</h2>
            <p className="text-sm">Trip / ট্রিপ নং: <b>{s.tripNo}</b></p>
            <p className="text-sm">Vehicle / গাড়ি: {s.ambulance?.regNo} ({s.ambulance?.type})</p>
          </div>
          <p className="rounded-xl bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">{s.status}</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 text-sm">
          <p>Patient / রোগী: <b>{s.patientName}</b></p>
          <p>Phone / ফোন: {s.patientPhone || "—"}</p>
          <p>Pickup / পিকআপ: {s.pickup}</p>
          <p>Destination / গন্তব্য: {s.destination}</p>
          <p>Distance / দূরত্ব: {s.distanceKm != null ? `${s.distanceKm} km` : "—"}</p>
          <p>Requested / অনুরোধ: {dt(s.requestedAt)}</p>
          <p>Dispatched / রওনা: {dt(s.dispatchedAt)}</p>
          <p>Completed / সমাপ্ত: {dt(s.completedAt)}</p>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-right text-base">
          Fare / ভাড়া: <b>৳{Number(s.fare || 0).toFixed(0)}</b>
        </div>

        {s.notes && <p className="mt-4 text-sm">Notes / মন্তব্য: {s.notes}</p>}

        <div className="mt-10 flex justify-between">
          <div className="w-44 border-t border-slate-400 pt-1 text-center text-xs text-slate-600">Patient / guardian / রোগী বা অভিভাবক</div>
          <div className="w-44 border-t border-slate-400 pt-1 text-center text-xs text-slate-600">Driver / চালক</div>
        </div>
        <p className="mt-4 border-t border-slate-200 pt-2 text-center text-xs text-slate-500">Computer generated slip / কম্পিউটারে তৈরি স্লিপ</p>
      </div>
    </main>
  );
}
