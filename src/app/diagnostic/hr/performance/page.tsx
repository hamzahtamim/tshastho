"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Trophy, ChevronDown, ChevronUp, Loader2 } from "lucide-react";

const thisMonth = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
const money = (v: any) => "৳" + Number(v || 0).toLocaleString("en-BD");
const hm = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
const tone = (s: number) => (s >= 80 ? ["text-emerald-600", "bg-emerald-500"] : s >= 60 ? ["text-amber-600", "bg-amber-400"] : ["text-red-600", "bg-red-500"]);
const CL: Record<string, string> = {
  orders: "Order volume", editQuality: "Edit quality", samples: "Sample volume", results: "Result volume",
  entrySpeed: "Entry speed", verified: "Verify volume", verifySpeed: "Verify speed", amendQuality: "Amend quality",
};
const MEDAL = ["🥇", "🥈", "🥉"];

export default function PerformancePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [month, setMonth] = useState(thisMonth());
  const [branch, setBranch] = useState("");
  const [branches, setBranches] = useState<any[]>([]);
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const J = { credentials: "include" as const };

  const load = useCallback(async () => {
    setBusy(true);
    const r = await fetch(`/api/diagnostic/hr/kpi?month=${month}${branch ? `&branchId=${branch}` : ""}`, J);
    if (r.ok) setD(await r.json());
    setBusy(false);
  }, [month, branch]);
  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => { if (user) fetch("/api/diagnostic/hr/geo", J).then((r) => r.json()).then((b) => Array.isArray(b) && setBranches(b)); }, [user]);

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const rows: any[] = d?.rows || [];
  const scored = rows.filter((r) => r.score !== null);
  const Stat = ({ k, v }: { k: string; v: any }) => <div className="rounded-xl bg-slate-50 p-2"><div className="text-[11px] text-slate-500">{k}</div><div className="text-sm font-black">{v}</div></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Performance" sub="Shob hishab apnar order, lab ar verify data theke auto" icon={Trophy}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>
      <div className="flex gap-2">
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={ui.field} />
        {branches.length > 0 && (
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className={ui.field}>
            <option value="">Shob branch</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name || b.id}</option>)}
          </select>
        )}
      </div>

      {busy && <div className="flex justify-center p-4"><Loader2 className="animate-spin text-blue-600" /></div>}

      {scored.length > 0 && (
        <div className="rounded-3xl bg-gradient-to-br from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] p-4 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold"><Trophy size={16} /> Leaderboard</div>
          <div className="grid grid-cols-3 gap-2">
            {scored.slice(0, 3).map((r, i) => (
              <div key={r.staffId} className="rounded-2xl bg-white/15 p-3 text-center">
                <div className="text-2xl">{MEDAL[i]}</div>
                <div className="truncate text-sm font-bold">{r.name}</div>
                <div className="text-2xl font-black">{r.score}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.staffId} className={CARD + " !p-3"}>
            <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(open === r.staffId ? "" : r.staffId)}>
              <div className={"flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-4 text-sm font-black " + (r.score === null ? "border-slate-200 text-slate-400" : tone(r.score)[0] + " border-current")}>{r.score ?? "-"}</div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{r.name}</div>
                <div className="truncate text-xs text-slate-500">
                  {[r.orders && `${r.orders} order`, r.samples && `${r.samples} sample`, r.results && `${r.results} result`, r.verified && `${r.verified} verify`].filter(Boolean).join(" · ") || "No activity this month"}
                </div>
              </div>
              {open === r.staffId ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
            </button>
            {open === r.staffId && (
              <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {r.orders > 0 && <><Stat k="Order" v={r.orders} /><Stat k="Order value" v={money(r.orderValue)} /><Stat k="Collection" v={money(r.collection)} /><Stat k="Edit" v={`${r.edits} (${r.editRate}%)`} /></>}
                  {r.samples > 0 && <Stat k="Sample collect" v={r.samples} />}
                  {r.results > 0 && <><Stat k="Result entry" v={r.results} /><Stat k="Avg entry TAT" v={r.tatEntryMin ? hm(r.tatEntryMin) : "-"} /></>}
                  {r.verified > 0 && <><Stat k="Verify" v={r.verified} /><Stat k="Avg verify TAT" v={r.tatVerifyMin ? hm(r.tatVerifyMin) : "-"} /><Stat k="Time-e delivery" v={r.onTimePct == null ? "-" : r.onTimePct + "%"} /><Stat k="Critical inform" v={r.critical} /><Stat k="Amend" v={`${r.amends} (${r.amendRate}%)`} /></>}
                </div>
                <div className="space-y-1.5">
                  {Object.entries(r.components).map(([k, v]: any) => (
                    <div key={k}>
                      <div className="flex justify-between text-[11px] text-slate-500"><span>{CL[k] || k}</span><span>{Math.round(v)}</span></div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={"h-full " + tone(v)[1]} style={{ width: `${v}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        {!busy && rows.length === 0 && <div className={CARD + " text-center text-slate-500"}>No staff</div>}
      </div>
      {d && <p className="text-xs text-slate-400">Target: {d.targets.targetOrders} order/mash, TAT bhalo {hm(d.targets.goodTatEntryMin)} (entry) / {hm(d.targets.goodTatVerifyMin)} (verify). Policy page theke change kora jay.</p>}
    </div>
  );
}
