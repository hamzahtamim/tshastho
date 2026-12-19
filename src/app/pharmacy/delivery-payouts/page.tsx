"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

const money = (v: any) => `৳${(Number(v) || 0).toFixed(2)}`;
const fmt = (d: any) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";

const STAGE: Record<string, { label: string; cls: string }> = {
  WITH_RIDER: { label: "With the rider", cls: "bg-amber-100 text-amber-900 border-amber-300" },
  READY: { label: "Ready to pay you", cls: "bg-emerald-100 text-emerald-900 border-emerald-300" },
  PAID: { label: "Paid", cls: "bg-slate-200 text-slate-800 border-slate-300" },
  NONE: { label: "Nothing to pay", cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

export default function DeliveryPayoutsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ownerOnly, setOwnerOnly] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/pharmacy/delivery-payouts", { credentials: "include" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (r.status === 403) { setOwnerOnly(true); return null; }
        if (!r.ok) throw new Error(d.message || "Could not load");
        return d;
      })
      .then((d) => { if (alive && d) setData(d); })
      .catch((e) => { if (alive) setError(e.message); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const t = data?.totals;
  const tiles = t
    ? [
        { label: "Ready to receive", value: money(t.ready), sub: `${t.readyJobs} delivery(s)`, cls: "bg-emerald-50 border-emerald-200 text-emerald-900" },
        { label: "With riders", value: money(t.withRiders), sub: `${t.withRiderJobs} delivery(s)`, cls: "bg-amber-50 border-amber-200 text-amber-900" },
        { label: "Paid this month", value: money(t.paidThisMonth), sub: "Sent to you", cls: "bg-white border-slate-200 text-slate-900" },
        { label: "Paid in total", value: money(t.paidTotal), sub: `${t.paidJobs} delivery(s)`, cls: "bg-white border-slate-200 text-slate-900" },
      ]
    : [];

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-900" style={{ colorScheme: "light" }}>
      <div className="mx-auto max-w-3xl space-y-4 px-4">
        <div className="mt-4 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-5 text-white shadow-xl">
          <Link href="/pharmacy" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-300 hover:text-white">
            <ChevronLeft size={16} /> Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-black tracking-tight">Delivery payouts</h1>
          <p className="mt-1 text-sm text-slate-300">Money Tshastho owes you for orders its riders delivered</p>
        </div>

        {ownerOnly && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <p className="text-base font-black text-slate-900">দুঃখিত, এই পেজটি শুধু ফার্মেসির মালিকের জন্য</p>
            <p className="mt-1 text-sm text-slate-600">এখানে Tshastho ফার্মেসিকে যে টাকা দেবে, তা দেখানো হয়। এই তথ্য দরকার হলে মালিকের সঙ্গে কথা বলুন।</p>
          </div>
        )}
        {error && <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
        {loading && (
          <div className="grid animate-pulse grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl bg-slate-200" />)}
          </div>
        )}

        {t && (
          <>
            <div className="grid grid-cols-2 gap-3">
              {tiles.map((x) => (
                <div key={x.label} className={`rounded-2xl border p-4 ${x.cls}`}>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-600">{x.label}</p>
                  <p className="mt-1 text-2xl font-black">{x.value}</p>
                  <p className="text-sm text-slate-600">{x.sub}</p>
                </div>
              ))}
            </div>

            {t.inProgress > 0 && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
                <b>{t.inProgress}</b> Tshastho delivery(s) still on the way. They will appear here after they are delivered.
              </div>
            )}

            <p className="rounded-2xl bg-white p-4 text-sm text-slate-600 shadow-sm">
              How it works: the Tshastho rider collects the cash from the customer. When the rider hands it to Tshastho, the amount
              becomes <b>ready</b>. Tshastho sends it to you (bKash or bank) and marks it <b>paid</b>.
              You receive the cash collected minus the delivery fee and the platform fee.
            </p>

            <section className="space-y-3">
              <h2 className="text-base font-black text-slate-900">Deliveries</h2>
              {data.jobs.length === 0 && (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <p className="text-base font-black text-slate-800">No Tshastho deliveries yet</p>
                  <p className="mt-1 text-sm text-slate-600">When you send an order with Tshastho delivery and it is delivered, it shows up here.</p>
                </div>
              )}
              {data.jobs.map((j: any) => {
                const st = STAGE[j.stage] || STAGE.NONE;
                return (
                  <div key={j.id} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-base font-black text-slate-900">Order {j.orderNumber || "—"}</p>
                        <p className="text-sm text-slate-600">Delivered {fmt(j.deliveredAt)}</p>
                      </div>
                      <span className={`shrink-0 rounded-lg border px-2.5 py-1 text-xs font-bold ${st.cls}`}>{st.label}</span>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-3 text-sm">
                      <div className="flex justify-between py-0.5"><span className="text-slate-700">Cash collected from customer</span><b>{money(j.cash)}</b></div>
                      <div className="flex justify-between py-0.5"><span className="text-slate-700">Delivery fee (Tshastho)</span><b>− {money(j.deliveryFee)}</b></div>
                      <div className="flex justify-between py-0.5"><span className="text-slate-700">Platform fee</span><b>− {money(j.platformFee)}</b></div>
                      <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-emerald-800">
                        <span className="font-bold">You receive</span><b>{money(j.payable)}</b>
                      </div>
                    </div>
                    {j.stage === "PAID" && (
                      <p className="text-sm text-slate-600">Paid on {fmt(j.paidAt)}{j.reference ? ` · Ref: ${j.reference}` : ""}</p>
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
