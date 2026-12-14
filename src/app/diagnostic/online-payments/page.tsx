"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Wallet, Clock, CheckCircle2, XCircle } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const TABS = ["PENDING", "VERIFIED", "REJECTED", "ALL"];
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

export default function OnlinePaymentsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [tab, setTab] = useState("PENDING");
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/online-payments?status=" + tab, { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setRows(d.rows || []); else setMsg(d.message || "Load hoyni");
  }, [tab]);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function act(id: string, action: "VERIFY" | "REJECT") {
    let reason: string | undefined;
    if (action === "REJECT") {
      const t = window.prompt("Enter the rejection reason");
      if (!t || t.trim().length < 3) return;
      reason = t.trim();
    } else if (!window.confirm("Have you received the money in your account? Verifying will add the payment to the order.")) return;
    setBusy(id); setMsg("");
    const r = await fetch("/api/diagnostic/online-payments/" + id, { ...J, method: "POST", body: JSON.stringify({ action, reason }) });
    const d = await r.json().catch(() => ({}));
    setBusy("");
    setMsg(r.ok ? (action === "VERIFY" ? "Verified; payment added ✓" : "Rejected") : d.message || "Failed");
    load();
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;

  return (
    <div className="space-y-5">
      <Link href="/diagnostic" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"><ArrowLeft size={14} /> Dashboard</Link>
      <PageHead title="Online payments" sub="Verify bKash / Nagad payments submitted from the patient portal" icon={Wallet} />
      <Tiles items={[
        { l: "Dekhano payment", v: rows.length, ic: Wallet, tone: "blue" },
        { l: "Pending", v: rows.filter((r) => r.status === "PENDING").length, ic: Clock, tone: "amber" },
        { l: "Verified", v: rows.filter((r) => r.status === "VERIFIED").length, ic: CheckCircle2, tone: "green" },
        { l: "Rejected", v: rows.filter((r) => r.status === "REJECTED").length, ic: XCircle, tone: "rose" },
      ]} />
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={(tab === t ? ui.btn : ui.btnGhost) + " !rounded-full whitespace-nowrap"}>{t[0] + t.slice(1).toLowerCase()}</button>)}
      </div>
      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {rows.length === 0 && <div className={CARD + " text-sm text-slate-500 min-[900px]:col-span-2"}>No payments</div>}
        {rows.map((r) => (
          <div key={r.id} className={CARD + " !p-4 space-y-3"}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">{r.patientName} <span className="text-xs font-normal text-slate-400">{r.patientPhone}</span></div>
                <div className="text-xs text-slate-500">Memo {r.orderNo} · due {money(r.due)} / total {money(r.total)}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-lg font-black">{money(r.amount)}</div>
                <div className="text-xs font-bold text-teal-700">{r.provider}</div>
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 px-3 py-2 text-xs">TrxID: <b>{r.trxId}</b>{r.senderNo ? " · Sender: " + r.senderNo : ""} · {new Date(r.createdAt).toLocaleString("en-GB")}</div>
            {r.status === "PENDING" ? (
              <div className="flex gap-2">
                <button disabled={busy === r.id} className={ui.btn + " !rounded-full !px-6"} onClick={() => act(r.id, "VERIFY")}>Verify</button>
                <button disabled={busy === r.id} className={ui.btnGhost + " !rounded-full"} onClick={() => act(r.id, "REJECT")}>Reject</button>
              </div>
            ) : (
              <div className={"text-xs font-bold " + (r.status === "VERIFIED" ? "text-emerald-700" : "text-rose-700")}>{r.status}{r.rejectReason ? " · " + r.rejectReason : ""}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
