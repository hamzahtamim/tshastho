"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Branch = { id: string; name: string; city: string | null };

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const money = (n: number) => "৳" + (n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
const fmt = (d: Date) => new Date(d.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);

export default function AnalyticsPage() {
  const id = useParams().id as string;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      if (branch) p.set("branchId", branch);
      if (from) p.set("from", from);
      if (to) p.set("to", to);
      const res = await fetch(`/api/hospitals/${id}/analytics?${p.toString()}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message || d.error || "Could not load analytics");
        return;
      }
      setError("");
      setData(d);
      setBranches(d.branches || []);
      if (!from) setFrom(d.range.from);
      if (!to) setTo(d.range.to);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [id, branch, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  function lastDays(n: number) {
    const t = new Date();
    setTo(fmt(t));
    setFrom(fmt(new Date(t.getTime() - (n - 1) * 86400000)));
  }

  const daily: { date: string; amount: number }[] = data?.revenue?.daily || [];
  const max = Math.max(1, ...daily.map((x) => x.amount));
  const occ = data && data.beds.total > 0 ? Math.round((data.beds.occupied / data.beds.total) * 100) : 0;

  const kpi = (label: string, value: string, sub?: string) => (
    <div key={label} className={`${card} p-4`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <div className="mt-2 flex items-center justify-between gap-2"><h1 className="text-2xl font-bold text-slate-900">Analytics</h1><div className="flex gap-2 print:hidden"><button onClick={()=>{if(!data)return;const rows=[["Metric","Value"],["Collected",data.revenue.collected],["Invoiced",data.revenue.invoiced],["Due",data.revenue.due],["Visits",data.visits.total],...data.revenue.daily.map((x:any)=>[x.date,x.amount])];const s=rows.map(r=>r.join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/csv"}));a.download="hospital-analytics.csv";a.click()}} className="rounded-2xl bg-blue-600 px-3 py-2 text-sm font-bold text-white">Export CSV</button><button onClick={()=>window.print()} className="rounded-2xl border border-blue-200 px-3 py-2 text-sm font-bold text-blue-700">Print</button></div></div>

      <div className={`${card} mt-4 space-y-2 p-4`}>
        <div className="flex flex-wrap gap-2">
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className={`${input} flex-1`}>
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {b.city ? `, ${b.city}` : ""}
              </option>
            ))}
          </select>
          {[7, 30, 90].map((n) => (
            <button key={n} onClick={() => lastDays(n)} className="rounded-2xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
              {n}d
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <label className="flex-1 text-xs font-bold text-slate-600">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${input} w-full`} /></label>
          <label className="flex-1 text-xs font-bold text-slate-600">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${input} w-full`} /></label>
        </div>
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && !data && <p className="mt-6 text-sm text-slate-600">Loading…</p>}

      {data && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {kpi("Collected", money(data.revenue.collected), "payments received")}
            {kpi("Invoiced", money(data.revenue.invoiced), `${data.revenue.invoices} bills`)}
            {kpi("Due", money(data.revenue.due), "not yet paid")}
            {kpi("Visits", String(data.visits.total), `${data.visits.done} done, ${data.visits.skipped} skipped`)}
            {kpi("Walk-in", String(data.visits.walkIn), `${data.visits.online} online`)}
            {kpi("Admissions", String(data.admissions.admitted), `${data.admissions.discharged} discharged, ${data.admissions.current} now`)}
            {kpi("Bed occupancy", `${occ}%`, `${data.beds.occupied} of ${data.beds.total} beds`)}
          </div>

          <div className={`${card} mt-3 p-4`}>
            <p className="text-sm font-semibold text-slate-900">Daily collection</p>
            <div className="mt-3 flex h-32 items-end gap-0.5">
              {daily.map((x) => (
                <div
                  key={x.date}
                  title={`${x.date}: ${money(x.amount)}`}
                  className="min-w-[3px] flex-1 rounded-t bg-blue-500"
                  style={{ height: `${Math.max(2, (x.amount / max) * 100)}%` }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              <span>{daily[0]?.date}</span>
              <span>{daily[daily.length - 1]?.date}</span>
            </div>
          </div>

          {data.revenue.byMethod.length > 0 && (
            <div className={`${card} mt-3 p-4 text-sm`}>
              <p className="font-semibold text-slate-900">By payment method</p>
              {data.revenue.byMethod.map((m: any) => (
                <div key={m.method} className="mt-1 flex justify-between text-slate-700">
                  <span>{m.method}</span>
                  <span>{money(m.amount)}</span>
                </div>
              ))}
            </div>
          )}

          {data.doctors.length > 0 && (()=>{const by:Record<string,number>={};data.doctors.forEach((x:any)=>{by[x.specialty||"General"]=(by[x.specialty||"General"]||0)+x.total});return <div className={`${card} mt-3 p-4 text-sm`}><p className="font-semibold text-slate-900">Visits by department / specialty</p>{Object.entries(by).map(([k,v])=><div key={k} className="mt-1 flex justify-between text-slate-700"><span>{k}</span><span>{v}</span></div>)}</div>})()}
          {data.doctors.length > 0 && (
            <div className={`${card} mt-3 p-4 text-sm`}>
              <p className="font-semibold text-slate-900">Doctors (by visits)</p>
              {data.doctors.map((x: any) => (
                <div key={x.id} className="mt-1 flex items-center justify-between gap-2 text-slate-700">
                  <span className="min-w-0 truncate">
                    {x.name} <span className="text-xs text-slate-500">{x.specialty}</span>
                  </span>
                  <span className="shrink-0">
                    {x.total} <span className="text-xs text-slate-500">({x.done} done)</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
