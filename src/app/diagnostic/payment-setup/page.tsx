"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Wallet, Save } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };

export default function PaymentSetupPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [f, setF] = useState<any>({ bkashNo: "", bkashType: "PERSONAL", nagadNo: "", nagadType: "PERSONAL", instructions: "", isActive: false });
  const [liveReady, setLiveReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/payment-setup", { credentials: "include" }).then((r) => r.json()).then((d) => {
      if (d.setting) setF({ bkashNo: d.setting.bkashNo || "", bkashType: d.setting.bkashType || "PERSONAL", nagadNo: d.setting.nagadNo || "", nagadType: d.setting.nagadType || "PERSONAL", instructions: d.setting.instructions || "", isActive: !!d.setting.isActive });
      setLiveReady(!!d.liveReady);
    }).catch(() => {});
  }, [user]);

  async function save() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/payment-setup", { ...J, method: "POST", body: JSON.stringify({ bkashNo: f.bkashNo || null, bkashType: f.bkashNo ? f.bkashType : null, nagadNo: f.nagadNo || null, nagadType: f.nagadNo ? f.nagadType : null, instructions: f.instructions || null, isActive: f.isActive }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? "Saved ✓" : d.message || "Failed");
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const types = (k: string) => (
    <select className={ui.field} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}>
      <option value="PERSONAL">Personal (Send Money)</option>
      <option value="MERCHANT">Merchant (Payment)</option>
    </select>
  );
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Link href="/diagnostic" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"><ArrowLeft size={14} /> Dashboard</Link>
      <PageHead title="Online payment setup" sub="Patient portal theke bKash / Nagad payment" icon={Wallet} />
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}
      <div className={CARD + " space-y-4"}>
        <label className={"flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm font-bold " + (f.isActive ? "border-emerald-300 bg-emerald-50 text-emerald-800" : "border-slate-200 text-slate-700")}>
          <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Online payment chalu
        </label>
        <div className="grid gap-4 min-[900px]:grid-cols-2">
          <div><label className={ui.label}>bKash number</label><input className={ui.field} value={f.bkashNo} onChange={(e) => setF({ ...f, bkashNo: e.target.value })} /></div>
          <div><label className={ui.label}>Type</label>{types("bkashType")}</div>
          <div><label className={ui.label}>Nagad number</label><input className={ui.field} value={f.nagadNo} onChange={(e) => setF({ ...f, nagadNo: e.target.value })} /></div>
          <div><label className={ui.label}>Type</label>{types("nagadType")}</div>
        </div>
        <div><label className={ui.label}>Instructions for the patient</label><textarea className={ui.area} rows={3} placeholder="e.g. Send Money, and write the memo number in the reference" value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} /></div>
        <button disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-7 py-3 text-sm font-black text-white shadow-lg shadow-blue-500/25 disabled:opacity-60" onClick={save}><Save size={15} /> Save</button>
      </div>
      <div className={CARD + " text-sm text-slate-600"}>
        <b>Mode: Manual verify.</b> The patient sends the money and submits the TrxID; reception verifies it on the Online Pay page.
        <div className="mt-1 text-xs text-slate-400">{liveReady ? "Live gateway key found (not enabled yet)." : "No key for the live gateway (auto verify) yet. It can be enabled once the key is available."}</div>
      </div>
    </div>
  );
}
