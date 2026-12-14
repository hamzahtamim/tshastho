"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { ScanLine, Plus, Loader2, FlaskConical, CheckCircle2, Clock, AlertTriangle, Ban } from "lucide-react";

const COL: Record<string, string> = { OK: "#0d9488", WARN: "#f59e0b", FAIL: "#e11d48" };

function Chart({ c }: { c: any }) {
  const pts = c.results as any[];
  const W = 320, H = 130, M = 65, K = 16; // mean line y, px per SD
  const x = (i: number) => (pts.length <= 1 ? W / 2 : 12 + (i * (W - 24)) / (pts.length - 1));
  const y = (z: number) => Math.max(4, Math.min(H - 4, M - z * K));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[3, 2, 1, 0, -1, -2, -3].map((s) => (
        <g key={s}>
          <line x1="0" x2={W} y1={y(s)} y2={y(s)} stroke={s === 0 ? "#0d9488" : Math.abs(s) === 3 ? "#e11d48" : Math.abs(s) === 2 ? "#f59e0b" : "#cbd5e1"} strokeDasharray={s === 0 ? "" : "3 3"} strokeWidth="0.7" />
          <text x="2" y={y(s) - 2} fontSize="7" fill="#64748b">{s === 0 ? "mean" : (s > 0 ? "+" : "") + s + "SD"}</text>
        </g>
      ))}
      {pts.length > 1 && <polyline fill="none" stroke="#94a3b8" strokeWidth="1" points={pts.map((p, i) => `${x(i)},${y(p.z)}`).join(" ")} />}
      {pts.map((p, i) => <circle key={p.id} cx={x(i)} cy={y(p.z)} r="3.5" fill={COL[p.flag]}><title>{`${p.value} (z ${p.z.toFixed(2)}) ${p.flag}${p.rule ? " " + p.rule : ""}`}</title></circle>)}
    </svg>
  );
}

export default function QcPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [owner, setOwner] = useState(false);
  const [val, setVal] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [nc, setNc] = useState<any>(null);
  const [top, setTop] = useState("");

  async function load() {
    const j = await fetch("/api/diagnostic/qc", { credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    if (j.success) { setRows(j.rows); setOwner(!!j.isOwner); }
  }
  useEffect(() => { if (user) load(); }, [user]);

  async function add(c: any) {
    const r = await fetch("/api/diagnostic/qc", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "result", controlId: c.id, value: Number(val[c.id]) }) });
    const j = await r.json().catch(() => ({}));
    setMsg({ ...msg, [c.id]: r.ok ? (j.flag === "OK" ? "✓ OK" : j.flag === "WARN" ? `⚠ Warning (${j.rule})` : `🛑 FAIL (${j.rule}) - patient result release korben na`) : "❌ " + (j.message || "Error") });
    if (r.ok) { setVal({ ...val, [c.id]: "" }); load(); }
  }
  async function saveControl() {
    const r = await fetch("/api/diagnostic/qc", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "control", ...nc, mean: Number(nc.mean), sd: Number(nc.sd) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setTop("❌ " + (j.message || "Error"));
    setNc(null); setTop("✅ Control added"); load();
  }
  async function voidLast(c: any) {
    const last = c.results[c.results.length - 1];
    if (!last) return;
    const reason = window.prompt("Reason for voiding:");
    if (!reason) return;
    await fetch(`/api/diagnostic/qc?result=${last.id}&reason=${encodeURIComponent(reason)}`, { method: "DELETE", credentials: "include" });
    load();
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const today = new Date().toDateString();
  const isDone = (c: any) => { const l = c.results[c.results.length - 1]; return !!l && new Date(l.runAt).toDateString() === today; };
  const doneN = rows.filter(isDone).length;
  const alertN = rows.filter((c) => { const l = c.results[c.results.length - 1]; return l && l.flag !== "OK"; }).length;
  const tiles = [
    { l: "QC controls", v: rows.length, ic: FlaskConical, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Done today", v: doneN, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Baki today", v: rows.length - doneN, ic: Clock, c: "from-slate-400 to-slate-500", bg: "from-slate-50 to-white" },
    { l: "Last run alert", v: alertN, ic: AlertTriangle, c: "from-rose-400 to-pink-500", bg: "from-rose-50 to-white" },
  ];
  const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <ScanLine size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Lab QC · Levey-Jennings</h1>
          <p className="mt-1 max-w-xl text-sm text-blue-100">Enter the control value; Westgard rules are checked automatically (1-2s, 1-3s, 2-2s, 4-1s, 10x).</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-4 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex items-center gap-2.5 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[22px] font-black leading-tight text-slate-900 min-[900px]:text-[26px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      {top && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{top}</div>}
      {owner && !nc && (
        <button onClick={() => setNc({ analyte: "", level: "Normal", lotNo: "", unit: "", mean: "", sd: "" })} className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-teal-500 bg-white py-3 text-sm font-bold text-teal-700 hover:bg-teal-50"><Plus size={16} /> Notun QC control (analyte)</button>
      )}
      {nc && (
        <div className={CARD + " grid gap-3 min-[900px]:grid-cols-2"}>
          <input className={ui.field} placeholder="Analyte (Glucose)" value={nc.analyte} onChange={(e) => setNc({ ...nc, analyte: e.target.value })} />
          <input className={ui.field} placeholder="Level (Normal/High)" value={nc.level} onChange={(e) => setNc({ ...nc, level: e.target.value })} />
          <input className={ui.field} placeholder="Lot no" value={nc.lotNo} onChange={(e) => setNc({ ...nc, lotNo: e.target.value })} />
          <input className={ui.field} placeholder="Unit" value={nc.unit} onChange={(e) => setNc({ ...nc, unit: e.target.value })} />
          <input className={ui.field} inputMode="decimal" placeholder="Target mean" value={nc.mean} onChange={(e) => setNc({ ...nc, mean: e.target.value })} />
          <input className={ui.field} inputMode="decimal" placeholder="SD" value={nc.sd} onChange={(e) => setNc({ ...nc, sd: e.target.value })} />
          <button onClick={saveControl} className={ui.btn}>Save</button>
          <button onClick={() => setNc(null)} className={ui.btnGhost}>Cancel</button>
        </div>
      )}

      {rows.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No QC controls. The owner should add a new control.</div>}

      <div className="grid gap-4 min-[1100px]:grid-cols-2">
        {rows.map((c) => {
          const last = c.results[c.results.length - 1];
          const doneToday = last && new Date(last.runAt).toDateString() === today;
          return (
            <div key={c.id} className={CARD + " space-y-2"}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-black text-slate-900">{c.analyte} <span className="text-xs font-normal text-slate-500">· {c.level}{c.lotNo ? ` · Lot ${c.lotNo}` : ""}</span></div>
                  <div className="text-xs text-slate-500">Mean {c.mean} · SD {c.sd} {c.unit || ""}</div>
                </div>
                <span className={"shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold " + (!doneToday ? "bg-slate-100 text-slate-500" : last.flag === "OK" ? "bg-teal-50 text-teal-700" : last.flag === "WARN" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700")}>{!doneToday ? "Aj baki" : last.flag}</span>
              </div>
              <div className="rounded-2xl bg-slate-50/70 p-2"><Chart c={c} /></div>
              <div className="flex gap-2">
                <input className={ui.field} inputMode="decimal" placeholder="Aajker control value" value={val[c.id] || ""} onChange={(e) => setVal({ ...val, [c.id]: e.target.value })} />
                <button disabled={!Number.isFinite(Number(val[c.id])) || !val[c.id]} onClick={() => add(c)} className="rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-5 font-semibold text-white disabled:opacity-40">Add</button>
                {owner && last && <button onClick={() => voidLast(c)} className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 text-xs font-bold text-rose-600"><Ban size={13} /> Void last</button>}
              </div>
              {msg[c.id] && <div className="text-sm font-semibold">{msg[c.id]}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
