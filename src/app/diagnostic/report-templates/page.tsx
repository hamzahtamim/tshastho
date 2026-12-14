"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ClipboardList, Plus, Sparkles, CheckCircle2, PowerOff, Pencil, ChevronUp, ChevronDown, Trash2, X, Search, Loader2 } from "lucide-react";

const MODS = ["USG", "ECHO", "CT", "MRI", "XRAY", "MAMMO", "OTHER"];
const inp = "w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/20 [color-scheme:light]";
const blank = () => ({ id: "", modality: "USG", name: "", sections: [] as any[], testIds: [] as string[] });
const newSec = () => ({ key: "s" + Math.random().toString(36).slice(2, 7), title: "", normal: "", options: [] as any[], sex: "" });

export default function ReportTemplatesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [t, setT] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [tests, setTests] = useState<any[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => { fetch("/api/diagnostic/tests", { credentials: "include" }).then((r) => r.json()).then((d) => setTests(d.tests || d.rows || d.data || [])).catch(() => {}); }, []);

  async function load() {
    const r = await fetch("/api/diagnostic/report-templates?all=1");
    const j = await r.json().catch(() => ({}));
    setRows(j.rows || []);
  }
  useEffect(() => { load(); }, []);

  const upSec = (i: number, p: any) => setT({ ...t, sections: t.sections.map((s: any, k: number) => (k === i ? { ...s, ...p } : s)) });
  const moveSec = (i: number, d: number) => {
    const a = [...t.sections], j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j], a[i]];
    setT({ ...t, sections: a });
  };
  const delSec = (i: number) => setT({ ...t, sections: t.sections.filter((_: any, k: number) => k !== i) });
  const upOpt = (i: number, j: number, p: any) => upSec(i, { options: t.sections[i].options.map((o: any, k: number) => (k === j ? { ...o, ...p } : o)) });

  async function save() {
    setMsg("");
    const body = {
      modality: t.modality, name: t.name, testIds: t.testIds || [],
      sections: t.sections.map((s: any) => ({ key: s.key, title: s.title, normal: s.normal, options: s.options, ...(s.sex ? { sex: s.sex } : {}) })),
    };
    const r = await fetch("/api/diagnostic/report-templates" + (t.id ? `?id=${t.id}` : ""), { method: t.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setMsg("✅ Saved"); setT(null); load();
  }
  async function seed() {
    const r = await fetch("/api/diagnostic/report-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seed: true }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? `✅ ${j.added} starter template(s) added` : "❌ " + (j.message || "Error")); load();
  }
  async function toggle(x: any) {
    if (x.isActive) await fetch(`/api/diagnostic/report-templates?id=${x.id}`, { method: "DELETE" });
    else await fetch(`/api/diagnostic/report-templates?id=${x.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: true }) });
    load();
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const active = rows.filter((x) => x.isActive).length;

  return (
    <div className="space-y-5">
      <PageHead title="Report Templates" sub="Organ-wise structured template. In the Lab, use 📋 Template to build a report in one click using Normal / option chips." icon={ClipboardList}>
        {!t && (
          <>
            <button onClick={() => setT(blank())} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#0a2a78] shadow-lg"><Plus size={16} /> Notun template</button>
            <button onClick={seed} className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur"><Sparkles size={15} /> Starter load</button>
          </>
        )}
      </PageHead>

      {!t && (
        <Tiles items={[
          { l: "Templates", v: rows.length, ic: ClipboardList, tone: "blue" },
          { l: "Active", v: active, ic: CheckCircle2, tone: "green" },
          { l: "Off", v: rows.length - active, ic: PowerOff, tone: "slate" },
        ]} />
      )}
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}

      {!t && (
        <div className="grid gap-3 min-[900px]:grid-cols-2">
          {rows.length === 0 && <div className={CARD + " text-sm text-slate-500 min-[900px]:col-span-2"}>Kono template nei. “Starter load” diye shuru korte paren.</div>}
          {rows.map((x) => (
            <div key={x.id} className={CARD + " !p-4 flex flex-wrap items-center gap-x-3 gap-y-2 " + (x.isActive ? "" : "!border-rose-200 !bg-rose-50/60 opacity-80")}>
              <span className="shrink-0 rounded-lg bg-teal-50 px-2 py-1 text-[11px] font-black text-teal-700">{x.modality}</span>
              <div className="min-w-0 flex-1 basis-[120px]">
                <b className="block truncate text-slate-900">{x.name}</b>
                <span className="text-xs text-slate-400">{(x.sections || []).length} sections</span>
              </div>
              <button onClick={() => setT({ id: x.id, modality: x.modality, name: x.name, testIds: x.testIds || [], sections: (x.sections || []).map((s: any) => ({ ...s, sex: s.sex || "" })) })} className="inline-flex items-center gap-1 rounded-full border border-blue-200 px-3 py-1.5 text-xs font-bold text-blue-600"><Pencil size={12} /> Edit</button>
              <button onClick={() => toggle(x)} className={"rounded-full px-3 py-1.5 text-xs font-bold " + (x.isActive ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600")}>{x.isActive ? "Off" : "On"}</button>
            </div>
          ))}
        </div>
      )}

      {t && (
        <div className="space-y-4">
          <div className={CARD + " space-y-3"}>
            <div className="grid gap-2 sm:grid-cols-3">
              <select className={inp} value={t.modality} onChange={(e) => setT({ ...t, modality: e.target.value })}>{MODS.map((m) => <option key={m}>{m}</option>)}</select>
              <input className={inp + " sm:col-span-2"} placeholder="Template name" value={t.name} onChange={(e) => setT({ ...t, name: e.target.value })} />
            </div>
            <div className="space-y-2 rounded-2xl border border-teal-200 bg-teal-50/40 p-3">
              <div className="text-xs font-bold text-teal-700">For which tests (this template is shown first when these tests open in Lab)</div>
              <div className="flex flex-wrap gap-1.5">
                {(t.testIds || []).map((id: string) => {
                  const x = tests.find((z: any) => z.id === id);
                  return (
                    <button key={id} onClick={() => setT({ ...t, testIds: t.testIds.filter((k: string) => k !== id) })} className="inline-flex items-center gap-1 rounded-full border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold">{x ? x.name : id.slice(0, 6)} <X size={11} /></button>
                  );
                })}
              </div>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className={inp + " pl-9"} placeholder="Search test..." value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              {q.trim() && (
                <div className="max-h-40 overflow-auto rounded-xl border bg-white">
                  {tests.filter((x: any) => !(t.testIds || []).includes(x.id) && (String(x.name) + " " + String(x.code || "")).toLowerCase().includes(q.toLowerCase())).slice(0, 8).map((x: any) => (
                    <button key={x.id} onClick={() => { setT({ ...t, testIds: [...(t.testIds || []), x.id] }); setQ(""); }} className="block w-full px-3 py-2 text-left text-sm hover:bg-teal-50">{x.name} <span className="text-xs text-slate-400">{x.code}</span></button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {t.sections.map((s: any, i: number) => (
            <div key={s.key} className={CARD + " !p-4 space-y-2"}>
              <div className="flex items-center gap-1.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-black text-white">{i + 1}</span>
                <input className={inp} placeholder="Section (Liver)" value={s.title} onChange={(e) => upSec(i, { title: e.target.value })} />
                <select className={inp + " !w-[92px] shrink-0"} value={s.sex} onChange={(e) => upSec(i, { sex: e.target.value })}><option value="">Sob</option><option value="M">Male</option><option value="F">Female</option></select>
              </div>
              <div className="flex items-center justify-end gap-1">
                <button onClick={() => moveSec(i, -1)} className="rounded-full border border-slate-200 p-1.5 text-slate-600" aria-label="Up"><ChevronUp size={14} /></button>
                <button onClick={() => moveSec(i, 1)} className="rounded-full border border-slate-200 p-1.5 text-slate-600" aria-label="Down"><ChevronDown size={14} /></button>
                <button onClick={() => delSec(i)} className="rounded-full border border-rose-200 p-1.5 text-rose-600" aria-label="Delete"><Trash2 size={14} /></button>
              </div>
              <textarea className={inp} rows={2} placeholder="Normal text ([__] = fill-in)" value={s.normal} onChange={(e) => upSec(i, { normal: e.target.value })} />
              {s.options.map((o: any, j: number) => (
                <div key={j} className="flex gap-1.5">
                  <input className={inp + " !w-[34%] shrink-0"} placeholder="Label" value={o.label} onChange={(e) => upOpt(i, j, { label: e.target.value })} />
                  <input className={inp} placeholder="Option text" value={o.text} onChange={(e) => upOpt(i, j, { text: e.target.value })} />
                  <button onClick={() => upSec(i, { options: s.options.filter((_: any, k: number) => k !== j) })} className="shrink-0 rounded-full px-2 text-rose-600" aria-label="Remove option"><X size={15} /></button>
                </div>
              ))}
              <button onClick={() => upSec(i, { options: [...s.options, { label: "", text: "" }] })} className="inline-flex items-center gap-1 text-xs font-bold text-teal-700"><Plus size={13} /> option</button>
            </div>
          ))}
          <button onClick={() => setT({ ...t, sections: [...t.sections, newSec()] })} className="flex w-full items-center justify-center gap-1.5 rounded-3xl border-2 border-dashed border-teal-400 bg-white/60 py-3 text-sm font-bold text-teal-700"><Plus size={15} /> Section</button>
          <div className="flex gap-2">
            <button onClick={save} className="flex-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] py-3 font-black text-white shadow-lg shadow-blue-500/25">Save</button>
            <button onClick={() => { setT(null); setMsg(""); }} className="rounded-full border border-slate-200 bg-white px-6 font-semibold text-slate-700">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
