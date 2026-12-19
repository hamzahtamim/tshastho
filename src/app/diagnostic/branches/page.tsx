"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Building2, Plus, Loader2 } from "lucide-react";

const todayD = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const money = (v: number) => "৳" + Math.round(v).toLocaleString("en-US");
const empty = { id: "", name: "", code: "", address: "", city: "", phone: "", isMain: false, isActive: true };

export default function DiagnosticBranchesPage() {
  const { user } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [total, setTotal] = useState<any>(null);
  const [summary, setSummary] = useState<any>(null);
  const [methods, setMethods] = useState<any[]>([]);
  const [from, setFrom] = useState(todayD().slice(0, 8) + "01");
  const [to, setTo] = useState(todayD());
  const [f, setF] = useState<any>(empty);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/branches/report?from=${from}&to=${to}`, { credentials: "include" });
    const j = await r.json().catch(() => ({}));
    if (j.success) { setRows(j.branches); setTotal(j.total); setSummary(j.summary ?? null); setMethods(j.methods ?? []); } else setMsg(j.message || "Load hoyni");
  }, [from, to]);
  useEffect(() => { if (user) load(); }, [user, load]);
  const save = async () => {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/branches", { method: f.id ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || "Save hoyni");
      setF(empty); setMsg("Saved ✓"); load();
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  };
  const cols: [string, (r: any) => string][] = [
    ["Orders", (r) => String(r.orders)], ["Tests", (r) => String(r.tests)],
    ["Billed", (r) => money(r.billed)], ["Collection", (r) => money(r.netCollection)],
    ["Due", (r) => money(r.due)], ["Staff", (r) => String(r.staff)], ["Bookings", (r) => String(r.bookings)],
  ];
  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4">
      <PageHead title="Branches" sub="Branch onujayi orders, collection, due, tests, staff" icon={Building2} />
      <div className={CARD + " flex flex-wrap items-end gap-3"}>
        <div><label className={ui.label}>From</label><input type="date" className={ui.field} value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div><label className={ui.label}>To</label><input type="date" className={ui.field} value={to} onChange={(e) => setTo(e.target.value)} /></div>
        {msg && <span className="text-sm font-semibold text-blue-700">{msg}</span>}
      </div>
      <div className={CARD + " overflow-x-auto"}>
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="text-left text-xs text-slate-500"><th className="py-2">Branch</th>{cols.map(([l]) => <th key={l} className="py-2 text-right">{l}</th>)}<th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="py-2.5 font-bold text-slate-800">{r.name}{r.isMain ? " · Main" : ""}{r.isActive === false ? " · Off" : ""}<span className="block text-xs font-medium text-slate-500">{[r.code, r.city].filter(Boolean).join(" · ")}</span></td>
                {cols.map(([l, fn]) => <td key={l} className="py-2.5 text-right font-semibold text-slate-700">{fn(r)}</td>)}
                <td className="py-2.5 text-right">{r.id !== "none" && <button className={ui.btnGhost} onClick={() => setF({ ...empty, ...r })}>Edit</button>}</td>
              </tr>
            ))}
            {total && <tr className="border-t-2 border-slate-200 font-black text-slate-900"><td className="py-2.5">Shob branch (total)</td>{cols.map(([l, fn]) => <td key={l} className="py-2.5 text-right">{fn(total)}</td>)}<td /></tr>}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">Collection = payment (refund bad). Due = billed − paid. Expense-e branchId nai bole per-branch net dekhano hoyni — hisab milbe Finance/Reports page-er total-er sathe.</p>
        {(methods.length > 0 || summary) && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-slate-700">
            {methods.map((m: any) => <span key={m.method} className="rounded-full bg-slate-100 px-3 py-1.5">{m.label}: {money(m.amount)}</span>)}
            {summary && <span className="rounded-full bg-rose-50 px-3 py-1.5 text-rose-700">Expense (entry): {money(summary.expenseEntry)}</span>}
            {summary && <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-700">Commission earned: {money(summary.commissionEarned)}</span>}
            {summary && <span className="rounded-full bg-red-50 px-3 py-1.5 text-red-700">Total khoroch: {money(summary.totalExpense)}</span>}
            {summary && <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700">Net: {money(summary.net)}</span>}
          </div>
        )}
      </div>
      <div className={CARD}>
        <div className="mb-3 flex items-center gap-2 font-black text-slate-800"><Plus size={16} /> {f.id ? "Branch edit" : "Notun branch"}</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {([["name", "Branch name *"], ["code", "Code (jemon MIRPUR)"], ["city", "City"], ["phone", "Phone"], ["address", "Address"]] as const).map(([k, l]) => (
            <div key={k}><label className={ui.label}>{l}</label><input className={ui.field} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></div>
          ))}
          <label className="flex items-center gap-2 pt-6 text-sm font-semibold text-slate-700"><input type="checkbox" checked={!!f.isMain} onChange={(e) => setF({ ...f, isMain: e.target.checked })} /> Main branch</label>
          <label className="flex items-center gap-2 pt-6 text-sm font-semibold text-slate-700"><input type="checkbox" checked={f.isActive !== false} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active</label>
        </div>
        <div className="mt-4 flex gap-2">
          <button className={ui.btn} disabled={busy || !f.name} onClick={save}>{busy ? <Loader2 size={16} className="animate-spin" /> : "Save branch"}</button>
          {f.id && <button className={ui.btnGhost} onClick={() => setF(empty)}>Cancel</button>}
        </div>
      </div>
    </div>
  );
}
