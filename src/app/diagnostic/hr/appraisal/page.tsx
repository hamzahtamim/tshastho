"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Star } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const RECS = ["NONE", "INCREMENT", "PROMOTION", "TRAINING", "WARNING"];
const ST: Record<string, string> = { DRAFT: "bg-slate-100 text-slate-600", SUBMITTED: "bg-sky-50 text-sky-700", ACKNOWLEDGED: "bg-emerald-50 text-emerald-700" };

export default function AppraisalPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [cycles, setCycles] = useState<any[]>([]);
  const [crit, setCrit] = useState<string[]>([]);
  const [cid, setCid] = useState("");
  const [data, setData] = useState<{ appraisals: any[]; staff: any[] }>({ appraisals: [], staff: [] });
  const [nc, setNc] = useState<any>(null);
  const [f, setF] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadCycles = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/appraisal?cycles=1", { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(d.message || "Load hoyni");
    setCycles(d.cycles || []); setCrit(d.criteria || []);
    setCid((cur) => cur || d.cycles?.[0]?.id || "");
  }, []);
  const loadData = useCallback(async () => {
    if (!cid) return;
    const r = await fetch("/api/diagnostic/hr/appraisal?cycleId=" + cid, { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setData({ appraisals: d.appraisals || [], staff: d.staff || [] });
  }, [cid]);
  useEffect(() => { if (user) loadCycles(); }, [user, loadCycles]);
  useEffect(() => { loadData(); }, [loadData]);

  async function post(body: any) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/appraisal", { ...J, method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg(j.message || "Hoyni"); return false; }
    return j;
  }
  async function makeCycle() {
    const j = await post({ action: "CYCLE", ...nc });
    if (j) { setNc(null); await loadCycles(); if (j.id) setCid(j.id); }
  }
  function open(s: any) {
    const ap = data.appraisals.find((x) => x.staffId === s.id);
    setF({
      staffId: s.id, name: s.name, status: ap?.status || "NEW",
      ratings: ap?.ratings || {}, strengths: ap?.strengths || "", improvements: ap?.improvements || "", goals: ap?.goals || "",
      recommendation: ap?.recommendation || "NONE", incrementPct: ap?.incrementPct != null ? String(ap.incrementPct) : "",
      staffComment: ap?.staffComment || "",
    });
  }
  async function save(submit: boolean) {
    const body: any = { action: "SAVE", cycleId: cid, staffId: f.staffId, ratings: f.ratings, strengths: f.strengths, improvements: f.improvements, goals: f.goals, recommendation: f.recommendation, submit };
    if (f.incrementPct !== "") body.incrementPct = Number(f.incrementPct);
    const j = await post(body);
    if (j) { setF(null); loadData(); }
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  const cyc = cycles.find((x) => x.id === cid);
  const avg = f ? (() => { const v = Object.values(f.ratings).map(Number); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : "-"; })() : "-";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Appraisal" sub="Periodic performance review" icon={Star}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
        {isOwner && <button className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30" onClick={() => setNc({ name: "", startDate: "", endDate: "" })}>New cycle</button>}
      </PageHead>
      {msg && <div className={CARD + " text-sm text-rose-600"}>{msg}</div>}

      {nc && (
        <div className={CARD + " space-y-2"}>
          <input className={ui.field} placeholder="Cycle name (e.g. Jan-Jun 2027)" value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <input className={ui.field} type="date" value={nc.startDate} onChange={(e) => setNc({ ...nc, startDate: e.target.value })} />
            <input className={ui.field} type="date" value={nc.endDate} onChange={(e) => setNc({ ...nc, endDate: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button disabled={busy || !nc.name || !nc.startDate || !nc.endDate} className={ui.btn} onClick={makeCycle}>Create</button>
            <button className={ui.btnGhost} onClick={() => setNc(null)}>Cancel</button>
          </div>
        </div>
      )}

      {cycles.length === 0 ? <div className={CARD + " text-sm text-slate-500"}>No cycles{isOwner ? ". New cycle banan." : "."}</div> : (
        <div className="flex items-center gap-2">
          <select className={ui.field} value={cid} onChange={(e) => { setCid(e.target.value); setF(null); }}>
            {cycles.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.status})</option>)}
          </select>
          {isOwner && cyc && <button className={ui.btnGhost + " whitespace-nowrap"} onClick={async () => { if (await post({ action: cyc.status === "OPEN" ? "CLOSE" : "REOPEN", id: cyc.id })) loadCycles(); }}>{cyc.status === "OPEN" ? "Close" : "Reopen"}</button>}
        </div>
      )}

      {f ? (
        <div className={CARD + " space-y-3"}>
          <div className="flex justify-between items-center"><div className="font-black">{f.name}</div><div className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">Score: <b>{avg}</b>/5</div></div>
          {crit.map((k) => (
            <div key={k}>
              <div className="text-sm font-semibold mb-1">{k}</div>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setF({ ...f, ratings: { ...f.ratings, [k]: n } })} className={"h-9 w-9 rounded-xl border text-sm font-bold " + (f.ratings[k] === n ? "bg-gradient-to-r from-[#0a2a78] to-[#1383c9] text-white border-transparent" : "border-slate-200 bg-white text-slate-600")}>{n}</button>
                ))}
              </div>
            </div>
          ))}
          <textarea className={ui.field} rows={2} placeholder="Strengths" value={f.strengths} onChange={(e) => setF({ ...f, strengths: e.target.value })} />
          <textarea className={ui.field} rows={2} placeholder="Improvement areas" value={f.improvements} onChange={(e) => setF({ ...f, improvements: e.target.value })} />
          <textarea className={ui.field} rows={2} placeholder="Goals (porer period)" value={f.goals} onChange={(e) => setF({ ...f, goals: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <select className={ui.field} value={f.recommendation} onChange={(e) => setF({ ...f, recommendation: e.target.value })}>{RECS.map((r) => <option key={r}>{r}</option>)}</select>
            <input className={ui.field} type="number" min={0} max={100} placeholder="Increment %" value={f.incrementPct} onChange={(e) => setF({ ...f, incrementPct: e.target.value })} />
          </div>
          {f.staffComment && <div className="rounded-2xl bg-slate-50 p-3 text-sm">Staff comment: {f.staffComment}</div>}
          <div className="flex gap-2">
            <button disabled={busy} className={ui.btnGhost} onClick={() => save(false)}>Draft save</button>
            <button disabled={busy} className={ui.btn} onClick={() => save(true)}>Submit</button>
            <button className={ui.btnGhost} onClick={() => setF(null)}>Cancel</button>
          </div>
          <div className="text-xs text-slate-400">Submit korle staff My HR-e dekhte ar acknowledge korte parbe (recommendation/increment staff dekhbe na).</div>
        </div>
      ) : (
        <div className="space-y-2">
          {cid && data.staff.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No staff</div>}
          {data.staff.map((s) => {
            const ap = data.appraisals.find((x) => x.staffId === s.id);
            return (
              <button key={s.id} onClick={() => open(s)} disabled={cyc?.status !== "OPEN" && !ap} className={CARD + " w-full text-left flex items-center justify-between gap-3 !p-4"}>
                <div><div className="font-black text-sm">{s.name}</div>{ap?.score != null && <div className="text-xs text-slate-500">Score {Number(ap.score).toFixed(2)}/5</div>}</div>
                <span className={"text-[11px] px-2.5 py-1 rounded-full font-bold " + (ST[ap?.status] || "bg-amber-50 text-amber-700")}>{ap?.status || "PENDING"}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
