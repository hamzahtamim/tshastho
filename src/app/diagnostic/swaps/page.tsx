"use client";

import { useEffect, useState, useCallback } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowRightLeft, Loader2 } from "lucide-react";

const ST: Record<string, [string, string]> = {
  PENDING_TARGET: ["Sathir uttorer opekkhay", "bg-amber-100 text-amber-700"],
  PENDING_MANAGER: ["Awaiting manager approval", "bg-blue-100 text-blue-700"],
  APPROVED: ["Approved", "bg-emerald-100 text-emerald-700"],
  REJECTED: ["Reject", "bg-red-100 text-red-700"],
  CANCELLED: ["Cancel", "bg-slate-100 text-slate-500"],
};
const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);

export default function SwapsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF"]);
  const [d, setD] = useState<any>(null);
  const [col, setCol] = useState<any[]>([]);
  const [f, setF] = useState({ type: "SWAP", date: today(), targetId: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/swaps?mine=1", { credentials: "include" });
    if (r.ok) setD(await r.json());
  }, []);
  useEffect(() => {
    if (!user) return;
    load();
    fetch("/api/diagnostic/hr/swaps?colleagues=1", { credentials: "include" }).then((r) => r.json()).then((x) => Array.isArray(x) && setCol(x)).catch(() => {});
  }, [user, load]);

  async function call(method: string, body: any, ok: string) {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/hr/swaps", { method, ...J, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Hoyni");
      setMsg(ok); await load();
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }
  if (loading || !user || !d) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title="Shift swap / cover" sub="Swap shifts with a colleague, or ask someone to take your shift. After the colleague accepts, the manager approves." icon={ArrowRightLeft} />
      <div className={CARD + " space-y-3"}>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={ui.label}>Dhoron</label>
            <select className={ui.field} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              <option value="SWAP">Swap (shift bodolabodoli)</option><option value="COVER">Cover (sathi amar shift korbe)</option>
            </select></div>
          <div><label className={ui.label}>Tarikh</label><input type="date" className={ui.field} value={f.date} min={today()} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        </div>
        <div><label className={ui.label}>Sathi</label>
          <select className={ui.field} value={f.targetId} onChange={(e) => setF({ ...f, targetId: e.target.value })}>
            <option value="">Select</option>{col.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label className={ui.label}>Karon</label><input className={ui.field} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button disabled={busy || !f.targetId} onClick={() => call("POST", f, "Request sent")} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Send request</button>
      </div>
      {d.rows.map((r: any) => {
        const [label, cls] = ST[r.status] || [r.status, "bg-slate-100"];
        const incoming = r.targetId === d.me && r.status === "PENDING_TARGET";
        const mine = r.requesterId === d.me && ["PENDING_TARGET", "PENDING_MANAGER"].includes(r.status);
        return (
          <div key={r.id} className={CARD + " !p-4 space-y-2"}>
            <div className="flex items-center justify-between">
              <div className="font-bold">{r.type === "SWAP" ? "Swap" : "Cover"} · {r.date}</div>
              <span className={ui.pill + " " + cls}>{label}</span>
            </div>
            <div className="text-sm text-slate-600">{r.requesterName} → {r.targetName}{r.reason ? ` · ${r.reason}` : ""}</div>
            {r.decisionNote && <div className="text-xs text-slate-500">Manager: {r.decisionNote}</div>}
            {incoming && (
              <div className="grid grid-cols-2 gap-2">
                <button disabled={busy} onClick={() => call("PATCH", { id: r.id, action: "ACCEPT" }, "Accept korechen")} className={ui.btn}>Accept</button>
                <button disabled={busy} onClick={() => call("PATCH", { id: r.id, action: "DECLINE" }, "Decline korechen")} className={ui.btnGhost}>Decline</button>
              </div>
            )}
            {mine && <button disabled={busy} onClick={() => call("PATCH", { id: r.id, action: "CANCEL" }, "Cancelled")} className={ui.btnGhost + " w-full"}>Cancel</button>}
          </div>
        );
      })}
      {d.rows.length === 0 && <div className={CARD + " text-center text-slate-400"}>No requests</div>}
    </div>
  );
}
