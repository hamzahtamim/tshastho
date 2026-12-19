"use client";
import { useT } from "@/i18n/doctor-extra";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2, Pencil, Phone, Building2, Search, Users } from "lucide-react";

const TYPES = ["AGENT", "HOSPITAL", "CLINIC", "DIAGNOSTIC", "OTHER"];
const empty = { name: "", organization: "", agentType: "AGENT", phone: "", address: "", commissionType: "PERCENT", commissionRate: "" };
const card = "bg-white rounded-3xl border border-slate-100 p-4 shadow-sm";
const PAGE = 50;
const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none bg-white";
const lbl = "text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block";
const chip = (on: boolean) => "px-3 py-1.5 rounded-full text-xs font-bold border transition " + (on ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white border-transparent shadow" : "bg-white text-slate-600 border-slate-200");

export default function AgentsPage() {
  const T = useT();
  const router = useRouter();
  const [agents, setAgents] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>(null);
  const [totalDue, setTotalDue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState("");
  const [f, setF] = useState<any>(empty);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [typeF, setTypeF] = useState("ALL");
  const [visible, setVisible] = useState(PAGE);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim().toLowerCase()), 150); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setVisible(PAGE); }, [dq, typeF]);

  const load = async () => {
    try {
      const r = await fetch("/api/doctor/agents", { credentials: "include" });
      const d = await r.json();
      setAgents(d.agents || []); setCounts(d.counts || null); setTotalDue(d.totalDue || 0);
    } catch {}
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditId(""); setF(empty); setMsg(""); setShow(true); };
  const openEdit = (a: any) => {
    setEditId(a.id);
    setF({ name: a.name, organization: a.organization || "", agentType: a.agentType, phone: a.phone || "", address: a.address || "", commissionType: a.commissionType, commissionRate: String(a.commissionRate) });
    setMsg(""); setShow(true);
  };

  const save = async () => {
    if (!f.name.trim()) { setMsg(T("Naam likhun")); return; }
    setSaving(true); setMsg("");
    try {
      const r = await fetch(editId ? "/api/doctor/agents/" + editId : "/api/doctor/agents", {
        method: editId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ ...f, commissionRate: Number(f.commissionRate) || 0 }),
      });
      const d = await r.json();
      if (r.ok) { setShow(false); load(); } else setMsg(d.message || d.error || T("Failed"));
    } catch { setMsg(T("Internet lagbe")); }
    setSaving(false);
  };

  const remove = async (a: any) => {
    const dueNote = a.commissionDue > 0 ? `\nEi agent-er baki commission ৳${a.commissionDue} — remove korleo due visits/earnings-e theke jabe.` : "";
    if (!confirm(a.name + ": " + T("Remove agent?") + dueNote)) return;
    await fetch("/api/doctor/agents/" + a.id, { method: "DELETE", credentials: "include" });
    load();
  };

  const filtered = useMemo(() => agents.filter((a) => (typeF === "ALL" || a.agentType === typeF) && (!dq || (a.name + " " + (a.organization || "") + " " + (a.phone || "") + " " + (a.address || "")).toLowerCase().includes(dq))), [agents, dq, typeF]);
  const stats = useMemo(() => ({ total: counts?.active ?? agents.length, orgs: agents.filter((a) => a.organization).length, percent: agents.filter((a) => a.commissionType === "PERCENT").length }), [agents, counts]);

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-teal-500 text-white px-4 pt-4 pb-5 shadow-lg">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="p-2 bg-white/15 hover:bg-white/25 rounded-xl"><ArrowLeft size={20} /></button>
            <div className="flex-1 min-w-0">
              <h1 className="font-extrabold text-lg leading-tight">{T("Agents & Prothisthan")}</h1>
              <p className="text-xs text-blue-100">{T("Commission agent o prothisthan manage korun")}</p>
            </div>
            <button onClick={openNew} className="flex items-center gap-1.5 bg-white text-blue-700 text-sm font-extrabold px-4 py-2 rounded-xl shadow"><Plus size={16} /> {T("Add")}</button>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[[T("Mot agent") + (counts?.inactive ? ` (+${counts.inactive} inactive)` : ""), stats.total], [T("Prothisthan"), stats.orgs], ["Baki commission", "৳" + Number(totalDue).toLocaleString("en-BD")]].map(([l, v]: any) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-2xl px-3 py-2.5 border border-white/20">
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-100 truncate">{l}</div>
                <div className="text-lg font-extrabold leading-tight">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-3">
        <div className="sticky top-0 z-30 bg-slate-50/95 backdrop-blur py-2 -mt-2 space-y-2">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Naam, prothisthan ba phone diye khujun...")} className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            <button onClick={() => setTypeF("ALL")} className={chip(typeF === "ALL") + " shrink-0"}>{T("Shob")}</button>
            {TYPES.map((t) => (<button key={t} onClick={() => setTypeF(t)} className={chip(typeF === t) + " shrink-0"}>{T("type." + t)}</button>))}
          </div>
        </div>
        {loading && [1, 2, 3].map((i) => (<div key={i} className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm animate-pulse space-y-2"><div className="h-4 bg-slate-200 rounded-full w-1/2" /><div className="h-3 bg-slate-100 rounded-full w-1/3" /></div>))}
        {!loading && agents.length === 0 && (
          <div className={card + " text-center py-10"}>
            <Users size={40} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-500">{T("Ekhono kono agent nei. Upore Add chapun.")}</p>
            <button onClick={openNew} className="mt-3 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 text-white text-sm font-bold shadow">{T("Add")}</button>
          </div>
        )}
        {!loading && agents.length > 0 && filtered.length === 0 && (
          <div className={card + " text-center py-10"}>
            <Search size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-500">{T("Kichu pawa jay ni")}</p>
            <button onClick={() => { setQ(""); setTypeF("ALL"); }} className="mt-3 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold">{T("Filter clear korun")}</button>
          </div>
        )}
        {filtered.slice(0, visible).map((a) => (
          <div key={a.id} className={card}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-bold text-slate-800 truncate">{a.name}</div>
                {a.organization && <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Building2 size={12} /> {a.organization}</div>}
                {a.phone && <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><Phone size={12} /> {a.phone}</div>}
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-blue-600">{a.commissionType === "PERCENT" ? a.commissionRate + "%" : "৳" + a.commissionRate}</div>
                <div className="text-[10px] font-bold text-slate-400">{T("type." + a.agentType)}{a.visitCount ? ` · ${a.visitCount} visit` : ""}</div>
                {a.commissionDue > 0 && <div className="text-[11px] font-extrabold text-red-600 mt-0.5">Baki ৳{Number(a.commissionDue).toLocaleString("en-BD")} ({a.dueCount})</div>}
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => openEdit(a)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold flex items-center justify-center gap-1.5"><Pencil size={14} /> {T("Edit")}</button>
              <button onClick={() => remove(a)} className="px-4 py-2.5 rounded-xl bg-red-50 text-red-600"><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
        {filtered.length > visible && (
          <button onClick={() => setVisible((v) => v + PAGE)} className="w-full py-3 rounded-2xl bg-white border border-slate-200 text-sm font-bold text-blue-700 shadow-sm">{T("Aro dekhan")} ({Math.min(visible + PAGE, filtered.length)}/{filtered.length})</button>
        )}
      </div>

      {show && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 max-h-[90vh] overflow-y-auto space-y-3">
            <h2 className="font-bold text-slate-800">{editId ? T("Edit agent") : T("New agent")}</h2>
            {msg && <div className="bg-red-50 text-red-700 text-sm rounded-xl px-3 py-2">{msg}</div>}
            <div><label className={lbl}>{T("Naam *")}</label><input className={inp} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><label className={lbl}>{T("Prothisthan-er naam")}</label><input className={inp} value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} /></div>
            <div>
              <label className={lbl}>{T("Dhoron")}</label>
              <div className="flex flex-wrap gap-1.5">{TYPES.map((t) => (<button key={t} type="button" onClick={() => setF({ ...f, agentType: t })} className={chip(f.agentType === t)}>{T("type." + t)}</button>))}</div>
            </div>
            <div><label className={lbl}>{T("Phone")}</label><input className={inp} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div><label className={lbl}>{T("Thikana")}</label><input className={inp} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
            <div>
              <label className={lbl}>{T("Default commission")}</label>
              <div className="flex gap-2 mb-2">
                <button type="button" onClick={() => setF({ ...f, commissionType: "PERCENT" })} className={chip(f.commissionType === "PERCENT")}>{T("Percent (%)")}</button>
                <button type="button" onClick={() => setF({ ...f, commissionType: "FIXED" })} className={chip(f.commissionType === "FIXED")}>{T("Fixed (৳)")}</button>
              </div>
              <input className={inp} type="number" min={0} inputMode="decimal" placeholder={f.commissionType === "PERCENT" ? "e.g. 20" : "e.g. 100"} value={f.commissionRate} onChange={(e) => setF({ ...f, commissionRate: e.target.value })} />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setShow(false)} className="flex-1 py-3 rounded-xl bg-slate-100 font-bold text-slate-600 text-sm">{T("Cancel")}</button>
              <button disabled={saving} onClick={save} className="flex-1 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm disabled:opacity-50">{saving ? T("Saving...") : T("Save")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
