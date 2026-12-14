"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Inbox, ListChecks, CheckCircle2, AlertTriangle } from "lucide-react";

export default function AnalyzerInboxPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [status, setStatus] = useState("RECEIVED");
  const [rows, setRows] = useState<any[]>([]);
  const load = useCallback(async () => {
    const j = await fetch(`/api/diagnostic/analyzers/inbox?status=${status}`).then((r) => r.json()).catch(() => ({}));
    if (j.success) setRows(j.rows);
  }, [status]);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return null;
  const act = async (id: string, action: string) => {
    await fetch(`/api/diagnostic/analyzers/inbox?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    load();
  };
  const matched = rows.filter((m) => m.order).length;
  const results = rows.reduce((s, m) => s + (m.results?.length || 0), 0);
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHead title="Analyzer Result Inbox" sub="Machine theke asha result — order-er sathe mil dekhe nin" icon={Inbox}>
        <div className="flex flex-wrap gap-1.5">
          {["RECEIVED", "IGNORED", "ERROR", "ALL"].map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-4 py-2 text-xs font-bold ${status === s ? "bg-white text-[#0a2a78] shadow-lg" : "bg-white/15 text-white hover:bg-white/25"}`}>{s}</button>
          ))}
        </div>
      </PageHead>

      <Tiles items={[
        { l: "Dekhano sample", v: rows.length, ic: ListChecks, tone: "blue" },
        { l: "Order mile geche", v: matched, ic: CheckCircle2, tone: "green" },
        { l: "Order pai ni", v: rows.length - matched, ic: AlertTriangle, tone: "amber" },
      ]} />

      {rows.length === 0 && <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Inbox faka</div>}
      {rows.map((m) => (
        <div key={m.id} className={CARD + " !p-4"}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold">Sample: {m.sampleId || "—"} {m.order ? <span className="text-teal-700">→ #{m.order.orderNo} {m.order.patient}</span> : <span className="text-rose-600">(order not found)</span>}</div>
              <div className="text-xs text-slate-500">{m.analyzer} · {new Date(m.receivedAt).toLocaleString("en-GB")} · {m.status}{m.error ? ` · ${m.error}` : ""}</div>
            </div>
            <div className="flex gap-2 text-xs">
              {m.status === "RECEIVED" && <button onClick={() => act(m.id, "IGNORE")} className="rounded-full bg-slate-100 px-4 py-1.5 font-bold text-slate-700 hover:bg-slate-200">Ignore</button>}
              {m.status === "IGNORED" && <button onClick={() => act(m.id, "RESTORE")} className="rounded-full bg-slate-100 px-4 py-1.5 font-bold text-slate-700 hover:bg-slate-200">Restore</button>}
            </div>
          </div>
          <div className="mt-2 grid gap-1 md:grid-cols-2">
            {m.results.map((r: any, i: number) => (
              <div key={i} className="flex justify-between gap-2 rounded-xl bg-slate-50 px-3 py-1.5 text-xs">
                <span>{r.code}{r.rowName ? <span className="text-teal-700"> → {r.rowName}</span> : <span className="text-amber-600"> (unmapped)</span>}</span>
                <b>{r.value} {r.unit || ""} {r.flag || ""}</b>
              </div>
            ))}
          </div>
        </div>
      ))}
      {results > 0 && <p className="text-center text-[11px] text-slate-400">Mot {results} ta result line</p>}
    </div>
  );
}
