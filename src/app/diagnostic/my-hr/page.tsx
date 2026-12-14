"use client";
import { useEffect, useState, useCallback } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { fileSrc } from "@/lib/diagnostic/fileUrl";
import { Loader2, BadgeCheck, Check, ListChecks, Laptop, GraduationCap, Star } from "lucide-react";
import { CARD, PageHead, Tiles } from "@/components/diagnostic/dashboard/PageKit";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const get = (u: string) => fetch(u, { credentials: "include" }).then((r) => r.json()).catch(() => ({}));

export default function MyHrPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF", "DIAGNOSTIC_OWNER"]);
  const [assets, setAssets] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [trs, setTrs] = useState<any[]>([]);
  const [aps, setAps] = useState<any[]>([]);
  const [cm, setCm] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [a, o, t, p] = await Promise.all([
      get("/api/diagnostic/hr/assets?mine=1"), get("/api/diagnostic/hr/onboarding?mine=1"),
      get("/api/diagnostic/hr/training?mine=1"), get("/api/diagnostic/hr/appraisal?mine=1"),
    ]);
    setAssets((a.assignments || []).filter((x: any) => !x.returnedAt));
    setItems(o.items || []); setTrs(t.trainings || []); setAps(p.appraisals || []);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function tick(x: any) {
    await fetch("/api/diagnostic/hr/onboarding/" + x.id, { ...J, method: "PATCH", body: JSON.stringify({ done: !x.done }) });
    load();
  }
  async function ack(id: string) {
    setMsg("");
    const r = await fetch("/api/diagnostic/hr/appraisal", { ...J, method: "POST", body: JSON.stringify({ action: "ACK", id, comment: cm[id] || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.message || "Hoyni");
    load();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  const open = items.filter((x) => !x.done).length;
  const waiting = aps.filter((x) => x.status === "SUBMITTED").length;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="My HR" sub="My assets, checklist, training and appraisal" icon={BadgeCheck} />
      {msg && <div className={CARD + " !p-3 text-sm font-semibold text-rose-600"}>{msg}</div>}

      {aps.filter((x) => x.status === "SUBMITTED").length > 0 && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">Your appraisal is awaiting your acknowledgement</div>}

      <Tiles items={[
        { l: "Checklist baki", v: open, ic: ListChecks, tone: open > 0 ? "amber" : "green" },
        { l: "Assets", v: assets.length, ic: Laptop, tone: "blue" },
        { l: "Training", v: trs.length, ic: GraduationCap, tone: "violet" },
        { l: "Appraisal", v: aps.length, ic: Star, tone: waiting > 0 ? "rose" : "slate" },
      ]} />

      <div className={CARD + " space-y-3"}>
        <div className="font-black text-slate-900">Amar checklist {items.length > 0 && <span className="text-xs font-bold text-slate-400">({open} baki)</span>}</div>
        {items.length === 0 && <div className="text-sm text-slate-500">No items</div>}
        {items.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
            <button onClick={() => tick(x)} className={"flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 " + (x.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white")}>{x.done && <Check size={14} />}</button>
            <div className="min-w-0">
              <div className={"text-sm font-semibold " + (x.done ? "text-slate-400 line-through" : "text-slate-900")}>{x.title}</div>
              <div className="text-xs text-slate-400">{x.dueDate ? "due " + x.dueDate : ""}{!x.done && x.dueDate && x.dueDate < today() ? " · OVERDUE" : ""}</div>
            </div>
          </div>
        ))}
      </div>

      <div className={CARD + " space-y-2"}>
        <div className="font-black text-slate-900">What I have</div>
        {assets.length === 0 && <div className="text-sm text-slate-500">No assets</div>}
        {assets.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 text-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700"><Laptop size={16} /></span>
            <div className="min-w-0"><div className="font-semibold text-slate-900">{x.asset?.name}</div><div className="text-xs text-slate-400">{x.asset?.code} · {x.assignedAt} theke</div></div>
          </div>
        ))}
      </div>

      <div className={CARD + " space-y-2"}>
        <div className="font-black text-slate-900">Training &amp; certificate</div>
        {trs.length === 0 && <div className="text-sm text-slate-500">No records</div>}
        {trs.map((t) => (
          <div key={t.id} className="rounded-2xl bg-slate-50 p-3 text-sm">
            <span className="font-semibold text-slate-900">{t.title}</span> <span className="text-xs text-slate-400">{t.date}{t.expiresOn ? " · expiry " + t.expiresOn : ""}</span>
            {t.certificateUrl && <a className="ml-2 text-xs font-bold text-blue-700 underline" href={fileSrc(t.certificateUrl)} target="_blank" rel="noreferrer">Certificate</a>}
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="px-1 font-black text-slate-900">Appraisal</div>
        {aps.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No appraisals yet</div>}
        {aps.map((x) => (
          <div key={x.id} className={CARD + " space-y-2"}>
            <div className="flex items-center justify-between gap-2"><div className="font-bold text-slate-900">{x.cycle?.name}</div><div className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700">Score <b>{x.score != null ? Number(x.score).toFixed(2) : "-"}</b>/5</div></div>
            {x.strengths && <div className="text-sm"><b>Strengths:</b> {x.strengths}</div>}
            {x.improvements && <div className="text-sm"><b>Improve:</b> {x.improvements}</div>}
            {x.goals && <div className="text-sm"><b>Goals:</b> {x.goals}</div>}
            {x.status === "SUBMITTED" ? (
              <>
                <input className={ui.field} placeholder="Apnar comment (optional)" value={cm[x.id] || ""} onChange={(e) => setCm({ ...cm, [x.id]: e.target.value })} />
                <button className={ui.btn} onClick={() => ack(x.id)}>Acknowledge</button>
              </>
            ) : <div className="text-xs font-semibold text-emerald-700">Acknowledged{x.staffComment ? ": " + x.staffComment : ""}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
