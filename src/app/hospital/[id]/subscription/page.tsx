"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const dt = (v: string | null) => (v ? new Date(v).toLocaleDateString("en-GB") : "-");
const lim = (n: number) => (n < 0 ? "Unlimited" : String(n));
const money = (n: number) => "৳" + n.toLocaleString("en-US");

const STATUS: Record<string, string> = {
  TRIAL: "bg-blue-100 text-blue-700",
  ACTIVE: "bg-emerald-100 text-emerald-700",
  PAST_DUE: "bg-amber-100 text-amber-700",
  SUSPENDED: "bg-red-100 text-red-700",
  CANCELLED: "bg-slate-200 text-slate-600",
  OPEN: "bg-amber-100 text-amber-700",
  PAID: "bg-emerald-100 text-emerald-700",
  VOID: "bg-slate-200 text-slate-600",
};

function Usage({ label, u }: { label: string; u: { used: number; max: number } }) {
  const pct = u.max < 0 ? 0 : Math.min(100, Math.round((u.used / Math.max(1, u.max)) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm text-slate-700">
        <span>{label}</span>
        <span className="font-semibold">
          {u.used} / {lim(u.max)}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-blue-100">
        <div className={`h-2 rounded-full ${pct >= 100 ? "bg-red-500" : "bg-blue-600"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function HospitalSubscriptionPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/hospitals/${id}/subscription`, { credentials: "include" });
        const d = await res.json();
        if (!res.ok) setError(d.message || d.error || "Could not load");
        else setData(d);
      } catch {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const s = data?.subscription;
  const act = async (body:any,msg:string)=>{ if(!window.confirm(msg))return; const r=await fetch(`/api/hospitals/${id}/subscription`,{method:"PATCH",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); const d=await r.json().catch(()=>({})); if(!r.ok) setError(d.error||"Failed"); else window.location.reload(); };

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Subscription</h1>
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {error && <p className="mt-4 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {data && !s && (
        <div className={`${card} mt-4 p-6 text-sm text-slate-600`}>No plans are set up yet. Please contact Tshastho support.</div>
      )}

      {s && (
        <>
          <div className={`${card} mt-4 p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500">Current plan</p>
                <p className="text-xl font-bold text-slate-900">{s.planName}</p>
                <p className="text-sm text-slate-600">
                  {money(s.priceMonthly)}/month · {money(s.priceYearly)}/year
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[s.status] || ""}`}>{s.status.replace("_", " ")}</span>
            </div>
            <p className="mt-3 text-sm text-slate-700">
              {s.status === "TRIAL" ? `Free trial: ${s.daysLeft} day(s) left` : `Current period ends ${dt(s.currentPeriodEnd)}`}
              {s.status === "TRIAL" && <span className="text-slate-500"> (ends {dt(s.trialEndsAt)})</span>}
            </p>
            {(s.status === "SUSPENDED" || s.status === "PAST_DUE") && (
              <p className="mt-2 rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-800">Payment is due. Please pay your open invoice to keep all features.</p>
            )}
          </div>

          <div className={`${card} mt-4 space-y-3 p-5`}>
            <p className="font-semibold text-slate-900">Plan usage</p>
            <Usage label="Branches" u={data.usage.branches} />
            <Usage label="Doctors" u={data.usage.doctors} />
            <Usage label="Staff" u={data.usage.staff} />
            <div className="flex gap-2 pt-2">{s.status!=="CANCELLED" ? <button onClick={()=>act({action:"cancel"},"Cancel subscription? Features stop until reactivated.")} className="rounded-2xl border border-red-200 px-4 py-2 text-sm font-bold text-red-700">Cancel subscription</button> : <button onClick={()=>act({action:"reactivate"},"Reactivate with a 30-day trial period?")} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Reactivate</button>}</div>
          </div>
        </>
      )}

      {data && data.plans.length > 0 && (
        <div className={`${card} mt-4 p-5`}>
          <p className="font-semibold text-slate-900">Available plans</p>
          <div className="mt-2 space-y-2">
            {data.plans.map((p: any) => (
              <div key={p.id} className="rounded-2xl border border-blue-100 px-3 py-2 text-sm">
                <p className="font-semibold text-slate-900">
                  {p.name} <span className="font-normal text-slate-500">{money(p.priceMonthly)}/month</span>
                </p>
                <p className="text-xs text-slate-500">
                  Branches {lim(p.maxBranches)} · Doctors {lim(p.maxDoctors)} · Staff {lim(p.maxStaff)}
                </p><button onClick={()=>act({action:"changePlan",planId:p.id},`Switch to ${p.name} plan?`)} className="mt-2 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">Choose {p.name}</button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Choose a plan below. Paid invoices are handled by Tshastho support until online payment is configured.</p>
        </div>
      )}

      {data && (
        <div className={`${card} mt-4 p-5`}>
          <p className="font-semibold text-slate-900">Invoices</p>
          {data.invoices.length === 0 && <p className="mt-2 text-sm text-slate-500">No invoices yet.</p>}
          <div className="mt-2 space-y-2">
            {data.invoices.map((i: any) => (
              <div key={i.id} className="flex items-center justify-between gap-2 rounded-2xl border border-blue-100 px-3 py-2 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{i.number}</p>
                  <p className="text-xs text-slate-500">
                    {dt(i.periodStart)} – {dt(i.periodEnd)} · due {dt(i.dueDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-slate-900">{money(i.amount)}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS[i.status] || ""}`}>{i.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
