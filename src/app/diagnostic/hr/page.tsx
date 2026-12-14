"use client";

import { fileSrc } from "@/lib/diagnostic/fileUrl";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD, Sheet } from "@/components/diagnostic/dashboard/PageKit";
import { CalendarCheck, CalendarOff, AlertTriangle, Loader2, Pencil, Check, Camera, UserCheck, Users } from "lucide-react";

const COLOR: Record<string, string> = {
  PRESENT: "bg-emerald-100 text-emerald-700", LATE: "bg-amber-100 text-amber-700", HALF: "bg-orange-100 text-orange-700",
  ABSENT: "bg-red-100 text-red-700", LEAVE: "bg-sky-100 text-sky-700", OFF: "bg-slate-100 text-slate-600",
  HOLIDAY: "bg-violet-100 text-violet-700", NOT_IN: "bg-slate-100 text-slate-500",
};
const tm = (s?: string | null) => (s ? new Date(s).toLocaleTimeString("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit" }) : "--:--");
const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

type Row = { staffId: string; name: string; role: string; status: string; record: any };

export default function HrPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [tab, setTab] = useState<"today" | "leave" | "expiry">("today");
  const [date, setDate] = useState(today());
  const [branch, setBranch] = useState("");
  const [branches, setBranches] = useState<any[]>([]);
  const [data, setData] = useState<{ summary: Record<string, number>; rows: Row[]; holiday: string | null } | null>(null);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [expiry, setExpiry] = useState<any[]>([]);
  const [edit, setEdit] = useState<Row | null>(null);
  const [f, setF] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [rejectId, setRejectId] = useState("");
  const [note, setNote] = useState("");

  const J = { credentials: "include" as const };
  const loadToday = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/hr/attendance?date=${date}${branch ? `&branchId=${branch}` : ""}`, J);
    if (r.ok) setData(await r.json());
  }, [date, branch]);
  const loadLeave = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/leave?status=PENDING", J);
    if (r.ok) setLeaves((await r.json()).rows);
  }, []);
  const loadExpiry = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/expiry?days=60", J);
    if (r.ok) setExpiry((await r.json()).items);
  }, []);

  useEffect(() => { if (user) fetch("/api/diagnostic/hr/geo", J).then((r) => r.json()).then((b) => Array.isArray(b) && setBranches(b)); }, [user]);
  useEffect(() => { if (user) loadToday(); }, [user, loadToday]);
  useEffect(() => { if (user) { loadLeave(); loadExpiry(); } }, [user, loadLeave, loadExpiry]);

  function openEdit(r: Row) {
    setEdit(r); setMsg("");
    setF({
      status: r.record?.status || (r.status === "NOT_IN" ? "PRESENT" : r.status),
      checkIn: r.record?.checkIn ? tm(r.record.checkIn) : "", checkOut: r.record?.checkOut ? tm(r.record.checkOut) : "",
      lateMin: r.record?.lateMin || 0, overtimeMin: r.record?.overtimeMin || 0, reason: "",
    });
  }
  async function saveEdit() {
    if (!edit) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/attendance/manual", {
      ...J, method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffId: edit.staffId, date, ...f, checkIn: f.checkIn || null, checkOut: f.checkOut || null }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setEdit(null); loadToday();
  }
  async function decide(id: string, action: "APPROVE" | "REJECT") {
    setBusy(true);
    const r = await fetch(`/api/diagnostic/hr/leave/${id}`, {
      ...J, method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, note: note || undefined }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return alert(d.message || "Hoyni");
    setRejectId(""); setNote(""); loadLeave(); loadToday();
  }

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  const chip = "rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-sm hover:border-blue-300 hover:text-blue-700";
  const chipMain = "rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-3.5 py-1.5 text-xs font-bold text-white shadow";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Staff HR" sub="Attendance, leave and expiry alerts" icon={Users} />

      <div className={CARD + " !p-4"}>
        <div className="flex flex-wrap gap-2">
          {isOwner && <Link href="/diagnostic/hr/dashboard" className={chipMain}>Dashboard</Link>}
          <Link href="/diagnostic/hr/notices" className={chip}>Notices</Link>
          <Link href="/diagnostic/hr/assets" className={chip}>Assets</Link>
          <Link href="/diagnostic/hr/training" className={chip}>Training</Link>
          <Link href="/diagnostic/hr/onboarding" className={chip}>Onboarding</Link>
          <Link href="/diagnostic/hr/appraisal" className={chip}>Appraisal</Link>
          <Link href="/diagnostic/hr/gratuity" className={chip}>Gratuity</Link>
          <Link href="/diagnostic/hr/recruitment" className={chip}>Recruitment</Link>
          {isOwner && <Link href="/diagnostic/hr/security" className={chip}>Security</Link>}
          {!isOwner && <Link href="/diagnostic/hr/advances" className={chip}>Advances</Link>}
          <Link href="/diagnostic/hr/swaps" className={chip}>Swaps</Link>
          <Link href="/diagnostic/hr/monthly" className={chip}>Monthly</Link>
          {isOwner && <Link href="/diagnostic/hr/payroll" className={chip}>Payroll</Link>}
          {isOwner && <Link href="/diagnostic/hr/performance" className={chip}>Performance</Link>}
          {isOwner && <Link href="/diagnostic/hr/incentives" className={chip}>Incentive</Link>}
          {isOwner && <Link href="/diagnostic/hr/setup" className={chip}>Setup</Link>}
          {isOwner && <Link href="/diagnostic/hr/biometric" className={chip}>Biometric</Link>}
          <Link href="/diagnostic/hr/roster" className={chip}>Roster</Link>
          {isOwner && <Link href="/diagnostic/hr/policy" className={chip}>Policy</Link>}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {([["today", "Ajker attendance", CalendarCheck], ["leave", `Leave (${leaves.length})`, CalendarOff], ["expiry", `Expiry (${expiry.length})`, AlertTriangle]] as const).map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k as any)}
            className={"flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold " + (tab === k ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white shadow" : "border border-slate-200 bg-white text-slate-600")}>
            <I size={14} /> {l}
          </button>
        ))}
      </div>

      {tab === "today" && (
        <>
          <div className="flex gap-2">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={ui.field} />
            {branches.length > 0 && (
              <select value={branch} onChange={(e) => setBranch(e.target.value)} className={ui.field}>
                <option value="">Shob branch</option>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name || b.id}</option>)}
              </select>
            )}
          </div>
          {data?.holiday && <div className="rounded-2xl bg-violet-50 p-3 text-sm font-semibold text-violet-700">Chhuti: {data.holiday}</div>}
          <div className="flex flex-wrap gap-2">
            {Object.entries(data?.summary || {}).map(([k, v]) => (
              <span key={k} className={ui.pill + " " + (COLOR[k] || "bg-slate-100")}>{k.replace("_", " ")}: {v}</span>
            ))}
          </div>
          <div className="space-y-2">
            {(data?.rows || []).map((r) => (
              <div key={r.staffId} className={CARD + " !p-3 flex items-center gap-3"}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-teal-400 font-black text-white">{r.name.slice(0, 1)}</div>
                <div className="min-w-0 flex-1">
                  <Link href={`/diagnostic/hr/staff/${r.staffId}`} className="block truncate font-bold hover:text-blue-600">{r.name}</Link>
                  <div className="text-xs text-slate-500">
                    {tm(r.record?.checkIn)} - {tm(r.record?.checkOut)}
                    {r.record?.lateMin ? ` · ${r.record.lateMin}m late` : ""}
                    {r.record?.overtimeMin ? ` · OT ${r.record.overtimeMin}m` : ""}
                    {r.record?.inDistanceM != null ? ` · ${r.record.inDistanceM}m` : ""}
                    {r.record?.isManual ? " · manual" : ""}
                  </div>
                  {Array.isArray(r.record?.flags) && r.record.flags.length > 0 && (
                    <div className="mt-0.5 text-[11px] font-semibold text-amber-600">⚠ {r.record.flags.join(", ")}</div>
                  )}
                </div>
                {r.record?.inSelfie && (
                  <a href={fileSrc(r.record.inSelfie)} target="_blank" className="text-slate-400"><Camera size={16} /></a>
                )}
                <span className={ui.pill + " " + (COLOR[r.status] || "bg-slate-100")}>{r.status.replace("_", " ")}</span>
                <button onClick={() => openEdit(r)} className="text-slate-400 hover:text-blue-600"><Pencil size={16} /></button>
              </div>
            ))}
            {data && data.rows.length === 0 && <div className={ui.card + " text-center text-slate-500"}>No staff</div>}
          </div>
        </>
      )}

      {tab === "leave" && (
        <div className="space-y-2">
          {leaves.map((l) => (
            <div key={l.id} className={CARD + " !p-4 space-y-2"}>
              <div className="flex items-center justify-between">
                <div className="font-bold">{l.staffName}</div>
                <span className={ui.pill + " bg-sky-100 text-sky-700"}>{l.typeName}</span>
              </div>
              <div className="text-sm text-slate-600">{l.fromDate} → {l.toDate} ({Number(l.days)} days){l.reason ? ` · ${l.reason}` : ""}</div>
              {rejectId === l.id ? (
                <div className="space-y-2">
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Rejection reason" className={ui.field} />
                  <div className="flex gap-2">
                    <button disabled={busy} onClick={() => decide(l.id, "REJECT")} className={ui.btn}>Reject confirm</button>
                    <button onClick={() => setRejectId("")} className={ui.btnGhost}>Bondho</button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => decide(l.id, "APPROVE")} className={ui.btn + " flex items-center gap-1"}><Check size={14} /> Approve</button>
                  <button onClick={() => { setRejectId(l.id); setNote(""); }} className={ui.btnGhost}>Reject</button>
                </div>
              )}
            </div>
          ))}
          {leaves.length === 0 && <div className={ui.card + " flex items-center justify-center gap-2 text-slate-500"}><UserCheck size={16} /> No pending leave</div>}
        </div>
      )}

      {tab === "expiry" && (
        <div className="space-y-2">
          {expiry.map((x, i) => (
            <div key={i} className={CARD + " !p-3 flex items-center justify-between gap-3"}>
              <div className="min-w-0">
                <div className="truncate font-bold">{x.name}</div>
                <div className="truncate text-xs text-slate-500">{x.kind} · {x.label}</div>
              </div>
              <span className={ui.pill + " " + (x.daysLeft < 0 ? "bg-red-100 text-red-700" : x.daysLeft <= 14 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600")}>
                {x.daysLeft < 0 ? `${-x.daysLeft} days ago expired` : `${x.daysLeft} days left`}
              </span>
            </div>
          ))}
          {expiry.length === 0 && <div className={ui.card + " text-center text-slate-500"}>No expiries in the next 60 days ✓</div>}
        </div>
      )}

      {edit && (
        <Sheet title={`${edit.name} · ${date}`} onClose={() => setEdit(null)}>
          <p className="text-xs text-slate-500">manual correction</p>
          <div><label className={ui.label}>Status</label>
            <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={ui.field}>
              {["PRESENT", "LATE", "HALF", "ABSENT", "LEAVE", "HOLIDAY", "OFF"].map((s) => <option key={s}>{s}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={ui.label}>Check-in</label><input type="time" value={f.checkIn} onChange={(e) => setF({ ...f, checkIn: e.target.value })} className={ui.field} /></div>
            <div><label className={ui.label}>Check-out</label><input type="time" value={f.checkOut} onChange={(e) => setF({ ...f, checkOut: e.target.value })} className={ui.field} /></div>
            <div><label className={ui.label}>Late (min)</label><input type="number" value={f.lateMin} onChange={(e) => setF({ ...f, lateMin: e.target.value })} className={ui.field} /></div>
            <div><label className={ui.label}>Overtime (min)</label><input type="number" value={f.overtimeMin} onChange={(e) => setF({ ...f, overtimeMin: e.target.value })} className={ui.field} /></div>
          </div>
          <div><label className={ui.label}>Karon (audit-e thakbe) *</label>
            <textarea value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={ui.area} rows={2} /></div>
          {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
          <button onClick={saveEdit} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>
            {busy && <Loader2 className="animate-spin" size={16} />} Save
          </button>
        </Sheet>
      )}
    </div>
  );
}
