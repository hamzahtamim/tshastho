"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, TrendingUp, TrendingDown, Download, Printer, Wallet } from "lucide-react";

const todayD = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const add = (s: string, k: number) => {
  const d = new Date(s + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + k);
  return d.toISOString().slice(0, 10);
};
const money = (v: number) => (v < 0 ? "-" : "") + "৳" + Math.round(Math.abs(v)).toLocaleString("en-US");
const methodLabel = (m: string) => ({ BKASH: "bKash", CASH: "Cash", NAGAD: "Nagad", ROCKET: "Rocket", CARD: "Card", BANK: "Bank", CHEQUE: "Cheque", OTHER: "Other" } as Record<string, string>)[String(m).toUpperCase()] ?? m;
const PRESETS: [string, string][] = [
  ["today", "Today"], ["yesterday", "Yesterday"], ["7d", "7 days"], ["15d", "15 days"], ["month", "This month"],
  ["lastmonth", "Gato mash"], ["3m", "3 mash"], ["6m", "6 mash"], ["year", "Ei bochhor"], ["custom", "Custom"],
];
function rangeFor(k: string, t: string): [string, string] {
  switch (k) {
    case "today": return [t, t];
    case "yesterday": return [add(t, -1), add(t, -1)];
    case "7d": return [add(t, -6), t];
    case "15d": return [add(t, -14), t];
    case "lastmonth": { const e = add(t.slice(0, 8) + "01", -1); return [e.slice(0, 8) + "01", e]; }
    case "3m": return [add(t, -89), t];
    case "6m": return [add(t, -179), t];
    case "year": return [t.slice(0, 4) + "-01-01", t];
    default: return [t.slice(0, 8) + "01", t];
  }
}

function Delta({ cur, prev, bad, dark }: { cur: number; prev: number; bad?: boolean; dark?: boolean }) {
  if (!prev) return <span className={"text-[11px] " + (dark ? "opacity-70" : "text-slate-400")}>none in previous period</span>;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  const up = pct >= 0;
  const good = bad ? !up : up;
  const col = dark ? (good ? "text-emerald-200" : "text-rose-200") : good ? "text-emerald-600" : "text-rose-600";
  return (
    <span className={"inline-flex items-center gap-0.5 text-[11px] font-semibold " + col}>
      {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{Math.abs(pct).toFixed(1)}% ager period theke
    </span>
  );
}

function Kpi({ label, v, p, bad, hero, onClick }: { label: string; v: number; p?: number; bad?: boolean; hero?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} disabled={!onClick} className={(hero ? "col-span-2 bg-gradient-to-br from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.55)] " : "bg-white shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ") + "rounded-3xl border border-slate-100 p-4 text-left disabled:cursor-default min-[900px]:p-5 " + (hero ? "min-[900px]:col-span-2" : "")}>
      <div className={"text-xs font-bold " + (hero ? "opacity-90" : "text-slate-500")}>{label}</div>
      <div className={"mt-1 font-black " + (hero ? "text-3xl" : "text-xl")}>{money(v)}</div>
      {p !== undefined && <div className="mt-1"><Delta cur={v} prev={p} bad={bad} dark={hero} /></div>}
    </button>
  );
}

export default function FinancePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const init = rangeFor("month", todayD());
  const [preset, setPreset] = useState("month");
  const [from, setFrom] = useState(init[0]);
  const [to, setTo] = useState(init[1]);
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [drill, setDrill] = useState<any>(null);
  const [rows, setRows] = useState<any>(null);

  const load = useCallback(async () => {
    setBusy(true); setMsg("");
    const r = await fetch(`/api/diagnostic/finance?from=${from}&to=${to}`, { credentials: "include" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) setD(j); else setMsg(j.message || "Load hoyni");
  }, [from, to]);
  useEffect(() => { if (user) load(); }, [user, load]);

  function pick(k: string) {
    setPreset(k);
    if (k !== "custom") { const [a, b] = rangeFor(k, todayD()); setFrom(a); setTo(b); }
  }
  async function openDrill(kind: string, title: string, extra: Record<string, string> = {}) {
    setDrill({ kind, title }); setRows(null);
    const p = new URLSearchParams({ kind, from: d.range.from, to: d.range.to, ...extra });
    const r = await fetch("/api/diagnostic/finance/entries?" + p.toString(), { credentials: "include" });
    const j = await r.json().catch(() => ({}));
    setRows(r.ok ? j : { rows: [], total: 0, count: 0 });
  }
  function csv() {
    if (!d) return;
    const k = d.cur, p = d.prev;
    const L: any[][] = [["Finance report", d.range.from + " to " + d.range.to], [], ["Metric", "Amount", "Previous period"]];
    L.push(["Income", k.collection, p.collection], ["Refunds", k.refunds, p.refunds], ["Expense (entry)", k.expense, p.expense], ["Commission earned", k.commissionEarned || 0, p.commissionEarned || 0], ["Total khoroch", k.totalExpense ?? k.expense, p.totalExpense ?? p.expense], ["Commission paid", k.commission, p.commission], ["Doctor rent", (k as any).doctorRent || 0, (p as any).doctorRent || 0], ["Net profit", k.net, p.net], ["Billed", k.billed, p.billed], ["Due", k.due, p.due]);
    L.push([], ["Expense category", "Amount", "Previous period"]);
    for (const c of d.categories) L.push([c.category, c.amount, c.prev]);
    L.push([], ["Method", "In", "Refund"]);
    for (const m of d.methods) L.push([m.method, m.in, m.refund]);
    const body = L.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" }));
    a.download = `finance-${d.range.from}_${d.range.to}.csv`;
    a.click();
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const k = d?.cur, p = d?.prev;

  return (
    <div className="space-y-5">
      <Link href="/diagnostic" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500 print:hidden"><ArrowLeft size={14} /> Dashboard</Link>
      <PageHead title="Finance Center" sub={d ? d.range.from + " to " + d.range.to + " (" + d.range.days + " days)" : "Loading figures..."} icon={Wallet}>
        <div className="flex gap-2 print:hidden">
          <button className="rounded-full border border-white/40 bg-white/15 p-2.5 backdrop-blur" onClick={csv} title="CSV"><Download size={16} /></button>
          <button className="rounded-full border border-white/40 bg-white/15 p-2.5 backdrop-blur" onClick={() => window.print()} title="Print"><Printer size={16} /></button>
        </div>
      </PageHead>

      <div className="flex gap-2 overflow-x-auto pb-1 print:hidden">
        {PRESETS.map(([key, label]) => (
          <button key={key} onClick={() => pick(key)} className={(preset === key ? ui.btn : ui.btnGhost) + " !rounded-full whitespace-nowrap"}>{label}</button>
        ))}
      </div>
      {preset === "custom" && (
        <div className="flex items-center gap-2 print:hidden">
          <input type="date" className={ui.field} value={from} onChange={(e) => setFrom(e.target.value)} />
          <span className="text-slate-400">-</span>
          <input type="date" className={ui.field} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}
      {msg && <div className="rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{msg}</div>}
      {busy && !d && <div className="flex justify-center p-6"><Loader2 className="animate-spin" /></div>}

      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-3 min-[900px]:gap-4">
            <Kpi hero label="Net profit (income + rent - refund - expense - commission)" v={k.net} p={p.net} />
            <Kpi label="Income (collection)" v={k.collection} p={p.collection} onClick={() => openDrill("income", "Income")} />
            <Kpi label="Refunds" v={k.refunds} p={p.refunds} bad onClick={() => openDrill("refund", "Refunds")} />
            <Kpi label="Expense (entry)" v={k.expense} p={p.expense} bad onClick={() => openDrill("expense", "Shob expense")} />
            <Kpi label="Commission earned (doctor/agent)" v={k.commissionEarned || 0} p={p.commissionEarned || 0} bad />
            <Kpi label="Total khoroch (expense + commission)" v={k.totalExpense ?? (k.expense + (k.commissionEarned || 0))} p={p.totalExpense ?? (p.expense + (p.commissionEarned || 0))} bad />
            <Kpi label="Doctor rent income" v={(k as any).doctorRent || 0} p={(p as any).doctorRent || 0} />
            <Kpi label="Commission paid" v={k.commission} p={p.commission} bad onClick={() => openDrill("commission", "Commission payout")} />
            <Kpi label="Billed (orders)" v={k.billed} p={p.billed} />
            <Kpi label="Due baki" v={k.due} p={p.due} bad />
          </div>
          <div className="text-xs text-slate-500">
            {k.orders} ta order{k.cancelled > 0 ? " (" + k.cancelled + " cancelled)" : ""}
            {k.collection - k.refunds > 0 ? " · Profit margin " + ((k.net / (k.collection - k.refunds)) * 100).toFixed(1) + "%" : ""}
            {" · Tulona: " + d.prevRange.from + " – " + d.prevRange.to}
          </div>

          <div className={CARD + " space-y-3"}>
            <div className="flex items-center justify-between">
              <div className="text-sm font-black text-slate-800">Income vs Expense ({d.mode === "day" ? "day by day" : d.mode === "week" ? "week by week" : "month by month"})</div>
              <div className="flex gap-3 text-[11px] text-slate-500"><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-teal-500" />Income</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-rose-400" />Expense</span></div>
            </div>
            {(() => {
              const max = Math.max(1, ...d.trend.map((x: any) => Math.max(x.income, x.expense)));
              return (
                <div className="flex items-end gap-1 overflow-x-auto pb-1">
                  {d.trend.map((x: any, i: number) => (
                    <div key={i} className="flex min-w-[22px] flex-1 flex-col items-center gap-1" title={x.label + " · income " + money(x.income) + " · expense " + money(x.expense) + " · net " + money(x.net)}>
                      <div className="flex h-28 w-full items-end gap-[2px]">
                        <div className="w-1/2 rounded-t bg-teal-500" style={{ height: (Math.max(0, x.income) / max) * 100 + "%" }} />
                        <div className="w-1/2 rounded-t bg-rose-400" style={{ height: (x.expense / max) * 100 + "%" }} />
                      </div>
                      <div className="text-[9px] text-slate-400">{x.label}</div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          <div className="grid gap-4 min-[900px]:grid-cols-2">
            <div className={CARD + " space-y-3"}>
              <div className="text-sm font-black text-slate-800">Kon method-e taka ashlo</div>
              {d.methods.length === 0 && <div className="text-xs text-slate-400">No income</div>}
              {(() => {
                const tot = d.methods.reduce((s: number, m: any) => s + m.in, 0) || 1;
                return d.methods.map((m: any) => (
                  <button key={m.method} className="block w-full text-left" onClick={() => openDrill("income", methodLabel(m.method) + " income", { method: m.method })}>
                    <div className="flex justify-between text-sm"><span>{methodLabel(m.method)}</span><b>{money(m.in)}</b></div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gradient-to-r from-blue-600 to-teal-500" style={{ width: (m.in / tot) * 100 + "%" }} /></div>
                    {m.refund > 0 && <div className="text-[11px] text-rose-600">Refund {money(m.refund)}</div>}
                  </button>
                ));
              })()}
            </div>

            {d.branches.length > 1 && (
              <div className={CARD + " space-y-2"}>
                <div className="text-sm font-black text-slate-800">Branch onujayi income (refund bad)</div>
                {d.branches.map((b: any) => (
                  <div key={b.id} className="flex justify-between text-sm"><span>{b.name}</span><b>{money(b.amount)}</b></div>
                ))}
              </div>
            )}

            <div className={CARD + " space-y-3 "}>
              <div className="text-sm font-black text-slate-800">Khoroch kothay gelo</div>
              {d.categories.length === 0 && <div className="text-xs text-slate-400">No expenses</div>}
              {(() => {
                const tot = d.categories.reduce((s: number, c: any) => s + c.amount, 0) || 1;
                return d.categories.map((c: any) => (
                  <button key={c.category} className="block w-full text-left" onClick={() => c.category === "Commission payout" ? openDrill("commission", "Commission payout") : c.category.startsWith("Commission earned") ? undefined : openDrill("expense", c.category, { category: c.category })}>
                    <div className="flex items-center justify-between text-sm"><span>{c.category}</span><b>{money(c.amount)}</b></div>
                    <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-rose-400" style={{ width: (c.amount / tot) * 100 + "%" }} /></div>
                    <div className="flex justify-between text-[11px] text-slate-400"><span>{((c.amount / tot) * 100).toFixed(1)}% of total khoroch</span><Delta cur={c.amount} prev={c.prev} bad /></div>
                  </button>
                ));
              })()}
            </div>
          </div>

          {k.inventory > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Inventory stock-in value in this period: <b>{money(k.inventory)}</b>. This is not included in net profit (it would be double-counted if supplier payments are logged as expenses).
            </div>
          )}
        </>
      )}

      {drill && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm print:hidden md:items-center md:p-3" onClick={() => setDrill(null)}>
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-center justify-between">
              <div className="text-lg font-black">{drill.title}</div>
              <button className="rounded-full px-2 py-1 text-sm text-slate-500 hover:bg-slate-100" onClick={() => setDrill(null)}>Bondho</button>
            </div>
            {!rows && <div className="flex justify-center p-6"><Loader2 className="animate-spin" /></div>}
            {rows && <div className="mb-2 text-xs text-slate-500">{rows.count} ta entry · Total {money(rows.total)}{rows.count > rows.rows.length ? " (prothom " + rows.rows.length + " ta dekhano hocche)" : ""}</div>}
            {rows?.rows.map((x: any) => (
              <div key={x.id} className="flex items-start justify-between gap-3 border-b border-slate-100 py-2 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold">{x.title}</div>
                  {x.sub && <div className="text-xs text-slate-500">{x.sub}</div>}
                  <div className="text-[11px] text-slate-400">{new Date(x.date).toLocaleString("en-GB")}{x.by ? " · " + x.by : ""}</div>
                </div>
                <div className="shrink-0 text-right"><div className="font-black">{money(x.amount)}</div><div className="text-[11px] text-slate-400">{x.method}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
