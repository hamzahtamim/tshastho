"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ChevronLeft, ChevronRight, Trophy, Gift, TrendingUp } from "lucide-react";

const money = (v: any) => "৳" + Number(v || 0).toLocaleString("en-BD");
const shift = (m: string, d: number) => { const [y, mo] = m.split("-").map(Number); return new Date(Date.UTC(y, mo - 1 + d, 1)).toISOString().slice(0, 7); };
const pctOf = (v: any) => { const n = typeof v === "number" ? v : Number(v?.score ?? v?.pct ?? v?.value ?? NaN); return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null; };

export default function MyPerformance() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF"]);
  const [month, setMonth] = useState(() => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 7));
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!user) return;
    setD(null); setErr("");
    fetch(`/api/diagnostic/hr/my-performance?month=${month}`, { credentials: "include" })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message || "Hoyni"); setD(j); })
      .catch((e) => setErr(e.message));
  }, [user, month]);
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  const me = d?.me;
  const t = d?.targets || {};
  const counts: [string, number, any][] = me ? [
    ["Order", me.orders, t.targetOrders ?? t.orders], ["Sample", me.samples, t.targetSamples ?? t.samples],
    ["Result entry", me.results, t.targetResults ?? t.results], ["Verify", me.verified, t.targetVerified ?? t.verified],
  ] : [];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title="Amar Performance" sub={month} icon={TrendingUp}>
        <button onClick={() => setMonth(shift(month, -1))} className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"><ChevronLeft size={16} /></button>
        <span className="font-black">{month}</span>
        <button onClick={() => setMonth(shift(month, 1))} className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"><ChevronRight size={16} /></button>
      </PageHead>
      {err && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{err}</div>}
      {!d && !err && <div className="p-8 text-center text-slate-500">Loading...</div>}
      {d?.hidden && <div className={CARD + " text-center text-slate-500"}>Performance ekhon dekhano hocche na</div>}
      {d && !d.hidden && !me && <div className={CARD + " text-center text-slate-500"}>You have no data this month</div>}
      {me && (
        <>
          <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-teal-500 p-6 text-center text-white shadow-lg">
            <div className="text-sm font-semibold opacity-90">{me.name}</div>
            <div className="mt-1 text-6xl font-black">{me.score ?? "—"}</div>
            <div className="text-xs opacity-80">Performance score</div>
            {d.rank ? <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-sm font-bold"><Trophy size={14} /> Rank {d.rank} / {d.total}</div> : null}
          </div>
          <div className={CARD + " space-y-3"}>
            <div className="font-bold">Score kibhabe holo</div>
            {Object.entries(me.components || {}).map(([k, v]) => {
              const p = pctOf(v); if (p === null) return null;
              return (
                <div key={k}>
                  <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600"><span className="capitalize">{k}</span><span>{p}%</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-gradient-to-r from-blue-500 to-teal-400" style={{ width: `${p}%` }} /></div>
                </div>
              );
            })}
          </div>
          <div className={CARD + " grid grid-cols-2 gap-2"}>
            {counts.map(([l, v, tg]) => (
              <div key={l} className="rounded-2xl bg-slate-50 p-3 text-center">
                <div className="text-2xl font-black">{v ?? 0}</div>
                <div className="text-[11px] font-semibold text-slate-500">{l}{tg ? ` (target ${tg})` : ""}</div>
              </div>
            ))}
          </div>
          <div className={CARD + " space-y-2"}>
            <div className="flex items-center gap-2 font-bold"><Gift size={16} /> Incentive (estimate)</div>
            {d.incentive.items.map((i: any, k: number) => (
              <div key={k} className="flex justify-between text-sm"><span>{i.ruleName}</span><b>{money(i.amount)}</b></div>
            ))}
            {d.incentive.items.length === 0 && <div className="text-sm text-slate-400">No incentives this month</div>}
            {d.incentive.items.length > 0 && <div className="flex justify-between border-t pt-2 font-black"><span>Total</span><span>{money(d.incentive.total)}</span></div>}
            <div className="text-[11px] text-slate-400">Final amount payroll-e confirm hoy.</div>
          </div>
        </>
      )}
    </div>
  );
}
