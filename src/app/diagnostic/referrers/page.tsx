"use client";

import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import HistoryPanel from "@/components/diagnostic/HistoryPanel";
import { Plus, X, Pencil, History, Stethoscope, Briefcase, Search, Users, CheckCircle2, Percent, Loader2 } from "lucide-react";

type R = {
  id: string; name: string; type: string; phone: string | null; degree: string | null; specialty: string | null;
  notes?: string | null; commissionMode?: string; commissionValue?: string; isActive: boolean;
};

const EMPTY: Record<string, any> = {
  type: "DOCTOR", name: "", phone: "", degree: "", specialty: "", notes: "",
  commissionMode: "TEST_DEFAULT", commissionValue: "0", isActive: true, reason: "",
};

const ruleText = (r: R) =>
  r.commissionMode === undefined ? ""
  : r.commissionMode === "PERCENT" ? `${Number(r.commissionValue)}% of bill`
  : r.commissionMode === "FIXED" ? `৳${Number(r.commissionValue)} per order`
  : "Test default commission";

export default function Referrers() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [rows, setRows] = useState<R[]>([]);
  const [tab, setTab] = useState("DOCTOR");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>(EMPTY);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [hist, setHist] = useState<R | null>(null);
  const PAGE = 24;
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [fetching, setFetching] = useState(true);
  useEffect(() => { const t = setTimeout(() => { setDq(q.trim()); setPage(1); }, 250); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    setFetching(true);
    try {
      const r = await fetch(`/api/diagnostic/referrers?all=1&type=${tab}&limit=${PAGE}&page=${page}&q=${encodeURIComponent(dq)}`, { credentials: "include" });
      const d = await r.json();
      if (d.success) { setRows(d.referrers); setTotal(d.total || 0); }
    } catch {}
    setFetching(false);
  }, [tab, dq, page]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const openNew = () => { setEditId(null); setForm({ ...EMPTY, type: tab }); setMsg(""); setOpen(true); };
  const openEdit = (r: R) => {
    setEditId(r.id);
    setForm({
      type: r.type, name: r.name, phone: r.phone || "", degree: r.degree || "", designation: (r as any).designation || "", specialty: r.specialty || "",
      notes: r.notes || "", commissionMode: r.commissionMode || "TEST_DEFAULT",
      commissionValue: String(Number(r.commissionValue || 0)), isActive: r.isActive, reason: "",
    });
    setMsg(""); setOpen(true);
  };
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setMsg("");
    const body = { ...form, commissionValue: Number(form.commissionValue || 0) };
    const res = await fetch(editId ? `/api/diagnostic/referrers/${editId}` : "/api/diagnostic/referrers", {
      method: editId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify(body),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) { setOpen(false); load(); } else setMsg(d.message || "Failed");
  };

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const list = rows.filter((r) => r.type === tab);
  const activeOnPage = list.filter((r) => r.isActive).length;
  const withRule = list.filter((r) => r.commissionMode && r.commissionMode !== "TEST_DEFAULT").length;

  const tiles = [
    { l: tab === "DOCTOR" ? "Doctors" : tab === "AGENT" ? "Agents" : "PC / Collection", v: total, ic: Users, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active (this page)", v: activeOnPage, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Custom rule (this page)", v: withRule, ic: Percent, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white" },
  ];
  const CARD = "rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Stethoscope size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative min-w-0">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Doctors &amp; Agents</h1>
          <p className="mt-1 text-sm text-blue-100">Commission rules are set here. Every edit is saved in history.</p>
        </div>
        <button onClick={openNew} className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50">
          <Plus size={16} /> Add
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex flex-col items-start gap-2 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[22px] font-black leading-tight text-slate-900 min-[900px]:text-[26px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {[["DOCTOR", "Doctors"], ["AGENT", "Agents"], ["PC", "PC / Collection"]].map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); setPage(1); }}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${tab === k ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            {l}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm focus-within:border-blue-500">
        <Search size={16} className="text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, phone, degree or specialty..." className="w-full bg-transparent text-sm outline-none" />
        {q && <button type="button" onClick={() => setQ("")} className="text-slate-400"><X size={14} /></button>}
      </div>
      <p className="text-xs font-semibold text-slate-500">{fetching ? "Loading..." : `${total} jon`}</p>
      {fetching && rows.length === 0 && (
        <div className="grid gap-3 min-[900px]:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-slate-100" />)}
        </div>
      )}
      {list.length === 0 && !fetching && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No entries.</div>}

      <div className="grid gap-3 min-[900px]:grid-cols-2 min-[1200px]:grid-cols-3">
        {list.map((r) => (
          <div key={r.id} className={CARD + (r.isActive ? "" : " opacity-60")}>
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25">
                {r.type === "DOCTOR" ? <Stethoscope size={18} /> : <Briefcase size={18} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-slate-900">{doctorLabel(r)}</p>
                <p className="truncate text-xs text-slate-500">{[r.specialty].filter(Boolean).join(" • ") || r.type}{r.phone ? ` • ${r.phone}` : ""}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ruleText(r) && <span className={ui.pill + " bg-blue-50 text-blue-700"}>{ruleText(r)}</span>}
                  <span className={ui.pill + (r.isActive ? " bg-emerald-50 text-emerald-700" : " bg-slate-100 text-slate-500")}>{r.isActive ? "ACTIVE" : "INACTIVE"}</span>
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-bold">
              <button onClick={() => setHist(r)} className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-slate-700 hover:bg-slate-200"><History size={13} /> History</button>
              {isOwner && <button onClick={() => openEdit(r)} className="flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-blue-700 hover:bg-blue-100"><Pencil size={13} /> Edit</button>}
            </div>
          </div>
        ))}
      </div>

      {total > PAGE && (
        <div className="flex items-center justify-between gap-2">
          <button disabled={page <= 1 || fetching} onClick={() => setPage((p) => p - 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-40">Prev</button>
          <span className="text-xs font-semibold text-slate-500">Page {page} / {Math.max(1, Math.ceil(total / PAGE))}</span>
          <button disabled={page >= Math.ceil(total / PAGE) || fetching} onClick={() => setPage((p) => p + 1)} className="rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Next</button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setOpen(false)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl [color-scheme:light]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black">{editId ? "Edit" : "Add"} {form.type === "DOCTOR" ? "Doctor" : form.type === "AGENT" ? "Agent" : "PC"}</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            {msg && <p className="rounded-xl bg-red-50 p-2 text-sm text-red-600">{msg}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div><label className={ui.label}>Type</label>
                <select className={ui.field} value={form.type} onChange={(e) => set("type", e.target.value)}>
                  <option value="DOCTOR">Doctor</option><option value="AGENT">Agent</option><option value="PC">PC / Collection</option>
                </select></div>
              <div><label className={ui.label}>Phone</label><input className={ui.field} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
            </div>
            <div><label className={ui.label}>Naam *</label><input required className={ui.field} value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
            {form.type === "DOCTOR" && (
              <div className="grid grid-cols-2 gap-3">
                <div><label className={ui.label}>Designation</label><input className={ui.field} list="desig-list" value={(form as any).designation || ""} onChange={(e) => (set as any)("designation", e.target.value)} placeholder="e.g. Asst. Prof." /><datalist id="desig-list">{["Prof.", "Assoc. Prof.", "Asst. Prof.", "Consultant", "Registrar", "Medical Officer"].map((x) => <option key={x} value={x} />)}</datalist></div>
                <div><label className={ui.label}>Degree</label><input className={ui.field} value={form.degree} onChange={(e) => set("degree", e.target.value)} placeholder="MBBS, FCPS" /></div>
                <div><label className={ui.label}>Specialty</label><input className={ui.field} value={form.specialty} onChange={(e) => set("specialty", e.target.value)} /></div>
              </div>
            )}
            <div className="rounded-2xl bg-blue-50/60 p-3">
              <p className="mb-2 text-xs font-black text-blue-800">Commission rule</p>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={ui.label}>Dhoron</label>
                  <select className={ui.field} value={form.commissionMode} onChange={(e) => set("commissionMode", e.target.value)}>
                    <option value="TEST_DEFAULT">Test default commission</option>
                    <option value="PERCENT">% of bill</option>
                    <option value="FIXED">Fixed per order</option>
                  </select></div>
                <div><label className={ui.label}>Value</label>
                  <input type="number" min="0" disabled={form.commissionMode === "TEST_DEFAULT"} className={ui.field} value={form.commissionValue} onChange={(e) => set("commissionValue", e.target.value)} /></div>
              </div>
            </div>
            <div><label className={ui.label}>Notes (internal)</label><input className={ui.field} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></div>
            {editId && (
              <>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active</label>
                <div><label className={ui.label}>Reason for edit</label><input className={ui.field} value={form.reason} onChange={(e) => set("reason", e.target.value)} /></div>
              </>
            )}
            <button disabled={saving} className={ui.btn + " w-full"}>{saving ? "Saving..." : "Save"}</button>
          </form>
        </div>
      )}

      {hist && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setHist(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-black">History: {hist.name}</h2>
              <button onClick={() => setHist(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <HistoryPanel entity="REFERRER" entityId={hist.id} />
          </div>
        </div>
      )}
    </div>
  );
}
