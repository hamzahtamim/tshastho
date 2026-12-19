"use client";

import { useCallback, useEffect, useState } from "react";
import { FileBarChart, Receipt, FlaskConical, CircleDollarSign, Coins, Tag, Hourglass, Download, AlertCircle, UserPlus, Stethoscope, TestTube, CreditCard } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import RangeBar, { rangeFor } from "@/components/diagnostic/dashboard/RangeBar";
import { money, PALETTE } from "@/components/diagnostic/dashboard/Charts";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fd = (s: string) => `${Number(s.slice(8, 10))} ${MON[Number(s.slice(5, 7)) - 1]} ${s.slice(0, 4)}`;
const cap = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
// Share of a stated denominator. Small shares keep 2 decimals so 0.04% never
// displays as a misleading 0.0%; a zero denominator shows an em dash, not NaN%.
const pctOf = (v: number, total: number) => {
  if (!total || !Number.isFinite(v)) return "—";
  const x = (v / total) * 100;
  return `${x > 0 && x < 1 ? x.toFixed(2) : x.toFixed(1)}%`;
};
const pctVal = (v: number, total: number) => (total > 0 ? Math.min(100, Math.max(0, (v / total) * 100)) : 0);

function csv(name: string, head: string[], rows: (string | number)[][]) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const body = [head, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob(["﻿" + body], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
}

const Card = ({ title, sub, icon: Ic, right, children, className = "" }: any) => (
  <section className={`rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${className}`}>
    <div className="mb-4 flex items-start justify-between gap-3">
      <div><h3 className="flex items-center gap-2 text-[17px] font-black tracking-tight text-slate-900">{Ic && <Ic size={19} className="text-blue-600" />}{title}</h3>{sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}</div>{right}
    </div>
    {children}
  </section>
);
const Empty = ({ t }: { t: string }) => <div className="rounded-2xl bg-slate-50 py-10 text-center text-sm text-slate-400">{t}</div>;
const Dl = ({ onClick, off }: { onClick: () => void; off?: boolean }) => (
  <button onClick={onClick} disabled={off} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"><Download size={13} />CSV</button>
);

export default function ReportsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [[from, to], setRange] = useState<[string, string]>(() => rangeFor("month"));
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/diagnostic/reports?from=${from}&to=${to}`, { credentials: "include", cache: "no-store" });
      const j = await r.json();
      if (!r.ok || !j.success) throw new Error(j.message || "Failed to load");
      setD(j);
    } catch (e: any) { setErr(e.message || "Failed to load"); }
    setBusy(false);
  }, [from, to]);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  const T = d?.totals;
  const tiles = [
    { l: "Orders", v: T?.orders, sub: T ? `${T.tests} tests · avg ${money(T.avgOrder)}` : "", ic: Receipt, c: "from-violet-500 to-purple-600", bg: "from-violet-50 to-white" },
    { l: "Billed", v: T && money(T.billed), sub: T ? `after ${money(T.discount)} discount` : "", ic: CircleDollarSign, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Collected", v: T && money(T.collected), sub: T ? `refunds ${money(T.refunds)}` : "", ic: Coins, c: "from-teal-500 to-cyan-600", bg: "from-teal-50 to-white" },
    { l: "Outstanding Due", v: T && money(T.due), sub: "billed − paid (payment theke hisab)", ic: Hourglass, c: "from-orange-400 to-orange-500", bg: "from-orange-50 to-white" },
    { l: "New Patients", v: T?.newPatients, sub: "registered in this period", ic: UserPlus, c: "from-emerald-500 to-green-600", bg: "from-emerald-50 to-white" },
    // Expense label alada alada — commission-ke sudhu "Expense" bola hobe na
    { l: "Expense (entry)", v: T && money(T.expenseEntry ?? 0), sub: "logged expenses only", ic: Tag, c: "from-rose-400 to-rose-600", bg: "from-rose-50 to-white" },
    { l: "Commission earned", v: T && money(T.commissionEarned ?? 0), sub: "doctor/agent commission", ic: Stethoscope, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white" },
    { l: "Total khoroch", v: T && money(T.totalExpense ?? 0), sub: "expense + commission", ic: Coins, c: "from-red-500 to-rose-700", bg: "from-red-50 to-white" },
    { l: "Net", v: T && money(T.net ?? 0), sub: "collected − total khoroch", ic: CircleDollarSign, c: "from-emerald-500 to-teal-600", bg: "from-emerald-50 to-white" },
  ];
  const sum = (k: string) => (d?.daily ?? []).reduce((s: number, r: any) => s + r[k], 0);
  const mTotal = (d?.methods ?? []).reduce((s: number, x: any) => s + x.amount, 0);
  const allOrders = T?.allOrders ?? T?.orders ?? 0; // status % denominator (incl. cancelled)

  return (
    <div className="mx-auto max-w-[1230px] space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-8 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <FileBarChart size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative"><p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p><h1 className="mt-1 text-[30px] font-black tracking-tight">Reports</h1><p className="mt-1 text-sm text-blue-100">Sales, collections, top tests and referrers for any period — download as CSV.</p></div>
      </div>

      <RangeBar initial="month" from={from} to={to} busy={busy} onChange={(f, t) => setRange([f, t])} onRefresh={load} />
      {err && <div className="flex items-center gap-3 rounded-2xl border border-rose-100 bg-rose-50 px-5 py-4 text-sm font-semibold text-rose-700"><AlertCircle size={18} />{err}<button onClick={load} className="ml-auto rounded-full bg-rose-600 px-4 py-1.5 text-xs font-bold text-white">Retry</button></div>}

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.l} className={`rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
            <div className="flex items-center gap-3">
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${t.c}`}><t.ic size={22} /></span>
              <div className="min-w-0"><p className="truncate text-[13px] font-bold text-slate-700">{t.l}</p><p className="truncate text-[22px] font-black leading-tight text-slate-900">{t.v === undefined ? "–" : typeof t.v === "number" ? t.v.toLocaleString("en-IN") : t.v}</p></div>
            </div>
            <p className="mt-2 truncate text-[11px] text-slate-500">{t.sub || " "}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 min-[900px]:grid-cols-[1.7fr_1fr]">
        <Card title="Daily Sales" sub={d ? `${fd(d.range.from)}${d.range.from !== d.range.to ? ` – ${fd(d.range.to)}` : ""}` : ""} icon={FileBarChart}
          right={<Dl off={!d?.daily?.length} onClick={() => csv(`daily-sales-${from}_${to}.csv`, ["Date", "Orders", "Billed", "Discount", "Collected", "Due"], d.daily.map((r: any) => [r.date, r.orders, r.billed, r.discount, r.collected, r.due]))} />}>
          {d && d.daily.length === 0 ? <Empty t="No activity in this period" /> : (
            <div className="max-h-[430px] overflow-auto">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead className="sticky top-0 bg-white"><tr className="text-[11px] font-black uppercase tracking-wider text-slate-400"><th className="pb-3">Date</th><th className="pb-3 text-right">Orders</th><th className="pb-3 text-right">Billed</th><th className="pb-3 text-right">Discount</th><th className="pb-3 text-right">Collected</th><th className="pb-3 text-right">Due</th></tr></thead>
                <tbody>
                  {(d?.daily ?? []).map((r: any) => (
                    <tr key={r.date} className="border-t border-slate-50"><td className="py-2.5 font-semibold text-slate-700">{fd(r.date)}</td><td className="py-2.5 text-right text-slate-600">{r.orders}</td><td className="py-2.5 text-right font-bold text-slate-900">{money(r.billed)}</td><td className="py-2.5 text-right text-slate-500">{money(r.discount)}</td><td className="py-2.5 text-right font-bold text-emerald-600">{money(r.collected)}</td><td className={`py-2.5 text-right font-bold ${r.due > 0 ? "text-rose-600" : "text-slate-300"}`}>{r.due > 0 ? money(r.due) : "—"}</td></tr>
                  ))}
                  {!d && [0, 1, 2, 3].map((i) => <tr key={i}><td colSpan={6} className="py-1.5"><div className="h-9 animate-pulse rounded-xl bg-slate-50" /></td></tr>)}
                </tbody>
                {d?.daily?.length > 0 && <tfoot className="sticky bottom-0 bg-white"><tr className="border-t-2 border-slate-100 text-[13px] font-black text-slate-900"><td className="pt-3">Total</td><td className="pt-3 text-right">{sum("orders")}</td><td className="pt-3 text-right">{money(sum("billed"))}</td><td className="pt-3 text-right">{money(sum("discount"))}</td><td className="pt-3 text-right text-emerald-600">{money(sum("collected"))}</td><td className="pt-3 text-right text-rose-600">{money(sum("due"))}</td></tr></tfoot>}
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Payment Methods" sub="Net of refunds · % of net collected in this period" icon={CreditCard}>
            {d && d.methods.length === 0 ? <Empty t="No payments in this period" /> : (
              <ul className="space-y-3.5">
                {(d?.methods ?? []).map((m: any, i: number) => (
                  <li key={m.method}>
                    <div className="mb-1 flex justify-between text-[13px]"><span className="font-bold text-slate-700">{m.label ?? cap(m.method)}</span><span className="font-black text-slate-900">{money(m.amount)} <span className="text-[11px] font-bold text-slate-400">{pctOf(m.amount, mTotal)}</span></span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${pctVal(m.amount, mTotal)}%`, background: PALETTE[i % PALETTE.length] }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Order Status" sub={d ? `Derived from lab items · % of all ${allOrders} orders incl. cancelled; payment % of ${T?.orders ?? 0} live orders` : ""} icon={FlaskConical}>
            {!d ? <div className="h-24 animate-pulse rounded-2xl bg-slate-50" /> : Object.keys(d.status).length === 0 ? <Empty t="No orders" /> : (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">{Object.entries(d.status).map(([k, v]: any) => <span key={k} className="rounded-full bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">{cap(k)} <b className="ml-1 text-blue-700">{v}</b> <span className="text-slate-400">{pctOf(v, allOrders)}</span></span>)}</div>
                <div className="flex flex-wrap gap-2 border-t border-slate-50 pt-3">{Object.entries(d.payStatus).map(([k, v]: any) => <span key={k} className={`rounded-full px-3 py-1.5 text-xs font-bold ${k === "PAID" ? "bg-emerald-50 text-emerald-700" : k === "UNPAID" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{cap(k)} <b className="ml-1">{v}</b> <span className="opacity-60">{pctOf(v, T?.orders ?? 0)}</span></span>)}</div>
              </div>
            )}
          </Card>
        </div>
      </div>

      <div className="grid gap-5 min-[900px]:grid-cols-2">
        <Card title="Top Tests" sub={d ? `By times ordered · % of all ${T?.tests ?? 0} tests; revenue after order discount, % of ${money(T?.testRevenue ?? 0)}` : "By number of times ordered"} icon={TestTube}
          right={<Dl off={!d?.tests?.length} onClick={() => csv(`top-tests-${from}_${to}.csv`, ["Test", "Orders", "Orders % of all tests", "Revenue (after discount)", "Revenue %"], d.tests.map((x: any) => [x.name, x.count, x.countPct ?? pctOf(x.count, T?.tests ?? 0), x.revenue, x.revenuePct ?? pctOf(x.revenue, T?.testRevenue ?? 0)]))} />}>
          {d && d.tests.length === 0 ? <Empty t="No tests ordered in this period" /> : (
            <ul className="space-y-3.5">
              {(d?.tests ?? []).map((t: any, i: number) => (
                <li key={t.name} className="flex items-center gap-3 text-[13px]">
                  <b className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] text-slate-500">{i + 1}</b>
                  <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><span className="truncate font-bold text-slate-800">{t.name}</span><span className="shrink-0 font-black text-slate-900">{t.count} <span className="text-[11px] font-bold text-slate-400">{pctOf(t.count, T?.tests ?? 0)}</span></span></div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500" style={{ width: `${pctVal(t.count, T?.tests ?? 0)}%` }} /></div></div>
                  <span className="w-28 shrink-0 text-right text-xs font-semibold text-slate-500">{money(t.revenue)}<span className="block text-[11px] text-slate-400">{pctOf(t.revenue, T?.testRevenue ?? 0)} of revenue</span></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Top Referrers" sub={d ? `Referring doctors by orders · % of ${T?.referredOrders ?? 0} referred orders (${pctOf(T?.referredOrders ?? 0, T?.orders ?? 0)} of all live orders)` : "Referring doctors by orders"} icon={Stethoscope}
          right={<Dl off={!d?.referrers?.length} onClick={() => csv(`top-referrers-${from}_${to}.csv`, ["Name", "Type", "Orders", "Orders % of referred", "Orders % of all live", "Billed", "Billed % of referred"], d.referrers.map((x: any) => [x.name, x.type, x.orders, x.ordersPct ?? "", x.ordersPctOfAll ?? "", x.billed, x.billedPct ?? ""]))} />}>
          {d && d.referrers.length === 0 ? <Empty t="No referred orders in this period" /> : (
            <table className="w-full text-left text-[13px]">
              <thead><tr className="text-[11px] font-black uppercase tracking-wider text-slate-400"><th className="pb-3">Name</th><th className="pb-3 text-right">Orders</th><th className="pb-3 text-right">Share</th><th className="pb-3 text-right">Billed</th></tr></thead>
              <tbody>
                {(d?.referrers ?? []).map((r: any, i: number) => (
                  <tr key={i} className="border-t border-slate-50"><td className="py-2.5"><span className="font-bold text-slate-800">{r.name}</span><span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{cap(r.type)}</span></td><td className="py-2.5 text-right font-semibold text-slate-700">{r.orders}</td><td className="py-2.5 text-right font-bold text-blue-700">{pctOf(r.orders, T?.referredOrders ?? 0)}</td><td className="py-2.5 text-right font-black text-slate-900">{money(r.billed)}<span className="block text-[11px] font-semibold text-slate-400">{pctOf(r.billed, T?.referredBilled ?? 0)} of referred billed</span></td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
