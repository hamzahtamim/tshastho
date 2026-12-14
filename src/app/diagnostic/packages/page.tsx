"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Loader2, Package, Plus, Trash2, Pencil, X, Search, CheckCircle2, CircleSlash, FlaskConical, BadgePercent } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const empty = { id: "", name: "", description: "", price: "", isActive: true, testIds: [] as string[] };

export default function PackagesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [pkgs, setPkgs] = useState<any[]>([]);
  const [tests, setTests] = useState<any[]>([]);
  const [f, setF] = useState<any>(null);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([
      fetch("/api/diagnostic/packages", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/diagnostic/tests", { credentials: "include" }).then((r) => r.json()),
    ]);
    if (a.success) setPkgs(a.packages);
    if (b.success) setTests(b.tests.filter((t: any) => t.isActive));
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const byId = useMemo(() => Object.fromEntries(tests.map((t) => [t.id, t])), [tests]);
  const listSum = (f?.testIds || []).reduce((a: number, id: string) => a + Number(byId[id]?.price || 0), 0);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return tests.slice(0, 15);
    return tests.filter((t) => t.name.toLowerCase().includes(s) || t.code.toLowerCase().includes(s)).slice(0, 20);
  }, [q, tests]);

  async function save() {
    setBusy(true); setMsg("");
    const body = { name: f.name, description: f.description, price: Number(f.price || 0), isActive: f.isActive, testIds: f.testIds };
    const r = await fetch(f.id ? "/api/diagnostic/packages/" + f.id : "/api/diagnostic/packages", { ...J, method: f.id ? "PATCH" : "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Save hoyni");
    setF(null); setQ(""); load();
  }
  async function toggle(p: any) {
    await fetch("/api/diagnostic/packages/" + p.id, { ...J, method: "PATCH", body: JSON.stringify({ isActive: !p.isActive }) });
    load();
  }
  async function del(p: any) {
    if (!confirm(p.name + " package delete korben?")) return;
    await fetch("/api/diagnostic/packages/" + p.id, { ...J, method: "DELETE" });
    load();
  }
  const edit = (p: any) => setF({ id: p.id, name: p.name, description: p.description || "", price: String(Number(p.price)), isActive: p.isActive, testIds: p.items.map((i: any) => i.testId) });

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  const active = pkgs.filter((p) => p.isActive).length;
  const tiles = [
    { l: "Packages", v: pkgs.length, ic: Package, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: active, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Inactive", v: pkgs.length - active, ic: CircleSlash, c: "from-slate-400 to-slate-500", bg: "from-slate-50 to-white" },
  ];
  const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Package size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[30px] font-black tracking-tight">Packages</h1>
          <p className="mt-1 text-sm text-blue-100">Kichu test mile ekta package, ekta nirdishto dam</p>
        </div>
        <button className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50" onClick={() => { setF({ ...empty }); setMsg(""); }}>
          <Plus size={16} /> New
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex items-center gap-2.5 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div><p className="text-[12px] font-bold text-slate-600">{t.l}</p><p className="text-[22px] font-black leading-tight text-slate-900 min-[900px]:text-[26px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      {f && (
        <div className={CARD}>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-[17px] font-black text-slate-900"><Package size={19} className="text-blue-600" />{f.id ? "Edit package" : "New package"}</div>
            <button onClick={() => setF(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
          </div>
          <div className="grid gap-5 min-[900px]:grid-cols-2">
            <div className="space-y-3">
              <input className={ui.field} placeholder="Package name (e.g. Full Body Checkup)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <input className={ui.field} placeholder="Description (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
              <input className={ui.field} type="number" min="0" placeholder="Package price" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Active</label>

              <div>
                <p className="mb-1.5 text-xs font-bold text-slate-700">Selected tests ({f.testIds.length})</p>
                <div className="flex min-h-[40px] flex-wrap gap-1.5 rounded-2xl bg-slate-50 p-2">
                  {f.testIds.length === 0 && <span className="px-1 py-1 text-xs text-slate-400">No test selected yet</span>}
                  {f.testIds.map((id: string) => (
                    <button key={id} className={ui.pill + " bg-blue-50 text-blue-700"} onClick={() => setF({ ...f, testIds: f.testIds.filter((x: string) => x !== id) })}>
                      {byId[id]?.name || id} <X size={10} className="inline" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl bg-gradient-to-r from-blue-50 to-teal-50 p-3 text-sm text-slate-600">
                {f.testIds.length} ta test · List price <b className="text-slate-900">{money(listSum)}</b>
                {Number(f.price) > 0 && listSum > 0 && <> · Customer save <b className="text-emerald-600">{money(Math.max(0, listSum - Number(f.price)))}</b></>}
              </div>
              {msg && <div className="text-sm font-semibold text-rose-600">{msg}</div>}
              <button disabled={busy || f.name.trim().length < 2 || !f.testIds.length || f.price === ""} className={ui.btn + " w-full"} onClick={save}>
                {busy ? "Saving..." : "Save package"}
              </button>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input className={ui.field + " pl-10"} placeholder="Search tests (name/code)..." value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-auto rounded-2xl border border-slate-200">
                {filtered.map((t) => (
                  <button key={t.id} disabled={f.testIds.includes(t.id)} className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition hover:bg-blue-50/50 disabled:opacity-40"
                    onClick={() => setF({ ...f, testIds: [...f.testIds, t.id] })}>
                    <span className="font-semibold text-slate-800">{t.name} <span className="text-xs font-normal text-slate-400">{t.code}</span></span><span className="font-black text-slate-900">{money(Number(t.price))}</span>
                  </button>
                ))}
                {filtered.length === 0 && <div className="p-4 text-center text-sm text-slate-400">No tests found</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {pkgs.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No packages yet</div>}
      <div className="grid gap-4 min-[900px]:grid-cols-2 min-[1200px]:grid-cols-3">
        {pkgs.map((p) => {
          const sum = p.items.reduce((a: number, i: any) => a + Number(i.test?.price || 0), 0);
          const save = Math.max(0, sum - Number(p.price));
          return (
            <div key={p.id} className={CARD + " flex flex-col " + (p.isActive ? "" : "opacity-60")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white"><Package size={18} /></span><div className="truncate font-black text-slate-900">{p.name}</div></div>
                  {p.description && <div className="mt-1.5 text-xs text-slate-500">{p.description}</div>}
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-lg font-black text-blue-700">{money(Number(p.price))}</div>
                  <div className="text-[11px] text-slate-400 line-through">{money(sum)}</div>
                </div>
              </div>
              <div className="mt-3 flex items-start gap-1.5 text-xs text-slate-600"><FlaskConical size={13} className="mt-0.5 shrink-0 text-slate-400" />{p.items.map((i: any) => i.test?.name).join(", ")}</div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-bold">
                <span className={`rounded-full px-2.5 py-1 ${p.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{p.isActive ? "ACTIVE" : "INACTIVE"}</span>
                {save > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700"><BadgePercent size={12} />Save {money(save)}</span>}
              </div>
              <div className="mt-auto flex flex-wrap gap-2 pt-3">
                <button className={ui.btnGhost} onClick={() => edit(p)}><Pencil size={13} className="inline mr-1" />Edit</button>
                <button className={ui.btnGhost} onClick={() => toggle(p)}>{p.isActive ? "Deactivate" : "Activate"}</button>
                <button className={ui.btnGhost} onClick={() => del(p)}><Trash2 size={13} className="inline mr-1" />Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
