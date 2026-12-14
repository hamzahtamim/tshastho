"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { fileSrc } from "@/lib/diagnostic/fileUrl";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, GraduationCap, Plus } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const inDays = (n: number) => new Date(Date.now() + 6 * 3600000 + n * 86400000).toISOString().slice(0, 10);
const empty = { staffId: "", title: "", provider: "", date: today(), expiresOn: "", note: "" };

export default function TrainingPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [f, setF] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/training", { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setRows(d.trainings || []); else setMsg(d.message || "Load hoyni");
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/staff", { credentials: "include" }).then((r) => r.json()).then((sd) => {
      const arr = Array.isArray(sd) ? sd : sd?.staff || sd?.data || [];
      setStaff(arr.filter((s: any) => s.isActive !== false));
    }).catch(() => {});
  }, [user]);

  async function save() {
    setBusy(true); setMsg("");
    try {
      let certificateUrl: string | undefined;
      if (file) {
        const fd = new FormData(); fd.append("file", file);
        const u = await fetch("/api/upload?private=1", { method: "POST", credentials: "include", body: fd });
        const ud = await u.json().catch(() => ({}));
        if (!u.ok || !ud.url) throw new Error(ud.error || "Certificate upload hoyni");
        certificateUrl = ud.url;
      }
      const body: any = { staffId: f.staffId, title: f.title, date: f.date };
      if (f.provider) body.provider = f.provider;
      if (f.expiresOn) body.expiresOn = f.expiresOn;
      if (f.note) body.note = f.note;
      if (certificateUrl) body.certificateUrl = certificateUrl;
      const r = await fetch("/api/diagnostic/hr/training", { ...J, method: "POST", body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || "Save hoyni");
      setF(null); setFile(null); load();
    } catch (e: any) { setMsg(e.message || "Hoyni"); }
    setBusy(false);
  }
  async function del(t: any) {
    if (!confirm(t.title + " delete korben?")) return;
    const r = await fetch("/api/diagnostic/hr/training/" + t.id, { ...J, method: "DELETE" });
    if (r.ok) load(); else setMsg("Delete hoyni");
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Training & Certificates" sub="Staff-er training, certificate ar expiry track" icon={GraduationCap}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
        <button className="flex items-center gap-1 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30" onClick={() => setF({ ...empty })}><Plus size={14} /> New</button>
      </PageHead>

      {f && (
        <div className={CARD + " space-y-2"}>
          <select className={ui.field} value={f.staffId} onChange={(e) => setF({ ...f, staffId: e.target.value })}>
            <option value="">Select a staff member</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.user?.name || s.id}</option>)}
          </select>
          <input className={ui.field} placeholder="Training / certificate-er nam" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
          <input className={ui.field} placeholder="Provider (optional)" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <div className="min-w-0"><div className="mb-1 text-xs text-slate-500">Tarikh</div><input className={ui.field} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
            <div className="min-w-0"><div className="mb-1 text-xs text-slate-500">Expiry (optional)</div><input className={ui.field} type="date" value={f.expiresOn} onChange={(e) => setF({ ...f, expiresOn: e.target.value })} /></div>
          </div>
          <input className={ui.field} placeholder="Note (optional)" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
          <input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full min-w-0 text-sm" />
          <div className="flex gap-2">
            <button disabled={busy || !f.staffId || f.title.trim().length < 2} className={ui.btn} onClick={save}>{busy ? "Saving..." : "Save"}</button>
            <button className={ui.btnGhost} onClick={() => { setF(null); setFile(null); }}>Cancel</button>
          </div>
        </div>
      )}
      {msg && <div className={CARD + " text-sm text-rose-600"}>{msg}</div>}

      <div className="space-y-2">
        {rows.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No records</div>}
        {rows.map((t) => {
          const exp = t.expiresOn as string | null;
          const state = !exp ? "" : exp < today() ? "EXPIRED" : exp <= inDays(30) ? "EXPIRING" : "VALID";
          return (
            <div key={t.id} className={CARD + " flex items-start justify-between gap-3 !p-4"}>
              <div className="min-w-0">
                <div className="font-black">{t.title}</div>
                <div className="text-xs text-slate-500">{t.staffName} · {t.date}{t.provider ? " · " + t.provider : ""}</div>
                {exp && <div className="text-xs text-slate-500">Expiry: {exp}</div>}
                {t.certificateUrl && <a className="text-xs text-blue-700 underline" href={fileSrc(t.certificateUrl)} target="_blank" rel="noreferrer">Certificate</a>}
              </div>
              <div className="text-right shrink-0">
                {state && <span className={"text-[11px] px-2.5 py-1 rounded-full font-bold " + (state === "EXPIRED" ? "bg-rose-50 text-rose-700" : state === "EXPIRING" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700")}>{state}</span>}
                <div><button className="mt-2 text-xs font-bold text-rose-600 underline" onClick={() => del(t)}>Delete</button></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
