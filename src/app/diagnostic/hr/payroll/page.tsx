"use client";
import StatutoryPanel from "@/components/diagnostic/StatutoryPanel";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD, Sheet } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, RefreshCw, CheckCircle2, Lock, Unlock, Wallet, Trash2, ChevronDown, ChevronUp, AlertTriangle } from "lucide-react";

async function api(url: string, method = "GET", body?: any) {
  const r = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || "Hoyni");
  return d;
}
const thisMonth = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const N = (v: any) => Number(v || 0);
const money = (v: any) => "৳" + N(v).toLocaleString("en-BD", { maximumFractionDigits: 2 });
const SC: Record<string, string> = { DRAFT: "bg-amber-100 text-amber-700", APPROVED: "bg-sky-100 text-sky-700", LOCKED: "bg-emerald-100 text-emerald-700" };

export default function PayrollPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [tab, setTab] = useState<"run" | "adj" | "adv">("run");
  const [month, setMonth] = useState(thisMonth());
  const [staff, setStaff] = useState<any[]>([]);
  useEffect(() => { if (user) api("/api/diagnostic/staff").then((d) => d.success && setStaff(d.staff.filter((s: any) => s.isActive))).catch(() => {}); }, [user]);
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Payroll" sub="Generate → Review → Approve → Lock → Payment" icon={Wallet}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>
      <div className="flex gap-2 overflow-x-auto">
        {([["run", "Payroll run"], ["adj", "Bonus / Deduction"], ["adv", "Advance / Loan"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={"whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold " + (tab === k ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white shadow" : "border border-slate-200 bg-white text-slate-600")}>{l}</button>
        ))}
      </div>
      {tab !== "adv" && <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={ui.field} />}
      {tab === "run" && <Run month={month} />}
      {tab === "adj" && <Adj month={month} staff={staff} />}
      {tab === "adv" && <Adv staff={staff} />}
    </div>
  );
}

function Run({ month }: { month: string }) {
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState("");
  const [pay, setPay] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api(`/api/diagnostic/hr/payroll?month=${month}`).then(setD).catch((e) => setMsg(e.message)), [month]);
  useEffect(() => { setD(null); load(); }, [load]);

  async function act(fn: () => Promise<any>) { setBusy(true); setMsg(""); try { await fn(); await load(); } catch (e: any) { setMsg(e.message); } setBusy(false); }
  const run = d?.run;
  const lines: any[] = d?.lines || [];
  const paid = lines.reduce((a, l) => a + N(l.paidAmount), 0);
  const net = lines.reduce((a, l) => a + N(l.netPay), 0);

  async function reopen() { const reason = prompt("Reason for reopening"); if (reason) act(() => api(`/api/diagnostic/hr/payroll/${run.id}`, "PATCH", { action: "REOPEN", reason })); }
  async function voidPay(id: string) { const reason = prompt("Reason for voiding the payment"); if (reason) act(() => api(`/api/diagnostic/hr/payroll/payments/${id}`, "PATCH", { reason })); }
  async function doPay() {
    setBusy(true); setMsg("");
    try { await api(`/api/diagnostic/hr/payroll/lines/${pay.line.id}/pay`, "POST", { amount: pay.amount, method: pay.method, ref: pay.ref || undefined }); setPay(null); await load(); } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }

  if (!d) return <div className="p-6 text-center text-slate-500">{msg || "Loading..."}</div>;
  return (
    <div className="space-y-3">
      {msg && <div className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{msg}</div>}
      <div className={CARD + " space-y-3"}>
        <div className="flex items-center justify-between">
          <div className="font-black">{month}</div>
          {run ? <span className={ui.pill + " " + SC[run.status]}>{run.status}</span> : <span className="text-sm text-slate-500">Ekhono generate hoyni</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {(!run || run.status === "DRAFT") && (
            <button disabled={busy} onClick={() => act(() => api("/api/diagnostic/hr/payroll", "POST", { month }))} className={ui.btn + " flex items-center gap-1"}>
              {busy ? <Loader2 className="animate-spin" size={14} /> : <RefreshCw size={14} />} {run ? "Abar generate" : "Generate"}
            </button>
          )}
          {run?.status === "DRAFT" && lines.length > 0 && <button disabled={busy} onClick={() => act(() => api(`/api/diagnostic/hr/payroll/${run.id}`, "PATCH", { action: "APPROVE" }))} className={ui.btn + " flex items-center gap-1"}><CheckCircle2 size={14} /> Approve</button>}
          {run?.status === "APPROVED" && <button disabled={busy} onClick={() => confirm("Locking will deduct advances and finalize the accounts. Lock now?") && act(() => api(`/api/diagnostic/hr/payroll/${run.id}`, "PATCH", { action: "LOCK" }))} className={ui.btn + " flex items-center gap-1"}><Lock size={14} /> Lock</button>}
          {run && lines.length > 0 && <a href={`/api/diagnostic/hr/payroll/${run.id}/export`} className={ui.btnGhost}>Payment sheet (Excel)</a>}
          {run && run.status !== "DRAFT" && <button disabled={busy} onClick={reopen} className={ui.btnGhost + " flex items-center gap-1"}><Unlock size={14} /> Reopen</button>}
        </div>
        {run && (
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            {[["Gross", money(run.totalGross)], ["Deduction", money(run.totalDeduct)], ["Net", money(run.totalNet)], ["Baki", money(net - paid)]].map(([l, v]) => (
              <div key={l} className="rounded-2xl bg-slate-50 p-2"><div className="text-[11px] text-slate-500">{l}</div><div className="font-black">{v}</div></div>
            ))}
          </div>
        )}
      </div>

      <StatutoryPanel runId={run?.id} locked={run?.status === "LOCKED"} />

      {lines.map((l) => {
        const due = N(l.netPay) - N(l.paidAmount);
        const flags: string[] = l.snapshot?.flags || [];
        const st = due <= 0.001 && N(l.netPay) > 0 ? "PAID" : N(l.paidAmount) > 0 ? "PARTIAL" : "DUE";
        return (
          <div key={l.id} className={CARD + " !p-4"}>
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{l.name}</div>
                <div className="text-xs text-slate-500">{l.salaryType} · present {N(l.presentDays)} · absent {N(l.absentDays)} · late {l.lateCount}</div>
              </div>
              <div className="text-right">
                <div className="font-black">{money(l.netPay)}</div>
                {run?.status === "LOCKED" && <span className={ui.pill + " " + (st === "PAID" ? "bg-emerald-100 text-emerald-700" : st === "PARTIAL" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700")}>{st}</span>}
              </div>
              <button onClick={() => setOpen(open === l.id ? "" : l.id)} className="text-slate-400">{open === l.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</button>
            </div>
            {flags.includes("NO_SALARY_STRUCTURE") && <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-amber-600"><AlertTriangle size={12} /> Salary structure not set</div>}
            {open === l.id && (
              <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-sm">
                <Link href={`/diagnostic/hr/payslip/${l.id}`} className="text-xs font-bold text-blue-600">View / print payslip →</Link>
                {[["Gross (earned)", l.grossEarned, 1], ["Overtime", l.overtimePay, 1], ["Bonus", l.bonus, 1], ["Incentive", l.incentive, 1],
                  ["Absent/unpaid leave kata", l.absentDeduct, -1], ["Late kata", l.lateDeduct, -1], ["Advance/loan kata", l.advanceDeduct, -1], ["Onnanno kata", l.otherDeduct, -1],
                  ["PF kata", l.snapshot?.statutory?.pf, -1], ["Income tax kata", l.snapshot?.statutory?.tax, -1]]
                  .filter(([, v]) => N(v) > 0).map(([k, v, s]: any) => (
                    <div key={k} className="flex justify-between"><span className="text-slate-600">{k}</span><span className={s < 0 ? "text-red-600" : ""}>{s < 0 ? "-" : ""}{money(v)}</span></div>
                  ))}
                <div className="flex justify-between border-t border-slate-100 pt-2 font-black"><span>Net</span><span>{money(l.netPay)}</span></div>
                <div className="text-xs text-slate-500">Scheduled {l.workingDays} days · leave {N(l.paidLeaveDays) + N(l.unpaidLeaveDays)} · OT {(l.overtimeMin / 60).toFixed(1)}h</div>
                {(l.payments || []).map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between rounded-lg bg-emerald-50 px-2 py-1 text-xs">
                    <span>{new Date(p.paidAt).toLocaleDateString("en-GB")} · {p.method}{p.ref ? ` · ${p.ref}` : ""} · {money(p.amount)}</span>
                    <button onClick={() => voidPay(p.id)} className="text-red-500"><Trash2 size={13} /></button>
                  </div>
                ))}
                {run?.status === "LOCKED" && due > 0.001 && (
                  <button onClick={() => setPay({ line: l, amount: due, method: "CASH", ref: "" })} className={ui.btn + " mt-3 flex w-full items-center justify-center gap-2"}><Wallet size={14} /> Payment din ({money(due)} baki)</button>
                )}
              </div>
            )}
          </div>
        );
      })}
      {run && lines.length === 0 && <div className={CARD + " text-center text-slate-500"}>No staff lines</div>}

      {pay && (
        <Sheet title={`${pay.line.name} · baki ${money(N(pay.line.netPay) - N(pay.line.paidAmount))}`} onClose={() => setPay(null)}>
          <div><label className={ui.label}>Amount</label><input type="number" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} className={ui.field} /></div>
          <div className="flex gap-2">{["CASH", "BKASH", "BANK"].map((m) => <button key={m} onClick={() => setPay({ ...pay, method: m })} className={"flex-1 rounded-xl py-2 text-sm font-bold " + (pay.method === m ? "bg-blue-600 text-white" : "bg-slate-100")}>{m}</button>)}</div>
          {pay.method !== "CASH" && <div><label className={ui.label}>Reference / TrxID</label><input value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} className={ui.field} /></div>}
          {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
          <button onClick={doPay} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Payment confirm</button>
          <p className="text-xs text-slate-500">An automatic "Salary" expense is recorded in Accounts.</p>
        </Sheet>
      )}
    </div>
  );
}

function Adj({ month, staff }: { month: string; staff: any[] }) {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState<any>({ staffId: "", type: "BONUS", amount: "", note: "" });
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api(`/api/diagnostic/hr/adjustments?month=${month}`).then(setRows).catch((e) => setMsg(e.message)), [month]);
  useEffect(() => { load(); }, [load]);
  async function add() { setMsg(""); try { await api("/api/diagnostic/hr/adjustments", "POST", { ...f, month, amount: Number(f.amount) }); setF({ ...f, amount: "", note: "" }); load(); } catch (e: any) { setMsg(e.message); } }
  async function del(id: string) { const reason = prompt("Muchhar karon"); if (!reason) return; try { await api("/api/diagnostic/hr/adjustments", "PATCH", { id, reason }); load(); } catch (e: any) { setMsg(e.message); } }
  return (
    <div className="space-y-3">
      <div className={CARD + " space-y-3"}>
        <div className="font-bold">Notun ({month})</div>
        <select value={f.staffId} onChange={(e) => setF({ ...f, staffId: e.target.value })} className={ui.field}><option value="">Staff select</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.email}</option>)}</select>
        <div className="grid grid-cols-2 gap-2">
          <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={ui.field}>{["BONUS", "FESTIVAL", "INCENTIVE", "DEDUCTION"].map((t) => <option key={t}>{t}</option>)}</select>
          <input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Amount" className={ui.field} />
        </div>
        <input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Note (Eid bonus, fine...)" className={ui.field} />
        {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
        <button onClick={add} className={ui.btn}>Add</button>
        <p className="text-xs text-slate-500">Payroll Draft-e thakle add/muchhte parben. Add korar por Payroll run-e "Abar generate" chapun.</p>
      </div>
      {rows.map((r) => (
        <div key={r.id} className={CARD + " !p-3 flex items-center justify-between"}>
          <div><div className="font-bold">{r.staffName}</div><div className="text-xs text-slate-500">{r.type}{r.note ? ` · ${r.note}` : ""}</div></div>
          <div className="flex items-center gap-3"><span className={"font-black " + (r.type === "DEDUCTION" ? "text-red-600" : "text-emerald-600")}>{r.type === "DEDUCTION" ? "-" : "+"}{money(r.amount)}</span><button onClick={() => del(r.id)} className="text-red-500"><Trash2 size={15} /></button></div>
        </div>
      ))}
      {rows.length === 0 && <div className={CARD + " text-center text-slate-500"}>No bonus/deduction this month</div>}
    </div>
  );
}

function Adv({ staff }: { staff: any[] }) {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState<any>({ staffId: "", kind: "ADVANCE", amount: "", installment: "", date: today(), method: "CASH", reason: "" });
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/api/diagnostic/hr/advances").then(setRows).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function add() { setMsg(""); try { await api("/api/diagnostic/hr/advances", "POST", { ...f, amount: Number(f.amount), installment: Number(f.installment) }); setF({ ...f, amount: "", installment: "", reason: "" }); load(); } catch (e: any) { setMsg(e.message); } }
  async function cancel(id: string) { const reason = prompt("Reason for cancelling"); if (!reason) return; try { await api(`/api/diagnostic/hr/advances/${id}`, "PATCH", { reason }); load(); } catch (e: any) { setMsg(e.message); } }
  const SCOL: Record<string, string> = { ACTIVE: "bg-amber-100 text-amber-700", CLEARED: "bg-emerald-100 text-emerald-700", CANCELLED: "bg-slate-100 text-slate-500" };
  return (
    <div className="space-y-3">
      <div className={CARD + " space-y-3"}>
        <div className="font-bold">Notun advance / loan</div>
        <select value={f.staffId} onChange={(e) => setF({ ...f, staffId: e.target.value })} className={ui.field}><option value="">Staff select</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.email}</option>)}</select>
        <div className="grid grid-cols-2 gap-2">
          <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className={ui.field}><option>ADVANCE</option><option>LOAN</option></select>
          <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={ui.field} />
          <input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Total amount" className={ui.field} />
          <input type="number" value={f.installment} onChange={(e) => setF({ ...f, installment: e.target.value })} placeholder="Mashik installment" className={ui.field} />
        </div>
        <div className="flex gap-2">{["CASH", "BKASH", "BANK"].map((m) => <button key={m} onClick={() => setF({ ...f, method: m })} className={"flex-1 rounded-xl py-2 text-sm font-bold " + (f.method === m ? "bg-blue-600 text-white" : "bg-slate-100")}>{m}</button>)}</div>
        <input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Karon" className={ui.field} />
        {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
        <button onClick={add} className={ui.btn}>Given (recorded as an expense in Accounts)</button>
      </div>
      {rows.map((a) => (
        <div key={a.id} className={CARD + " !p-4"}>
          <div className="flex items-center justify-between"><div className="font-bold">{a.staffName} · {a.kind}</div><span className={ui.pill + " " + SCOL[a.status]}>{a.status}</span></div>
          <div className="mt-1 text-sm text-slate-600">{a.date} · total {money(a.amount)} · installment {money(a.installment)}</div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-gradient-to-r from-blue-600 to-teal-500" style={{ width: `${Math.min(100, (N(a.recovered) / N(a.amount)) * 100)}%` }} /></div>
          <div className="mt-1 flex justify-between text-xs text-slate-500"><span>Recovered {money(a.recovered)}</span><span>Remaining {money(a.remaining)}</span></div>
          {a.status === "ACTIVE" && N(a.recovered) === 0 && <button onClick={() => cancel(a.id)} className="mt-2 text-xs font-semibold text-red-600">Cancel</button>}
        </div>
      ))}
      {rows.length === 0 && <div className={CARD + " text-center text-slate-500"}>No advances/loans</div>}
    </div>
  );
}
