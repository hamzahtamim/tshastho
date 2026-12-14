"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Wallet } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const money = (n: number) => "৳" + Math.round(Number(n) || 0).toLocaleString("en-US");
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const STYLE: Record<string, string> = {
  ACTIVE: "bg-amber-50 text-amber-700",
  CLEARED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-slate-100 text-slate-500",
};

export default function AdvancesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ staffId: "", kind: "ADVANCE", amount: "", installment: "", date: today(), method: "CASH", reason: "" });

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      fetch("/api/diagnostic/hr/advances", { credentials: "include" }),
      fetch("/api/diagnostic/staff", { credentials: "include" }),
    ]);
    const ad = await a.json().catch(() => null);
    if (a.ok && Array.isArray(ad)) setRows(ad); else if (!a.ok) setMsg(ad?.message || "Load hoyni");
    const sd = await b.json().catch(() => null);
    const arr = Array.isArray(sd) ? sd : sd?.staff || sd?.data || [];
    setStaff(arr.filter((s: any) => s.isActive !== false));
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function save() {
    setMsg("");
    const amount = Number(f.amount), inst = Number(f.installment || f.amount);
    if (!f.staffId) return setMsg("Select a staff member");
    if (!(amount > 0)) return setMsg("Enter the amount");
    if (inst > amount) return setMsg("Installment cannot exceed the amount");
    setBusy(true);
    const r = await fetch("/api/diagnostic/hr/advances", {
      ...J, method: "POST",
      body: JSON.stringify({ staffId: f.staffId, kind: f.kind, amount, installment: inst, date: f.date, method: f.method, reason: f.reason || undefined }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Save hoyni");
    setF({ ...f, amount: "", installment: "", reason: "" });
    load();
  }
  async function cancel(a: any) {
    const reason = window.prompt("Reason for cancelling (min 3 characters):");
    if (!reason || reason.trim().length < 3) return;
    const r = await fetch("/api/diagnostic/hr/advances/" + a.id, { ...J, method: "PATCH", body: JSON.stringify({ reason: reason.trim() }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setMsg(j.message || "Cancel hoyni"); else load();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Advance / Loan" sub="Give staff an advance or loan; it is deducted in installments from payroll" icon={Wallet}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
      </PageHead>

      <div className={CARD + " space-y-3"}>
        <div className="font-black">Notun advance / loan</div>
        <select className={ui.field} value={f.staffId} onChange={(e) => setF({ ...f, staffId: e.target.value })}>
          <option value="">Select staff</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.user?.name || s.id}{s.role ? " (" + s.role + ")" : ""}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <select className={ui.field} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            <option value="ADVANCE">Advance</option><option value="LOAN">Loan</option>
          </select>
          <select className={ui.field} value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
            <option value="CASH">Cash</option><option value="BKASH">bKash</option><option value="BANK">Bank</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input className={ui.field} type="number" min="0" placeholder="Amount" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          <input className={ui.field} type="number" min="0" placeholder="Prati mash kisti" value={f.installment} onChange={(e) => setF({ ...f, installment: e.target.value })} />
        </div>
        <input className={ui.field} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <input className={ui.field} placeholder="Karon (optional)" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
        {msg && <div className="text-sm font-semibold text-rose-600">{msg}</div>}
        <button disabled={busy} className={ui.btn + " w-full"} onClick={save}>{busy ? "Saving..." : "Give advance"}</button>
      </div>

      <div className="space-y-2">
        {rows.length === 0 && <div className={CARD + " text-center text-sm text-slate-500"}>No advances</div>}
        {rows.map((a) => (
          <div key={a.id} className={CARD + " flex items-start justify-between gap-3 !p-4"}>
            <div className="min-w-0">
              <div className="font-black">{a.staffName} <span className="text-xs font-bold text-slate-400">{a.kind}</span></div>
              <div className="text-xs text-slate-500">{a.date} · kisti {money(a.installment)}{a.reason ? " · " + a.reason : ""}</div>
              <div className="mt-1 text-sm">Total {money(a.amount)} · baki <b className="text-rose-600">{money(a.remaining)}</b></div>
            </div>
            <div className="shrink-0 text-right">
              <span className={"rounded-full px-2.5 py-1 text-[11px] font-bold " + (STYLE[a.status] || "bg-slate-100")}>{a.status}</span>
              {a.status === "ACTIVE" && Number(a.recovered) === 0 && (
                <div><button className="mt-2 text-xs font-bold text-rose-600 underline" onClick={() => cancel(a)}>Cancel</button></div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
