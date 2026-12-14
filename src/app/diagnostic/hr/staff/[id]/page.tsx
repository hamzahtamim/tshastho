"use client";

import { fileSrc } from "@/lib/diagnostic/fileUrl";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, UserRound, Wallet, FileText, Camera, Trash2, ExternalLink } from "lucide-react";

const J = { credentials: "include" as const };
async function api(url: string, method = "GET", body?: any) {
  const r = await fetch(url, { ...J, method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || "Hoyni");
  return d;
}
async function upload(f: File | Blob, name = "file.jpg") {
  const fd = new FormData(); fd.append("file", f, name);
  const r = await fetch("/api/upload?private=1", { method: "POST", ...J, body: fd });
  const d = await r.json();
  if (!r.ok || !d.url) throw new Error(d.error || "Upload hoyni");
  return d.url as string;
}
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const money = (n: any) => "৳" + Number(n || 0).toLocaleString("en-BD");
const PF = ["designation", "gender", "dob", "bloodGroup", "nid", "address", "emergencyName", "emergencyPhone", "joinDate", "probationEnd", "licenseBody", "licenseNo", "licenseExpiry", "employmentStatus", "exitDate", "exitReason", "photoUrl"];

export default function StaffProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState<"profile" | "salary" | "docs">("profile");
  const [err, setErr] = useState("");

  const load = useCallback(() => api(`/api/diagnostic/hr/staff/${id}`).then(setD).catch((e) => setErr(e.message)), [id]);
  useEffect(() => { if (user) load(); }, [user, load]);

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  if (err) return <div className="p-8 text-center text-red-600">{err}</div>;
  if (!d) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  const tabs = [["profile", "Profile", UserRound], ["salary", "Salary", Wallet], ["docs", `Documents (${d.documents.length})`, FileText]] as const;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title={d.user?.name || "Staff"} sub={<>{d.profile?.designation || d.staff.role} · {d.user?.phone || d.user?.email}</>} icon={UserRound}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
        <Link href={`/diagnostic/hr/staff/${id}/career`} className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30">Career: Transfer / Resign clearance</Link>
      </PageHead>

      <div className={CARD + " flex items-center gap-3"}>
        {d.profile?.photoUrl
          ? <img src={fileSrc(d.profile.photoUrl)} alt="" className="h-16 w-16 rounded-full border-2 border-blue-100 object-cover" />
          : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#0a2a78] to-[#1383c9] text-2xl font-black text-white">{(d.user?.name || "S").slice(0, 1)}</div>}
        <div className="min-w-0">
          <div className="truncate text-lg font-black">{d.user?.name}</div>
          <div className="truncate text-sm text-slate-500">{d.profile?.designation || d.staff.role} · {d.user?.phone || d.user?.email}</div>
          <div className="mt-0.5 text-xs font-bold text-blue-700">{d.profile?.employmentStatus || "ACTIVE"}{d.currentSalary ? ` · ${money(Number(d.currentSalary.basic) + Number(d.currentSalary.houseRent) + Number(d.currentSalary.medical) + Number(d.currentSalary.conveyance) + Number(d.currentSalary.otherAllow))}/mash` : ""}</div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {tabs.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k as any)}
            className={"flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold " + (tab === k ? "bg-gradient-to-r from-[#0a2a78] to-[#1383c9] text-white shadow" : "bg-white text-slate-600 border border-slate-200")}>
            <I size={14} /> {l}
          </button>
        ))}
      </div>
      {tab === "profile" && <ProfileTab id={id} d={d} reload={load} />}
      {tab === "salary" && <SalaryTab id={id} d={d} reload={load} />}
      {tab === "docs" && <DocsTab id={id} d={d} reload={load} />}
    </div>
  );
}

function ProfileTab({ id, d, reload }: any) {
  const init = () => Object.fromEntries(PF.map((k) => [k, d.profile?.[k] ?? (k === "employmentStatus" ? "ACTIVE" : "")]));
  const [f, setF] = useState<any>(init);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const T = (k: string, label: string, type = "text") => (
    <div><label className={ui.label}>{label}</label><input type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={ui.field} /></div>
  );
  async function photo(file?: File | null) {
    if (!file) return;
    try { setBusy(true); setF({ ...f, photoUrl: await upload(file, "photo.jpg") }); } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  async function save() {
    setBusy(true); setMsg("");
    try { await api(`/api/diagnostic/hr/staff/${id}`, "PUT", f); setMsg("Saved ✓"); reload(); } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <div className={CARD + " space-y-3"}>
      <div className="flex items-center gap-3">
        {f.photoUrl && <img src={fileSrc(f.photoUrl)} alt="" className="h-14 w-14 rounded-full object-cover" />}
        <label className={ui.btnGhost + " flex cursor-pointer items-center gap-2"}><Camera size={14} /> Photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => photo(e.target.files?.[0])} /></label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {T("designation", "Designation")}
        <div><label className={ui.label}>Gender</label>
          <select value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })} className={ui.field}><option value="">—</option><option>Male</option><option>Female</option><option>Other</option></select></div>
        {T("dob", "Jonmo tarikh", "date")}
        {T("bloodGroup", "Blood group")}
        {T("nid", "NID")}
        {T("joinDate", "Join date", "date")}
        {T("probationEnd", "Probation shesh", "date")}
        <div><label className={ui.label}>Employment status</label>
          <select value={f.employmentStatus} onChange={(e) => setF({ ...f, employmentStatus: e.target.value })} className={ui.field}>
            {["ACTIVE", "PROBATION", "RESIGNED", "TERMINATED"].map((s) => <option key={s}>{s}</option>)}</select></div>
      </div>
      {T("address", "Thikana")}
      <div className="grid grid-cols-2 gap-2">{T("emergencyName", "Emergency contact")}{T("emergencyPhone", "Emergency phone")}</div>
      <div className="rounded-2xl bg-slate-50 p-3">
        <div className="mb-2 text-sm font-bold">License / Registration</div>
        <div className="grid grid-cols-3 gap-2">{T("licenseBody", "Body (BMDC)")}{T("licenseNo", "Number")}{T("licenseExpiry", "Expiry", "date")}</div>
      </div>
      {(f.employmentStatus === "RESIGNED" || f.employmentStatus === "TERMINATED") && (
        <div className="grid grid-cols-2 gap-2">{T("exitDate", "Last working day", "date")}{T("exitReason", "Karon")}</div>
      )}
      {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
      <button onClick={save} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Save</button>
    </div>
  );
}

function SalaryTab({ id, d, reload }: any) {
  const c = d.currentSalary;
  const [f, setF] = useState<any>({
    effectiveFrom: today(), salaryType: c?.salaryType || "MONTHLY",
    basic: c ? Number(c.basic) : 0, houseRent: c ? Number(c.houseRent) : 0, medical: c ? Number(c.medical) : 0,
    conveyance: c ? Number(c.conveyance) : 0, otherAllow: c ? Number(c.otherAllow) : 0,
    dailyRate: c ? Number(c.dailyRate) : 0, hourlyRate: c ? Number(c.hourlyRate) : 0, shiftRate: c ? Number(c.shiftRate) : 0, reason: "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const gross = (x: any) => Number(x.basic) + Number(x.houseRent) + Number(x.medical) + Number(x.conveyance) + Number(x.otherAllow);
  const N = (k: string, label: string) => (
    <div><label className={ui.label}>{label}</label><input type="number" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={ui.field} /></div>
  );
  async function save() {
    setBusy(true); setMsg("");
    try { await api(`/api/diagnostic/hr/staff/${id}/salary`, "POST", f); setMsg("New salary structure saved ✓"); setF({ ...f, reason: "" }); reload(); } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  const t = f.salaryType;
  return (
    <div className="space-y-3">
      <div className={CARD + " space-y-3"}>
        <div className="font-black">Notun salary (version)</div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={ui.label}>Kon tarikh theke</label><input type="date" value={f.effectiveFrom} onChange={(e) => setF({ ...f, effectiveFrom: e.target.value })} className={ui.field} /></div>
          <div><label className={ui.label}>Salary type</label>
            <select value={t} onChange={(e) => setF({ ...f, salaryType: e.target.value })} className={ui.field}>
              {["MONTHLY", "DAILY", "HOURLY", "PER_SHIFT", "COMMISSION", "HYBRID"].map((s) => <option key={s}>{s}</option>)}</select></div>
        </div>
        {["MONTHLY", "HYBRID"].includes(t) && <div className="grid grid-cols-2 gap-2">{N("basic", "Basic")}{N("houseRent", "House rent")}{N("medical", "Medical")}{N("conveyance", "Conveyance")}{N("otherAllow", "Onnanno allowance")}</div>}
        {t === "DAILY" && N("dailyRate", "Daily rate")}
        {t === "HOURLY" && N("hourlyRate", "Hourly rate")}
        {t === "PER_SHIFT" && N("shiftRate", "Per shift rate")}
        {t === "COMMISSION" && <div className="text-sm text-slate-500">Incentive/commission only (calculated in Phase 2)</div>}
        {["MONTHLY", "HYBRID"].includes(t) && <div className="rounded-2xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">Gross: {money(gross(f))}</div>}
        <div><label className={ui.label}>Karon (increment / promotion...) *</label><input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={ui.field} /></div>
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button onClick={save} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Save</button>
      </div>
      <div className="px-1 text-sm font-black text-slate-700">Salary history</div>
      {d.salaryHistory.map((s: any) => (
        <div key={s.id} className={CARD + " !p-3 text-sm"}>
          <div className="flex justify-between font-bold"><span>{s.effectiveFrom} · {s.salaryType}</span>
            <span>{["MONTHLY", "HYBRID"].includes(s.salaryType) ? money(gross(s)) : s.salaryType === "DAILY" ? money(s.dailyRate) + "/day" : s.salaryType === "HOURLY" ? money(s.hourlyRate) + "/hour" : s.salaryType === "PER_SHIFT" ? money(s.shiftRate) + "/shift" : "—"}</span></div>
          {s.reason && <div className="text-xs text-slate-500">{s.reason}</div>}
        </div>
      ))}
      {d.salaryHistory.length === 0 && <div className={CARD + " text-center text-slate-500"}>No salary structure yet</div>}
    </div>
  );
}

function DocsTab({ id, d, reload }: any) {
  const [f, setF] = useState<any>({ type: "NID", title: "", expiryDate: "" });
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function add() {
    setMsg("");
    if (!file || !f.title) return setMsg("Title and file are required");
    setBusy(true);
    try {
      const fileUrl = await upload(file, file.name);
      await api(`/api/diagnostic/hr/staff/${id}/documents`, "POST", { type: f.type, title: f.title, fileUrl, expiryDate: f.expiryDate || null });
      setF({ type: "NID", title: "", expiryDate: "" }); setFile(null); reload();
    } catch (e: any) { setMsg(e.message); }
    setBusy(false);
  }
  async function voidDoc(docId: string) {
    const reason = prompt("Reason for deleting");
    if (!reason) return;
    try { await api(`/api/diagnostic/hr/staff/${id}/documents`, "PATCH", { docId, reason }); reload(); } catch (e: any) { alert(e.message); }
  }
  return (
    <div className="space-y-3">
      <div className={CARD + " space-y-3"}>
        <div className="font-black">Document upload</div>
        <div className="grid grid-cols-2 gap-2">
          <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={ui.field}>
            {["NID", "CERTIFICATE", "APPOINTMENT", "CONTRACT", "LICENSE", "OTHER"].map((s) => <option key={s}>{s}</option>)}</select>
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title" className={ui.field} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0"><label className={ui.label}>Expiry (thakle)</label><input type="date" value={f.expiryDate} onChange={(e) => setF({ ...f, expiryDate: e.target.value })} className={ui.field} /></div>
          <div className="min-w-0"><label className={ui.label}>File</label><input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="w-full min-w-0 text-xs" /></div>
        </div>
        {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
        <button onClick={add} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Upload</button>
      </div>
      {d.documents.map((x: any) => (
        <div key={x.id} className={CARD + " flex items-center gap-3 !p-3"}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><FileText size={18} /></span>
          <div className="min-w-0 flex-1"><div className="truncate font-bold">{x.title}</div><div className="text-xs text-slate-500">{x.type}{x.expiryDate ? ` · expiry ${x.expiryDate}` : ""}</div></div>
          {x.fileUrl && <a href={fileSrc(x.fileUrl)} target="_blank" className="text-slate-500"><ExternalLink size={16} /></a>}
          <button onClick={() => voidDoc(x.id)} className="text-red-500"><Trash2 size={16} /></button>
        </div>
      ))}
      {d.documents.length === 0 && <div className={CARD + " text-center text-slate-500"}>No documents</div>}
    </div>
  );
}
