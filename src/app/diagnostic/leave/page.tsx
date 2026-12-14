"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { CalendarOff, Loader2 } from "lucide-react";

const J = { credentials: "include" as const };
const COLOR: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-700", APPROVED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700", CANCELLED: "bg-slate-100 text-slate-500",
};
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

export default function MyLeavePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [bal, setBal] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [f, setF] = useState<any>({ leaveTypeId: "", fromDate: today(), toDate: today(), halfDay: false, reason: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([fetch("/api/diagnostic/hr/leave", J), fetch("/api/diagnostic/hr/leave-types", J)]);
    if (a.ok) { const d = await a.json(); setRows(d.rows); setBal(d.balances || []); }
    if (b.ok) { const t = await b.json(); setTypes(t); setF((x: any) => ({ ...x, leaveTypeId: x.leaveTypeId || t[0]?.id || "" })); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function apply() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/leave", { ...J, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setMsg("Applied. You will be notified when the owner approves ✓"); setF({ ...f, reason: "" }); load();
  }
  async function cancel(id: string) {
    if (!confirm("Leave cancel korben?")) return;
    const r = await fetch(`/api/diagnostic/hr/leave/${id}`, { ...J, method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "CANCEL" }) });
    if (r.ok) load(); else alert((await r.json()).message || "Hoyni");
  }

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title="Amar Leave" sub="Leave balance, apply ar ager application" icon={CalendarOff} />

      {bal.filter((b) => b.allowed > 0).length > 0 && (
        <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-3">
          {bal.filter((b) => b.allowed > 0).map((b) => (
            <div key={b.leaveTypeId} className="rounded-3xl border border-white bg-gradient-to-br from-blue-50 to-white p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]">
              <div className="truncate text-[11px] font-bold text-slate-600">{b.name}</div>
              <div className="text-2xl font-black text-slate-900">{Math.max(0, b.allowed - b.used - b.pending)}<span className="text-xs font-semibold text-slate-500"> / {b.allowed} din baki</span></div>
            </div>
          ))}
        </div>
      )}

      <div className={CARD + " space-y-3"}>
        <div className="font-black">Leave apply</div>
        <select value={f.leaveTypeId} onChange={(e) => setF({ ...f, leaveTypeId: e.target.value })} className={ui.field}>
          {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={ui.label}>Theke</label><input type="date" value={f.fromDate} onChange={(e) => setF({ ...f, fromDate: e.target.value, toDate: e.target.value > f.toDate ? e.target.value : f.toDate })} className={ui.field} /></div>
          <div><label className={ui.label}>Porjonto</label><input type="date" value={f.toDate} min={f.fromDate} onChange={(e) => setF({ ...f, toDate: e.target.value })} className={ui.field} /></div>
        </div>
        {f.fromDate === f.toDate && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.halfDay} onChange={(e) => setF({ ...f, halfDay: e.target.checked })} /> Half day</label>}
        <textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="Karon" rows={2} className={ui.area} />
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button onClick={apply} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Apply</button>
      </div>

      <div className="space-y-2">
        {rows.map((l) => (
          <div key={l.id} className={CARD + " !p-4"}>
            <div className="flex items-center justify-between">
              <div className="font-bold">{l.typeName}</div>
              <span className={ui.pill + " " + (COLOR[l.status] || "")}>{l.status}</span>
            </div>
            <div className="text-sm text-slate-600">{l.fromDate} → {l.toDate} ({Number(l.days)} din)</div>
            {l.decisionNote && <div className="text-xs text-slate-500">Owner: {l.decisionNote}</div>}
            {l.status === "PENDING" && <button onClick={() => cancel(l.id)} className="mt-1 text-xs font-semibold text-red-600">Cancel</button>}
          </div>
        ))}
        {rows.length === 0 && <div className={CARD + " text-center text-slate-500"}>No leave yet</div>}
      </div>
    </div>
  );
}
