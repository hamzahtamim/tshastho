"use client";
import ClearanceExtras from "@/components/diagnostic/ClearanceExtras";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, ArrowRightLeft, ClipboardCheck, Loader2, CheckCircle2, Briefcase } from "lucide-react";

const money = (v: any) => "৳" + Number(v || 0).toLocaleString("en-BD");
const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);

export default function CareerPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [tr, setTr] = useState({ toBranchId: "", toRole: "", toDesignation: "", effectiveDate: today(), reason: "" });
  const [cl, setCl] = useState<any>(null);
  const [deact, setDeact] = useState(true);

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/hr/career?staffId=${id}`, { credentials: "include" });
    const j = await r.json();
    if (!r.ok) { setErr(j.message || "Hoyni"); return; }
    setD(j); setCl(j.clearance);
    setTr((t) => ({ ...t, toBranchId: j.staff.branchId || "", toRole: j.staff.role, toDesignation: j.staff.designation }));
  }, [id]);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function post(body: any, ok: string) {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/hr/career", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Hoyni");
      setMsg(ok); await load();
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }
  const doTransfer = () => post({ action: "TRANSFER", staffId: id, toBranchId: tr.toBranchId || undefined, toRole: tr.toRole || undefined, toDesignation: tr.toDesignation, effectiveDate: tr.effectiveDate, reason: tr.reason }, "Transfer/role change saved");
  const saveClear = (complete: boolean) => post({ action: "CLEARANCE", staffId: id, lastWorkingDate: cl.lastWorkingDate || null, items: cl.items, settlementNote: cl.settlementNote || "", complete, deactivate: complete ? deact : false }, complete ? "Clearance complete" : "Clearance saved");

  if (loading || !user || (!d && !err)) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  if (err) return <div className="p-8 text-center text-red-600">{err}</div>;
  const s = d.staff;
  const branchName = (bid: string) => d.branches.find((b: any) => b.id === bid)?.name || "—";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title={s.name} sub={<>{branchName(s.branchId)} · {s.role} {s.designation ? ` · ${s.designation}` : ""}<br />Status: {s.employmentStatus}{s.exitDate ? ` (exit ${s.exitDate})` : ""}{s.isActive ? "" : " · Access off"}</>} icon={Briefcase}>
        <Link href={`/diagnostic/hr/staff/${id}`} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff profile</Link>
        <Link href={`/diagnostic/hr/staff/${id}/letters`} className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30">Letters: appointment / experience / certificate</Link>
      </PageHead>
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">{msg}</div>}

      <div className={CARD + " space-y-3"}>
        <div className="flex items-center gap-2 font-black"><ArrowRightLeft size={16} /> Transfer / role / designation</div>
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0"><label className={ui.label}>Branch</label><select className={ui.field} value={tr.toBranchId} onChange={(e) => setTr({ ...tr, toBranchId: e.target.value })}>{d.branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
          <div className="min-w-0"><label className={ui.label}>Role</label><select className={ui.field} value={tr.toRole} onChange={(e) => setTr({ ...tr, toRole: e.target.value })}>{d.roles.map((r: string) => <option key={r} value={r}>{r}</option>)}</select></div>
          <div className="min-w-0"><label className={ui.label}>Designation</label><input className={ui.field} value={tr.toDesignation} onChange={(e) => setTr({ ...tr, toDesignation: e.target.value })} /></div>
          <div className="min-w-0"><label className={ui.label}>Kon tarikh theke</label><input type="date" className={ui.field} value={tr.effectiveDate} max={today()} onChange={(e) => setTr({ ...tr, effectiveDate: e.target.value })} /></div>
        </div>
        <div><label className={ui.label}>Reason (required)</label><input className={ui.field} value={tr.reason} onChange={(e) => setTr({ ...tr, reason: e.target.value })} placeholder="jemon: Mirpur branch-e promote" /></div>
        <button onClick={doTransfer} disabled={busy || tr.reason.trim().length < 3} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Save</button>
        <div className="space-y-2 pt-1">
          {d.transfers.map((t: any) => (
            <div key={t.id} className="rounded-xl bg-slate-50 p-3 text-xs">
              <div className="font-bold">{t.effectiveDate}</div>
              <div>Branch: {t.fromBranchName || "—"} → <b>{t.toBranchName || "—"}</b></div>
              <div>Role: {t.fromRole || "—"} → <b>{t.toRole || "—"}</b></div>
              {(t.fromDesignation || t.toDesignation) && <div>Designation: {t.fromDesignation || "—"} → <b>{t.toDesignation || "—"}</b></div>}
              {t.reason && <div className="text-slate-500">{t.reason}</div>}
            </div>
          ))}
          {d.transfers.length === 0 && <div className="text-sm text-slate-400">No transfer history</div>}
        </div>
      </div>

      <div className={CARD + " space-y-3"}>
        <div className="flex items-center gap-2 font-black"><ClipboardCheck size={16} /> Resign / exit clearance {cl.status === "DONE" && <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 size={14} /> Complete</span>}</div>
        <ClearanceExtras staffId={id} />
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-amber-50 p-3"><div className="text-xs text-slate-500">Advance/loan baki</div><div className="font-black">{money(d.dues.advance)}</div></div>
          <div className="rounded-2xl bg-rose-50 p-3"><div className="text-xs text-slate-500">Salary baki (locked payroll)</div><div className="font-black">{money(d.dues.salary)}</div></div>
        </div>
        <div><label className={ui.label}>Last working day</label><input type="date" className={ui.field} value={cl.lastWorkingDate || ""} onChange={(e) => setCl({ ...cl, lastWorkingDate: e.target.value })} /></div>
        <div className="space-y-2">
          {cl.items.map((it: any, i: number) => (
            <label key={it.key} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
              <input type="checkbox" className="h-5 w-5" checked={it.done} onChange={(e) => setCl({ ...cl, items: cl.items.map((x: any, j: number) => j === i ? { ...x, done: e.target.checked } : x) })} />
              <span className={it.done ? "text-slate-400 line-through" : ""}>{it.label}</span>
            </label>
          ))}
        </div>
        <div><label className={ui.label}>Settlement note</label><textarea className={ui.area} rows={2} value={cl.settlementNote || ""} onChange={(e) => setCl({ ...cl, settlementNote: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={deact} onChange={(e) => setDeact(e.target.checked)} /> Complete korle login access bondho</label>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => saveClear(false)} disabled={busy} className={ui.btnGhost}>Save</button>
          <button onClick={() => saveClear(true)} disabled={busy || !cl.items.every((x: any) => x.done)} className={ui.btn}>Complete</button>
        </div>
      </div>
    </div>
  );
}
