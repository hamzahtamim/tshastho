"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, ScrollText } from "lucide-react";

const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const WD = ["Rob", "Som", "Mon", "Bud", "Bri", "Shu", "Sho"];
const J = { credentials: "include" as const };

function diff(a: any, b: any) {
  const out: any = {};
  for (const sec of Object.keys(b)) for (const k of Object.keys(b[sec])) {
    if (JSON.stringify(a?.[sec]?.[k]) !== JSON.stringify(b[sec][k])) (out[sec] ||= {})[k] = b[sec][k];
  }
  return out;
}

export default function PolicyPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [scope, setScope] = useState("COMPANY");
  const [scopeId, setScopeId] = useState("");
  const [from, setFrom] = useState(today());
  const [note, setNote] = useState("");
  const [p, setP] = useState<any>(null);
  const [orig, setOrig] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [staff, setStaff] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/hr/geo", J).then((r) => r.json()).then((d) => Array.isArray(d) && setBranches(d));
    fetch("/api/diagnostic/staff", J).then((r) => r.json()).then((d) => { if (d.success) { setStaff(d.staff); setRoles(d.roles || {}); } });
  }, [user]);

  const load = useCallback(async () => {
    if (scope !== "COMPANY" && !scopeId) { setP(null); return; }
    const q = `scope=${scope}${scopeId ? `&scopeId=${scopeId}` : ""}`;
    const r = await fetch(`/api/diagnostic/hr/policy?${q}`, J);
    if (!r.ok) return;
    const d = await r.json();
    setP(JSON.parse(JSON.stringify(d.effective))); setOrig(d.effective); setVersions(d.versions);
  }, [scope, scopeId]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const set = (sec: string, k: string, v: any) => setP({ ...p, [sec]: { ...p[sec], [k]: v } });
  const tog = (sec: string, k: string, v: any) => { const a: any[] = p[sec][k]; set(sec, k, a.includes(v) ? a.filter((x) => x !== v) : [...a, v]); };

  async function save() {
    setMsg("");
    const config = diff(orig, p);
    if (!Object.keys(config).length) return setMsg("No changes");
    setBusy(true);
    const r = await fetch("/api/diagnostic/hr/policy", {
      ...J, method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope, scopeId: scope === "COMPANY" ? null : scopeId, effectiveFrom: from, config, note: note || undefined }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setMsg(`Saved ✓ (effective ${from})`); setNote(""); load();
  }

  const Num = ({ sec, k, label }: { sec: string; k: string; label: string }) => (
    <div><label className={ui.label}>{label}</label><input type="number" value={p[sec][k]} onChange={(e) => set(sec, k, Number(e.target.value))} className={ui.field} /></div>
  );
  const Chk = ({ sec, k, label }: { sec: string; k: string; label: string }) => (
    <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!p[sec][k]} onChange={(e) => set(sec, k, e.target.checked)} /> {label}</label>
  );

  const slabs: any[] = Array.isArray((p as any)?.tax?.slabs) ? (p as any).tax.slabs : [];
  const setSlabs = (arr: any[]) => set("tax", "slabs", arr as any);

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="HR Policy" sub="Company → Branch → Role → ekjon staff. Shobcheye specific tai jitbe." icon={ScrollText}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>

      <div className={CARD + " space-y-3"}>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={ui.label}>Applies to</label>
            <select value={scope} onChange={(e) => { setScope(e.target.value); setScopeId(""); }} className={ui.field}>
              <option value="COMPANY">Puro company</option><option value="BRANCH">Ekta branch</option>
              <option value="ROLE">Ekta role</option><option value="STAFF">Ekjon staff</option>
            </select></div>
          <div><label className={ui.label}>Kon-ta</label>
            <select value={scopeId} onChange={(e) => setScopeId(e.target.value)} disabled={scope === "COMPANY"} className={ui.field}>
              <option value="">{scope === "COMPANY" ? "—" : "Select"}</option>
              {scope === "BRANCH" && branches.map((b) => <option key={b.id} value={b.id}>{b.name || b.id}</option>)}
              {scope === "ROLE" && Object.entries(roles).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              {scope === "STAFF" && staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.email}</option>)}
            </select></div>
        </div>
      </div>

      {p && (
        <>
          <div className={CARD + " space-y-3"}>
            <div className="font-black">Attendance</div>
            <div className="flex flex-wrap gap-4">
              {[["SELFIE_GPS", "Selfie + GPS"], ["QR", "Branch QR"]].map(([m, l]) => (
                <label key={m} className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.attendance.methods.includes(m)} onChange={() => tog("attendance", "methods", m)} /> {l}</label>
              ))}
            </div>
            <div className="flex flex-wrap gap-4">
              <Chk sec="attendance" k="requireSelfie" label="Selfie required" />
              <Chk sec="attendance" k="blockOutsideFence" label="Block outside the branch" />
              <Chk sec="attendance" k="deviceLock" label="Onner phone block" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Num sec="attendance" k="graceMin" label="Grace (min)" />
              <Num sec="attendance" k="halfDayAfterMin" label="Half-day (min late)" />
              <Num sec="attendance" k="earlyLeaveMin" label="Early leave (min)" />
            </div>
          </div>

          <div className={CARD + " space-y-3"}>
            <div className="font-black">Shaptahik chhuti</div>
            <div className="flex flex-wrap gap-1.5">
              {WD.map((n, i) => (
                <button key={i} onClick={() => tog("week", "offDays", i)} className={"rounded-full px-3 py-1 text-xs font-bold " + (p.week.offDays.includes(i) ? "bg-slate-700 text-white" : "bg-slate-100 text-slate-500")}>{n}</button>
              ))}
            </div>
          </div>

          <div className={CARD + " space-y-3"}>
            <div className="font-black">Overtime</div>
            <Chk sec="overtime" k="enabled" label="Overtime chalu" />
            <div className="grid grid-cols-2 gap-2">
              <Num sec="overtime" k="afterMin" label="Minutes after shift end" />
              <Num sec="overtime" k="multiplier" label="Rate gun (Labour Act 2x)" />
            </div>
          </div>

          <div className={CARD + " space-y-3"}>
            <div className="font-black">Payroll rule</div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={ui.label}>Days in month</label>
                <select value={p.payroll.daysBasis} onChange={(e) => set("payroll", "daysBasis", e.target.value)} className={ui.field}>
                  <option value="CALENDAR">Calendar (28-31)</option><option value="FIXED">Fixed</option></select></div>
              <Num sec="payroll" k="fixedDays" label="Fixed days" />
              <Num sec="payroll" k="lateDeductEvery" label="Late arrivals per 1-day deduction (0=off)" />
            </div>
            <Chk sec="payroll" k="absentDeduct" label="Absent-e kete nibo" />
            <div className="pt-3 text-xs font-bold text-slate-500">PF (Provident fund)</div>
            <Chk sec="pf" k="enabled" label="PF kata chalu" />
            <Chk sec="pf" k="onGross" label="On gross (off = on basic only)" />
            <Num sec="pf" k="employeePct" label="Employee PF %" />
            <Num sec="pf" k="employerPct" label="Employer PF % (calculation only)" />
            <div className="pt-3 text-xs font-bold text-slate-500">Income tax</div>
            <Chk sec="tax" k="enabled" label="Tax kata chalu" />
            <Num sec="tax" k="exemptMonthly" label="Mashik tax-free (taka)" />
            <Num sec="tax" k="flatPct" label="Tax %" />
            <div className="space-y-2 rounded-2xl border border-slate-200 p-3">
              <div className="text-xs font-semibold text-slate-600">Tax slabs (if slabs are set they replace the flat %; leave empty for flat %). A first slab at 0% makes that portion tax-free.</div>
              {slabs.map((sl: any, i: number) => (
                <div key={i} className="grid grid-cols-5 items-center gap-2">
                  <input className={ui.field + " col-span-2"} type="number" placeholder="Porjonto taka (khali = shesh slab)" value={sl.upTo ?? ""} onChange={(e) => setSlabs(slabs.map((x: any, j: number) => (j === i ? { ...x, upTo: e.target.value === "" ? null : Number(e.target.value) } : x)))} />
                  <input className={ui.field + " col-span-2"} type="number" placeholder="Tax %" value={sl.pct ?? ""} onChange={(e) => setSlabs(slabs.map((x: any, j: number) => (j === i ? { ...x, pct: Number(e.target.value) } : x)))} />
                  <button type="button" className="text-xs text-rose-600 underline" onClick={() => setSlabs(slabs.filter((_: any, j: number) => j !== i))}>Bad</button>
                </div>
              ))}
              <button type="button" className={ui.btnGhost} onClick={() => setSlabs([...slabs, { upTo: null, pct: 0 }])}>+ Slab</button>
              <div className="text-[11px] text-slate-400">Example: 0 to 30000 = 0%, 30000 to 50000 = 5%, then (empty) = 10%. Enter from smallest to largest.</div>
            </div>
            <div className="pt-3 text-xs font-bold text-slate-500">Gratuity</div>
            <Chk sec="gratuity" k="enabled" label="Gratuity hisab chalu" />
            <Num sec="gratuity" k="afterYears" label="Koto bochor pore eligible" />
            <Num sec="gratuity" k="daysPerYear" label="Basic salary days per year of service" />

            <div className="pt-2 font-black">KPI target (mashe, per staff)</div>
            <div className="grid grid-cols-2 gap-2">
              <Chk sec="kpi" k="staffCanView" label="Staff nijer performance dekhte parbe" />
              <Num sec="kpi" k="targetOrders" label="Order target" />
              <Num sec="kpi" k="targetSamples" label="Sample target" />
              <Num sec="kpi" k="targetResults" label="Result entry target" />
              <Num sec="kpi" k="targetVerified" label="Verify target" />
              <Num sec="kpi" k="goodTatEntryMin" label="Bhalo TAT: entry (min)" />
              <Num sec="kpi" k="goodTatVerifyMin" label="Bhalo TAT: verify (min)" />
              <Num sec="kpi" k="maxEditRatePct" label="Max edit rate %" />
              <Num sec="kpi" k="maxAmendRatePct" label="Max amend rate %" />
            </div>
            <div className="pt-2 font-black">Approval (ke korte parbe)</div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={ui.label}>Advance deya (kon role)</label><select value={p.approval.advance} onChange={(e) => set("approval", "advance", e.target.value)} className={ui.field}><option value="OWNER">Shudhu owner</option><option value="MANAGER">Branch manager-o</option></select></div>
              <Num sec="approval" k="advanceMgrMax" label="Max advance a manager can approve (taka, 0 = no limit)" />
              <div><label className={ui.label}>Manual attendance edit</label><select value={p.approval.manualAttendance} onChange={(e) => set("approval", "manualAttendance", e.target.value)} className={ui.field}><option value="OWNER">Shudhu Owner</option><option value="MANAGER">Owner + Branch manager</option></select></div>
              <div><label className={ui.label}>Leave approve / reject</label><select value={p.approval.leave} onChange={(e) => set("approval", "leave", e.target.value)} className={ui.field}><option value="OWNER">Shudhu Owner</option><option value="MANAGER">Owner + Branch manager</option></select></div>
            </div>
          </div>

          <div className={CARD + " space-y-3"}>
            <div className="grid grid-cols-2 gap-2">
              <div><label className={ui.label}>Kon tarikh theke kaj korbe</label><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={ui.field} /></div>
              <div><label className={ui.label}>Note</label><input value={note} onChange={(e) => setNote(e.target.value)} className={ui.field} /></div>
            </div>
            {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
            <button onClick={save} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Policy save</button>
            <p className="text-xs text-slate-500">Ager tarikher hishab ager policy-te-i thakbe, notun tarikh theke notun rule.</p>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-bold">Version history</div>
            {versions.map((v) => (
              <div key={v.id} className={CARD + " !p-3 text-xs"}>
                <div className="font-bold">{v.effectiveFrom} · {v.scope}{v.scopeId ? ` · ${v.scopeId.slice(0, 6)}` : ""}</div>
                <div className="mt-1 break-all text-slate-500">{JSON.stringify(v.config)}</div>
                {v.note && <div className="mt-1 text-slate-600">Note: {v.note}</div>}
              </div>
            ))}
            {versions.length === 0 && <div className="text-xs text-slate-400">No custom policy yet; the default is in use</div>}
          </div>
        </>
      )}
    </div>
  );
}
