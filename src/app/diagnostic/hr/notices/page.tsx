"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Pin, AlertTriangle, Archive, Megaphone } from "lucide-react";

const ROLES = ["MANAGER", "RECEPTIONIST", "TECHNICIAN", "PATHOLOGIST", "RADIOLOGIST", "ACCOUNTANT", "SAMPLE_COLLECTOR"];
const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const empty = { title: "", body: "", important: false, pinned: false, branchId: "", role: "", expiresOn: "" };

export default function NoticeManage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [list, setList] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [f, setF] = useState<any>(empty);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/notices", { credentials: "include" });
    const j = await r.json();
    if (r.ok) setList(j.notices); else setMsg(j.message || "Hoyni");
  }, []);
  useEffect(() => {
    if (!user) return;
    load();
    fetch("/api/diagnostic/hr/geo", { credentials: "include" }).then((r) => r.json()).then((b) => Array.isArray(b) && setBranches(b)).catch(() => {});
  }, [user, load]);

  async function create() {
    setBusy(true); setMsg("");
    try {
      const body = { title: f.title, body: f.body, important: f.important, pinned: f.pinned, branchId: f.branchId || null, role: f.role || null, expiresOn: f.expiresOn || null };
      const r = await fetch("/api/diagnostic/hr/notices", { method: "POST", ...J, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Hoyni");
      setF(empty); setMsg("Notice posted"); await load();
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }
  async function patch(id: string, data: any) {
    await fetch("/api/diagnostic/hr/notices", { method: "PATCH", ...J, body: JSON.stringify({ id, ...data }) });
    await load();
  }
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title="Notice" sub="Staff-der jonno notice post ar read status" icon={Megaphone}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>
      <div className={CARD + " space-y-3"}>
        <div className="font-black">Notun notice</div>
        <input className={ui.field} placeholder="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <textarea className={ui.area} rows={4} placeholder="Notice subject" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
        <div className="grid grid-cols-2 gap-2">
          {isOwner && (
            <div><label className={ui.label}>Branch</label>
              <select className={ui.field} value={f.branchId} onChange={(e) => setF({ ...f, branchId: e.target.value })}>
                <option value="">Shob branch</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name || b.id}</option>)}
              </select></div>
          )}
          <div><label className={ui.label}>Role</label>
            <select className={ui.field} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
              <option value="">Shob role</option>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select></div>
          <div><label className={ui.label}>Expiry (optional)</label><input type="date" className={ui.field} value={f.expiresOn} onChange={(e) => setF({ ...f, expiresOn: e.target.value })} /></div>
        </div>
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.important} onChange={(e) => setF({ ...f, important: e.target.checked })} /> Important</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} /> Pin</label>
        </div>
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button onClick={create} disabled={busy || f.title.trim().length < 2 || !f.body.trim()} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Publish</button>
      </div>

      {list.map((n) => (
        <div key={n.id} className={CARD + " !p-4 space-y-2 " + (n.isActive ? "" : "opacity-50")}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1 font-bold">{n.pinned && <Pin size={14} className="text-amber-500" />}{n.important && <AlertTriangle size={14} className="text-red-500" />}{n.title}</div>
              <div className="text-xs text-slate-500">{n.role || "Shob role"} · {n.branchId ? (branches.find((b) => b.id === n.branchId)?.name || "Branch") : "Shob branch"}{n.expiresOn ? ` · ${n.expiresOn}` : ""}</div>
            </div>
            {n.isActive && <button onClick={() => patch(n.id, { isActive: false })} className={ui.btnGhost + " flex items-center gap-1"}><Archive size={14} /> Archive</button>}
          </div>
          <button onClick={() => setOpen(open === n.id ? null : n.id)} className="text-xs font-semibold text-blue-600">
            Pore: {n.readCount}/{n.targetCount} {n.unreadNames.length > 0 ? " · have not read it" : ""}
          </button>
          {open === n.id && <div className="rounded-xl bg-slate-50 p-2 text-xs text-slate-600">{n.unreadNames.length ? "Pore ni: " + n.unreadNames.join(", ") : "Shobai porechhe"}</div>}
        </div>
      ))}
      {list.length === 0 && <div className={CARD + " text-center text-slate-400"}>No notices</div>}
    </div>
  );
}
