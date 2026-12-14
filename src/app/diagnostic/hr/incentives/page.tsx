"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Sparkles, Plus } from "lucide-react";

async function api(url: string, method = "GET", body?: any) {
  const r = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || "Hoyni");
  return d;
}
const thisMonth = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const money = (v: any) => "৳" + Number(v || 0).toLocaleString("en-BD");
const METRIC: Record<string, string> = { ORDERS: "Order", ORDER_VALUE: "Order value", COLLECTION: "Collection", SAMPLES: "Sample", RESULTS: "Result entry", VERIFIED: "Verify", CRITICAL: "Critical inform", SCORE: "Score" };
const MODE: Record<string, string> = { PER_UNIT: "Protiti unit-e ৳", PERCENT: "Percent %", SLAB: "Slab (dhap)", FLAT_IF: "Target chhuyle flat" };
const PRESETS = [
  { label: "Receptionist: 300-r upor order-e ৳5", v: { name: "Order bonus", metric: "ORDERS", mode: "PER_UNIT", amount: "5", threshold: "300", slabs: "" } },
  { label: "Pathologist verify slab", v: { name: "Verify slab", metric: "VERIFIED", mode: "SLAB", amount: "0", threshold: "0", slabs: "200:2000\n300:4000" } },
  { label: "1% of collection", v: { name: "Collection commission", metric: "COLLECTION", mode: "PERCENT", amount: "1", threshold: "0", slabs: "" } },
  { label: "Score 90+ bonus", v: { name: "Top performer", metric: "SCORE", mode: "SLAB", amount: "0", threshold: "0", slabs: "80:1000\n90:2000" } },
];
const EMPTY: any = { name: "", scopeRole: "", scopeStaffId: "", metric: "ORDERS", mode: "PER_UNIT", amount: "", threshold: "0", slabs: "", minScore: "", capAmount: "", effectiveFrom: today() };

function describe(r: any, roles: Record<string, string>) {
  const who = r.scopeStaffId ? "Ekjon staff" : r.scopeRole ? roles[r.scopeRole] || r.scopeRole : "Shobai";
  let how = "";
  if (r.mode === "PER_UNIT") how = `${money(r.amount)}/unit${Number(r.threshold) ? `, ${r.threshold}-r upore` : ""}`;
  else if (r.mode === "PERCENT") how = `${r.amount}%${Number(r.threshold) ? `, ${r.threshold}-r upore` : ""}`;
  else if (r.mode === "FLAT_IF") how = `${money(r.amount)} jodi ≥ ${r.threshold}`;
  else how = (r.slabs || []).map((s: any) => `${s.min}→${money(s.amount)}`).join(", ");
  return `${who} · ${METRIC[r.metric]} · ${how}${r.minScore != null ? ` · min score ${r.minScore}` : ""}${r.capAmount != null ? ` · cap ${money(r.capAmount)}` : ""}`;
}

export default function IncentivesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rules, setRules] = useState<any[]>([]);
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [staff, setStaff] = useState<any[]>([]);
  const [f, setF] = useState<any>(EMPTY);
  const [msg, setMsg] = useState("");
  const [month, setMonth] = useState(thisMonth());
  const [prev, setPrev] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const loadRules = useCallback(() => api("/api/diagnostic/hr/incentives").then(setRules).catch((e) => setMsg(e.message)), []);
  const loadPrev = useCallback(async () => { setBusy(true); try { setPrev(await api(`/api/diagnostic/hr/incentives/run?month=${month}`)); } catch (e: any) { setMsg(e.message); } setBusy(false); }, [month]);
  useEffect(() => {
    if (!user) return;
    loadRules();
    api("/api/diagnostic/staff").then((d) => { if (d.success) { setRoles(d.roles || {}); setStaff(d.staff.filter((s: any) => s.isActive)); } }).catch(() => {});
  }, [user, loadRules]);
  useEffect(() => { if (user) loadPrev(); }, [user, loadPrev]);

  async function save() {
    setMsg("");
    try {
      const slabs = f.mode === "SLAB"
        ? f.slabs.split("\n").map((l: string) => l.trim()).filter(Boolean).map((l: string) => { const [a, b] = l.split(":"); return { min: Number(a), amount: Number(b) }; })
        : undefined;
      if (f.mode === "SLAB" && (!slabs.length || slabs.some((s: any) => isNaN(s.min) || isNaN(s.amount)))) return setMsg("Slab format: min:amount (protiti line-e ekta)");
      await api("/api/diagnostic/hr/incentives", "POST", {
        name: f.name, scopeRole: f.scopeRole || null, scopeStaffId: f.scopeStaffId || null, metric: f.metric, mode: f.mode,
        amount: Number(f.amount || 0), threshold: Number(f.threshold || 0), slabs,
        minScore: f.minScore === "" ? null : Number(f.minScore), capAmount: f.capAmount === "" ? null : Number(f.capAmount), effectiveFrom: f.effectiveFrom,
      });
      setF(EMPTY); setMsg("Rule saved ✓"); loadRules(); loadPrev();
    } catch (e: any) { setMsg(e.message); }
  }
  async function toggle(r: any) { try { await api("/api/diagnostic/hr/incentives", "PATCH", { id: r.id, isActive: !r.isActive }); loadRules(); loadPrev(); } catch (e: any) { setMsg(e.message); } }
  async function apply() {
    if (!confirm(`${month} incentives: add to payroll? Previous auto incentives will be replaced.`)) return;
    setBusy(true); setMsg("");
    try { const r = await api("/api/diagnostic/hr/incentives/run", "POST", { month }); setMsg(`${r.count}ta incentive (${money(r.total)}) payroll-e joreche ✓. Payroll-e giye "Abar generate" chapun.`); } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const amountLabel = f.mode === "PERCENT" ? "Percent (%)" : f.mode === "SLAB" ? "—" : "Amount (৳)";
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Incentive" sub="Create rules, preview, then add to payroll automatically" icon={Sparkles}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">{msg}</div>}

      <div className={CARD + " space-y-3"}>
        <div className="font-black">Preview and apply</div>
        <div className="flex gap-2">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={ui.field} />
          <button onClick={apply} disabled={busy || !prev?.items?.length} className={ui.btn + " flex items-center gap-1 whitespace-nowrap disabled:opacity-50"}>{busy ? <Loader2 className="animate-spin" size={14} /> : <Sparkles size={14} />} Payroll-e apply</button>
        </div>
        {prev && (
          <div className="space-y-2">
            <div className="rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">Total incentive: {money(prev.total)}</div>
            {prev.byStaff.map((s: any) => (
              <div key={s.staffId} className="rounded-xl bg-slate-50 p-2.5 text-sm">
                <div className="flex justify-between font-bold"><span>{s.name}</span><span>{money(s.total)}</span></div>
                {prev.items.filter((i: any) => i.staffId === s.staffId).map((i: any, k: number) => (
                  <div key={k} className="flex justify-between text-xs text-slate-500"><span>{i.ruleName} ({METRIC[i.metric]}: {i.value})</span><span>{money(i.amount)}</span></div>
                ))}
              </div>
            ))}
            {prev.items.length === 0 && <div className="text-sm text-slate-500">No incentives this month (no rule, or conditions not met)</div>}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="px-1 text-sm font-black text-slate-700">Rules</div>
        {rules.map((r) => (
          <div key={r.id} className={CARD + " !p-3 flex items-center gap-3 " + (r.isActive ? "" : "opacity-50")}>
            <div className="min-w-0 flex-1"><div className="font-bold">{r.name}</div><div className="text-xs text-slate-500">{describe(r, roles)}</div></div>
            <button onClick={() => toggle(r)} className={ui.btnGhost}>{r.isActive ? "Off" : "On"}</button>
          </div>
        ))}
        {rules.length === 0 && <div className={CARD + " text-center text-slate-500"}>No rules yet</div>}
      </div>

      <div className={CARD + " space-y-3"}>
        <div className="flex items-center gap-2 font-black"><Plus size={16} /> Notun rule</div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => <button key={p.label} onClick={() => setF({ ...f, ...p.v })} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{p.label}</button>)}
        </div>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Rule name" className={ui.field} />
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0"><label className={ui.label}>Applies to (role)</label>
            <select value={f.scopeRole} onChange={(e) => setF({ ...f, scopeRole: e.target.value })} className={ui.field}><option value="">Shob role</option>{Object.entries(roles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="min-w-0"><label className={ui.label}>Ba ekjon staff</label>
            <select value={f.scopeStaffId} onChange={(e) => setF({ ...f, scopeStaffId: e.target.value })} className={ui.field}><option value="">Shobai</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.email}</option>)}</select></div>
          <div className="min-w-0"><label className={ui.label}>Kisher upor</label>
            <select value={f.metric} onChange={(e) => setF({ ...f, metric: e.target.value })} className={ui.field}>{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="min-w-0"><label className={ui.label}>Kibhabe</label>
            <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })} className={ui.field}>{Object.entries(MODE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          {f.mode !== "SLAB" && <div className="min-w-0"><label className={ui.label}>{amountLabel}</label><input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} className={ui.field} /></div>}
          {f.mode !== "SLAB" && <div className="min-w-0"><label className={ui.label}>{f.mode === "FLAT_IF" ? "Target (≥)" : "Threshold (above)"}</label><input type="number" value={f.threshold} onChange={(e) => setF({ ...f, threshold: e.target.value })} className={ui.field} /></div>}
        </div>
        {f.mode === "SLAB" && (
          <div><label className={ui.label}>Slab (protiti line-e min:amount)</label>
            <textarea value={f.slabs} onChange={(e) => setF({ ...f, slabs: e.target.value })} rows={3} placeholder={"200:2000\n300:4000"} className={ui.area} /></div>
        )}
        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-0"><label className={ui.label}>Min score</label><input type="number" value={f.minScore} onChange={(e) => setF({ ...f, minScore: e.target.value })} placeholder="ixtiyari" className={ui.field} /></div>
          <div className="min-w-0"><label className={ui.label}>Cap (৳)</label><input type="number" value={f.capAmount} onChange={(e) => setF({ ...f, capAmount: e.target.value })} placeholder="ixtiyari" className={ui.field} /></div>
          <div className="min-w-0"><label className={ui.label}>Kon tarikh theke</label><input type="date" value={f.effectiveFrom} onChange={(e) => setF({ ...f, effectiveFrom: e.target.value })} className={ui.field} /></div>
        </div>
        <button onClick={save} className={ui.btn + " w-full"}>Rule save</button>
      </div>
    </div>
  );
}
