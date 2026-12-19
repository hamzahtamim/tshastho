"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const m = (n: any) => Number(n || 0).toFixed(2);
const dt = (d: any) =>
  d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" }) : "";

export default function InvoicePrintPage() {
  const { id, invId } = useParams<{ id: string; invId: string }>();
  const [inv, setInv] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/hospitals/${id}/invoices/${invId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const x = d.invoice ?? d;
        if (!x || d.error || !x.invoiceNo) setError(d.error || d.message || "Could not load invoice");
        else setInv(x);
      })
      .catch(() => setError("Network error"));
  }, [id, invId]);

  if (error) return <p className="p-6 text-sm font-semibold text-red-600">{error}</p>;
  if (!inv) return <p className="p-6 text-sm text-slate-500">Loading…</p>;

  const items: any[] = inv.items || [];
  const pays: any[] = inv.payments || [];
  const total = Number(inv.total || 0);
  const paid = Number(inv.paidAmount || 0);
  const due = Math.max(total - paid, 0);
  const th = "border-b border-slate-300 px-2 py-1.5 text-left text-xs font-bold text-slate-700";
  const td = "border-b border-slate-100 px-2 py-1.5 text-sm text-slate-900";

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20" style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap');
@page { size: A4; margin: 12mm; }
@media print { header, nav, footer { display: none !important; } body { background: #fff !important; } .doc { box-shadow: none !important; border: none !important; padding: 0 !important; } }`}</style>
      <div className="mb-3 flex gap-2 print:hidden">
        <button onClick={() => window.print()} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          Print / Save as PDF
        </button>
        <button onClick={() => window.history.back()} className="rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-700">Back</button>
      </div>
      <div className="doc relative rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-[0_8px_30px_rgba(30,64,175,0.08)]">
        {inv.status === "VOID" && (
          <p className="absolute right-6 top-6 rotate-6 rounded-lg border-2 border-red-500 px-3 py-1 text-lg font-bold text-red-500">VOID / বাতিল</p>
        )}
        <div className="border-b-2 border-blue-700 pb-3">
          <h1 className="text-xl font-bold text-blue-800">{inv.hospitalName || "Hospital"}</h1>
          <p className="text-sm text-slate-600">{[inv.branchName, inv.branchCity].filter(Boolean).join(", ")}</p>
        </div>
        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Invoice / চালান</h2>
            <p className="text-sm">No / নং: <b>{inv.invoiceNo}</b></p>
            <p className="text-sm">Date / তারিখ: {dt(inv.createdAt)}</p>
          </div>
          <div className="text-right text-sm">
            <p>Patient / রোগী: <b>{inv.patientName}</b></p>
            {inv.patientPhone && <p>Phone / ফোন: {inv.patientPhone}</p>}
            <p>Status / অবস্থা: <b>{inv.status}</b></p>
          </div>
        </div>
        <table className="mt-4 w-full border-collapse">
          <thead>
            <tr>
              <th className={th}>Description / বিবরণ</th>
              <th className={`${th} text-right`}>Qty / পরিমাণ</th>
              <th className={`${th} text-right`}>Rate / দর</th>
              <th className={`${th} text-right`}>Amount / টাকা</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => {
              const q = Number(it.quantity ?? it.qty ?? 1);
              const rate = Number(it.unitPrice ?? it.price ?? 0);
              const amt = it.amount ?? it.total ?? q * rate;
              return (
                <tr key={it.id || i}>
                  <td className={td}>{it.description ?? it.name ?? it.title}</td>
                  <td className={`${td} text-right`}>{q}</td>
                  <td className={`${td} text-right`}>{m(rate)}</td>
                  <td className={`${td} text-right`}>{m(amt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-3 ml-auto w-64 space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal / উপমোট</span><span>{m(inv.subtotal)}</span></div>
          {Number(inv.discount) > 0 && <div className="flex justify-between"><span>Discount / ছাড়</span><span>-{m(inv.discount)}</span></div>}
          <div className="flex justify-between border-t border-slate-300 pt-1 font-bold"><span>Total / সর্বমোট</span><span>৳{m(total)}</span></div>
          <div className="flex justify-between"><span>Paid / পরিশোধিত</span><span>৳{m(paid)}</span></div>
          <div className="flex justify-between font-bold text-red-700"><span>Due / বাকি</span><span>৳{m(due)}</span></div>
        </div>
        {pays.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-bold text-slate-700">Payments / পেমেন্ট</p>
            {pays.map((p, i) => (
              <p key={p.id || i} className="text-xs text-slate-700">
                {dt(p.createdAt)} · {p.method} · ৳{m(p.amount)}{p.reference ? ` · ${p.reference}` : ""}
              </p>
            ))}
          </div>
        )}
        <p className="mt-6 border-t border-slate-200 pt-2 text-center text-xs text-slate-500">
          Thank you / ধন্যবাদ · Computer generated document / কম্পিউটারে তৈরি
        </p>
      </div>
    </main>
  );
}
