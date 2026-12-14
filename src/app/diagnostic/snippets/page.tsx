"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Zap, Search, Pencil, Trash2, RotateCcw, Library, Loader2, FileText, CheckCircle2, EyeOff } from "lucide-react";

const MODS = ["ANY", "USG", "ECHO", "CT", "MRI", "XRAY", "MAMMO", "OTHER"];
const empty = { id: "", code: "", title: "", modality: "USG", category: "", body: "" };

export default function SnippetsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState<any>(empty);
  const [q, setQ] = useState("");
  const [mod, setMod] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const r = await fetch("/api/diagnostic/snippets?all=1");
    const j = await r.json().catch(() => ({}));
    setRows(j.rows || []);
  }
  useEffect(() => { load(); }, []);

  async function save() {
    setMsg("");
    const body = { code: f.code, title: f.title, modality: f.modality, category: f.category || null, body: f.body };
    const r = await fetch("/api/diagnostic/snippets" + (f.id ? `?id=${f.id}` : ""), {
      method: f.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setMsg("✅ Saved"); setF(empty); load();
  }
  async function del(id: string) {
    if (!confirm("Delete this snippet?")) return;
    await fetch(`/api/diagnostic/snippets?id=${id}`, { method: "DELETE" }); load();
  }
  async function restore(id: string) {
    await fetch(`/api/diagnostic/snippets?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: true }) }); load();
  }
  async function seed() {
    const r = await fetch("/api/diagnostic/snippets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seed: true }) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? `✅ ${j.added} starter snippet(s) added` : "❌ " + (j.message || "Error")); load();
  }

  const list = rows.filter((s) => (!mod || s.modality === mod) && (!q || (s.code + " " + s.title + " " + s.body).toLowerCase().includes(q.toLowerCase())));

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;

  const activeN = rows.filter((s) => s.isActive).length;
  const tiles = [
    { l: "Snippets", v: rows.length, ic: FileText, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: activeN, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Deleted", v: rows.length - activeN, ic: EyeOff, c: "from-rose-400 to-pink-500", bg: "from-rose-50 to-white" },
  ];
  const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Zap size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Report Snippets (F3 shortcuts)</h1>
          <p className="mt-1 max-w-xl text-sm text-blue-100">Lab report-e <b>;code</b> + Space, F3 ba chip tap korle puro paragraph boshe. [__] = fill-in field.</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex flex-col items-start gap-2 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[22px] font-black leading-tight text-slate-900 min-[900px]:text-[26px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      <div className={CARD + " space-y-3"}>
        <div className="text-[17px] font-black text-slate-900">{f.id ? "Edit snippet" : "New snippet"}</div>
        <div className="grid gap-3 min-[900px]:grid-cols-4">
          <input className={ui.field} placeholder="Code (liv)" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} />
          <input className={ui.field + " min-[900px]:col-span-2"} placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <select className={ui.field} value={f.modality} onChange={(e) => setF({ ...f, modality: e.target.value })}>{MODS.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <input className={ui.field} placeholder="Category (ORGAN / ABN / IMP)" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} />
        <textarea className={ui.area} rows={4} placeholder="Paragraph... [__] for a fill-in field, {{date}} {{age}}" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <div className="flex flex-wrap gap-2">
          <button onClick={save} className={ui.btn + " flex-1"}>{f.id ? "Update" : "Add snippet"}</button>
          {f.id && <button onClick={() => setF(empty)} className={ui.btnGhost}>Cancel</button>}
          <button onClick={seed} className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500 px-4 text-sm font-bold text-teal-700 hover:bg-teal-50"><Library size={15} /> Starter library load</button>
        </div>
        {msg && <div className="text-sm font-semibold">{msg}</div>}
      </div>

      <div className={CARD + " space-y-3"}>
        <div className="flex flex-col gap-2 min-[900px]:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className={ui.field + " pl-10"} placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className={ui.field + " min-[900px]:max-w-[160px]"} value={mod} onChange={(e) => setMod(e.target.value)}><option value="">All</option>{MODS.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <div className="text-xs font-semibold text-slate-500">{list.length} ta snippet</div>
        <div className="space-y-2">
          {list.map((s) => (
            <div key={s.id} className={"rounded-2xl border p-3 text-sm " + (s.isActive ? "border-slate-200" : "border-rose-200 bg-rose-50 opacity-70")}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700">{s.code}</span>
                <b className="min-w-0 flex-1">{s.title}</b>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{s.modality}</span>
                <button onClick={() => { setF({ ...s, category: s.category || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="inline-flex items-center gap-1 text-xs font-bold text-blue-600"><Pencil size={12} /> Edit</button>
                {s.isActive
                  ? <button onClick={() => del(s.id)} className="inline-flex items-center gap-1 text-xs font-bold text-rose-600"><Trash2 size={12} /> Delete</button>
                  : <button onClick={() => restore(s.id)} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600"><RotateCcw size={12} /> Restore</button>}
              </div>
              <div className="mt-1.5 text-xs text-slate-600">{s.body}</div>
            </div>
          ))}
          {list.length === 0 && <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">No snippets</div>}
        </div>
      </div>
    </div>
  );
}
