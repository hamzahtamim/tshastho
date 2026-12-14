"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Users, Plus, X, Pencil, ShieldCheck, UserCheck, UserX, Loader2, Mail, Phone } from "lucide-react";

type S = { id: string; name: string | null; email: string; phone: string | null; role: string; isActive: boolean; perms: string[]; createdAt: string };
type Meta = { roles: Record<string, string>; perms: { key: string; label: string; group: string }[]; defaults: Record<string, string[]> };
const EMPTY = { name: "", email: "", phone: "", password: "", role: "RECEPTIONIST" };

export default function StaffPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [staff, setStaff] = useState<S[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(EMPTY);
  const [editing, setEditing] = useState<S | null>(null);
  const [editRole, setEditRole] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [eff, setEff] = useState<Set<string>>(new Set());
  const [newPw, setNewPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/staff", { credentials: "include" });
    const d = await r.json();
    if (d.success) { setStaff(d.staff); setMeta({ roles: d.roles, perms: d.perms, defaults: d.defaults }); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function add() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/staff", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setForm(EMPTY); setAdding(false); setMsg("Staff added ✓"); load();
  }

  function openEdit(s: S) {
    setEditing(s); setEditRole(s.role); setEditActive(s.isActive); setEff(new Set(s.perms)); setNewPw(""); setMsg("");
  }
  function changeRole(r: string) {
    setEditRole(r);
    setEff(new Set(meta?.defaults[r] ?? []));
  }
  function toggle(p: string) {
    const n = new Set(eff);
    if (n.has(p)) n.delete(p); else n.add(p);
    setEff(n);
  }

  async function save() {
    if (!editing || !meta) return;
    const def = meta.defaults[editRole] ?? [];
    const allow = Array.from(eff).filter((p) => !def.includes(p));
    const deny = def.filter((p) => !eff.has(p));
    const reason = window.prompt("Reason for change:");
    if (!reason || reason.trim().length < 3) return;
    const body: Record<string, unknown> = { reason, role: editRole, isActive: editActive, allow, deny };
    if (newPw) body.newPassword = newPw;
    setBusy(true);
    const r = await fetch(`/api/diagnostic/staff/${editing.id}`, {
      method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setEditing(null); setMsg("Saved ✓"); load();
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const groups = meta ? Array.from(new Set(meta.perms.map((p) => p.group))) : [];
  const activeN = staff.filter((s) => s.isActive).length;
  const tiles = [
    { l: "Total staff", v: staff.length, ic: Users, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: activeN, ic: UserCheck, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "Inactive", v: staff.length - activeN, ic: UserX, c: "from-slate-400 to-slate-500", bg: "from-slate-50 to-white" },
  ];
  const initials = (n: string | null, e: string) => ((n || e).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("") || "?").toUpperCase();

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Users size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Staff &amp; Roles</h1>
          <p className="mt-1 text-sm text-blue-100">Set which role can do what here</p>
        </div>
        <button className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50" onClick={() => setAdding(!adding)}>
          <Plus size={16} /> Staff add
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

      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}

      {adding && meta && (
        <div className="space-y-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
          <div className="text-[17px] font-black text-slate-900">Notun staff (login soho)</div>
          <div className="grid gap-3 min-[900px]:grid-cols-2">
            <div><label className={ui.label}>Naam</label><input className={ui.field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className={ui.label}>Role</label>
              <select className={ui.field} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {Object.entries(meta.roles).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select></div>
            <div><label className={ui.label}>Email (login)</label><input className={ui.field} inputMode="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className={ui.label}>Phone</label><input className={ui.field} inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="min-[900px]:col-span-2"><label className={ui.label}>Password (min 8 okkhor)</label><input className={ui.field} type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          </div>
          <div className="flex gap-2">
            <button className={ui.btn} disabled={busy} onClick={add}>{busy ? "Saving…" : "Create"}</button>
            <button className={ui.btnGhost} onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {staff.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No staff yet</div>}
      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {staff.map((s) => (
          <div key={s.id} className={`flex items-center gap-3 rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${s.isActive ? "" : "opacity-60"}`}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-sm font-black text-white shadow-lg shadow-blue-500/25">{initials(s.name, s.email)}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-black text-slate-900">{s.name || "—"} {!s.isActive && <span className="ml-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">INACTIVE</span>}</div>
              <div className="flex items-center gap-1 truncate text-xs text-slate-500"><Mail size={11} className="shrink-0" /><span className="truncate">{s.email}</span></div>
              {s.phone && <div className="flex items-center gap-1 text-xs text-slate-500"><Phone size={11} />{s.phone}</div>}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700"><ShieldCheck size={11} className="mr-0.5" />{meta?.roles[s.role] ?? s.role}</span>
                <span className="text-slate-400">{s.perms.length} permission</span>
              </div>
            </div>
            <button onClick={() => openEdit(s)} className="flex shrink-0 items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-700 hover:bg-blue-100"><Pencil size={14} /> Edit</button>
          </div>
        ))}
      </div>

      {editing && meta && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm sm:items-center sm:p-3" onClick={() => setEditing(null)}>
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="text-lg font-black">{editing.name}</div>
              <button onClick={() => setEditing(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <div><label className={ui.label}>Role</label>
                <select className={ui.field} value={editRole} onChange={(e) => changeRole(e.target.value)}>
                  {Object.entries(meta.roles).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <div className="mt-1 text-[11px] text-slate-400">Changing the role resets permissions to the role default; you can then tick extra ones individually</div></div>
              {groups.map((g) => (
                <div key={g} className="rounded-2xl bg-slate-50/70 p-3">
                  <div className="mb-1 text-xs font-black uppercase tracking-wide text-slate-500">{g}</div>
                  {meta.perms.filter((p) => p.group === g).map((p) => (
                    <label key={p.key} className="flex items-center justify-between border-b border-slate-100 py-1.5 text-sm last:border-0">
                      <span>{p.label}{!(meta.defaults[editRole] ?? []).includes(p.key) && eff.has(p.key) && <span className="ml-1 text-[10px] font-bold text-amber-600">EXTRA</span>}{(meta.defaults[editRole] ?? []).includes(p.key) && !eff.has(p.key) && <span className="ml-1 text-[10px] font-bold text-rose-600">REMOVED</span>}</span>
                      <input type="checkbox" className="h-4 w-4" checked={eff.has(p.key)} onChange={() => toggle(p.key)} />
                    </label>
                  ))}
                </div>
              ))}
              <div><label className={ui.label}>New password (leave empty to keep unchanged)</label>
                <input className={ui.field} type="text" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></div>
              <label className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                <span className="font-medium">Account active</span>
                <input type="checkbox" className="h-4 w-4" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} />
              </label>
              {msg && <div className="text-sm text-rose-600">{msg}</div>}
              <div className="flex gap-2">
                <button className={ui.btn} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
                <button className={ui.btnGhost} onClick={() => setEditing(null)}>Cancel</button>
              </div>
              <div className="text-[11px] text-slate-400">Shob change audit history-te jaye (karon soho). Owner-only jinis (Accounts, Commission, Tests, Signers, Branding, Staff) kono staff dekhbe na.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
