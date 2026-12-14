"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Stethoscope, Plus, X, CalendarDays, DoorOpen, FileText, Power, Users, CheckCircle2, Clock, Loader2, Trash2 } from "lucide-react";

const DAYS = ["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"];
const RENT: Record<string, string> = { FREE: "Free", MONTHLY: "Monthly", PER_SESSION: "Per session" };
const inp = "w-full h-11 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 [color-scheme:light]";
const sinp = "w-full h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 [color-scheme:light]";

export default function DiagDoctorsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [add, setAdd] = useState<null | "link" | "create">(null);
  const [edit, setEdit] = useState<any>(null);
  const [sch, setSch] = useState<{ link: any; rows: any[] } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/doctors");
    const j = await r.json().catch(() => ({}));
    if (j.success) setRows(j.rows);
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };
  const openSch = async (l: any) => {
    const r = await fetch(`/api/diagnostic/doctors/${l.id}/schedule`);
    const j = await r.json().catch(() => ({}));
    setSch({ link: l, rows: j.rows || [] });
  };

  const activeN = rows.filter((r) => r.isActive).length;
  const noSched = rows.filter((r) => r.schedules.length === 0).length;
  const tiles = [
    { l: "Chamber doctors", v: rows.length, ic: Users, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Active", v: activeN, ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
    { l: "No schedule", v: noSched, ic: Clock, c: "from-rose-400 to-pink-500", bg: "from-rose-50 to-white" },
  ];
  const btn2 = "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200";

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Stethoscope size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Chamber Doctors</h1>
          <p className="mt-1 text-sm text-blue-100">Doctors who sit at the center: schedule and rent</p>
        </div>
        <div className="relative flex flex-wrap gap-2">
          <button onClick={() => setAdd("link")} className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-2.5 text-[13px] font-bold text-white backdrop-blur transition hover:bg-white/30"><Plus size={15} /> Registered doctor</button>
          <button onClick={() => setAdd("create")} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50"><Plus size={15} /> Notun doctor</button>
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

      {msg && <div className="rounded-2xl bg-teal-50 p-3 text-sm font-semibold text-teal-800">{msg}</div>}

      <div className="grid gap-4 md:grid-cols-2 min-[1200px]:grid-cols-3">
        {rows.map((r) => (
          <div key={r.id} className={`flex flex-col rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${r.isActive ? "" : "opacity-60"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25"><Stethoscope size={19} /></span>
                <div className="min-w-0">
                  <div className="font-black text-slate-900">{r.name}{r.quickAdded && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">quick-add</span>}</div>
                  <div className="text-xs text-slate-500">{[r.degrees, r.specialty].filter(Boolean).join(" · ")}</div>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{RENT[r.rentType]}{r.rentType !== "FREE" ? ` ৳${r.rentAmount}` : ""}</span>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><DoorOpen size={13} className="text-slate-400" /> Room: {r.room || "—"}</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {r.schedules.length === 0 && <span className="text-xs font-semibold text-rose-500">No schedule</span>}
              {r.schedules.map((s: any) => <span key={s.id} className="rounded-lg bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-700">{s.dayOfWeek.slice(0, 3)} {s.startTime}-{s.endTime}</span>)}
            </div>
            <div className="mt-auto flex flex-wrap gap-2 pt-3">
              <a href={`/diagnostic/doctors/${r.id}/statement`} className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"><FileText size={13} /> Statement</a>
              <button onClick={() => openSch(r)} className={btn2}><CalendarDays size={13} /> Schedule</button>
              <button onClick={() => setEdit({ ...r })} className={btn2}><DoorOpen size={13} /> Rent / Room</button>
              <button onClick={async () => { await fetch(`/api/diagnostic/doctors?id=${r.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !r.isActive }) }); load(); }} className={btn2}><Power size={13} /> {r.isActive ? "Deactivate" : "Activate"}</button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="col-span-full rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Ekhono kono doctor jora hoyni</div>}
      </div>

      {add && <AddModal mode={add} onClose={() => setAdd(null)} onDone={() => { setAdd(null); load(); flash("Doctor added"); }} />}

      {edit && (
        <Modal title={`Rent / Room — ${edit.name}`} onClose={() => setEdit(null)}>
          <label className="text-xs font-bold text-slate-700">Room</label>
          <input className={inp} value={edit.room || ""} onChange={(e) => setEdit({ ...edit, room: e.target.value })} />
          <label className="text-xs font-bold text-slate-700">Rent type</label>
          <select className={inp} value={edit.rentType} onChange={(e) => setEdit({ ...edit, rentType: e.target.value })}>
            {Object.entries(RENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {edit.rentType !== "FREE" && (<><label className="text-xs font-bold text-slate-700">Rent amount (৳ {edit.rentType === "MONTHLY" ? "per month" : "per session"})</label>
            <input type="number" className={inp} value={edit.rentAmount} onChange={(e) => setEdit({ ...edit, rentAmount: e.target.value })} /></>)}
          <button onClick={async () => {
            const r = await fetch(`/api/diagnostic/doctors?id=${edit.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: edit.room || "", rentType: edit.rentType, rentAmount: Number(edit.rentAmount) || 0 }) });
            if (r.ok) { setEdit(null); load(); flash("Saved"); } else flash("Could not save");
          }} className="mt-3 w-full rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-bold text-white shadow-lg shadow-blue-500/25">Save</button>
        </Modal>
      )}

      {sch && (
        <Modal title={`Schedule — ${sch.link.name}`} onClose={() => setSch(null)} wide>
          <div className="space-y-2">
            {sch.rows.map((s, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-50 p-2.5 md:grid-cols-6">
                <select className={sinp} value={s.dayOfWeek} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, dayOfWeek: e.target.value } : x)) })}>
                  {DAYS.map((d) => <option key={d}>{d}</option>)}
                </select>
                <input type="time" className={sinp} value={s.startTime} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, startTime: e.target.value } : x)) })} />
                <input type="time" className={sinp} value={s.endTime} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, endTime: e.target.value } : x)) })} />
                <input type="number" placeholder="Fee ৳" className={sinp} value={s.consultationFee} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, consultationFee: e.target.value } : x)) })} />
                <input type="number" placeholder="Max serial" className={sinp} value={s.maxSerials ?? ""} onChange={(e) => setSch({ ...sch, rows: sch.rows.map((x, j) => (j === i ? { ...x, maxSerials: e.target.value ? Number(e.target.value) : null } : x)) })} />
                <button onClick={() => setSch({ ...sch, rows: sch.rows.filter((_, j) => j !== i) })} className="inline-flex items-center justify-center gap-1 rounded-xl bg-rose-50 text-sm font-semibold text-rose-600"><Trash2 size={13} /> Remove</button>
              </div>
            ))}
            <button onClick={() => setSch({ ...sch, rows: [...sch.rows, { dayOfWeek: "SATURDAY", startTime: "17:00", endTime: "21:00", consultationFee: sch.link.schedules?.[0]?.consultationFee || 0, maxSerials: null, slotDuration: 10, bookingMode: "SERIAL" }] })} className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold">+ Slot</button>
          </div>
          <button onClick={async () => {
            const body = { schedules: sch.rows.map((s) => ({ ...s, consultationFee: Number(s.consultationFee) || 0, maxSerials: s.maxSerials || null, slotDuration: Number(s.slotDuration) || 10 })) };
            const r = await fetch(`/api/diagnostic/doctors/${sch.link.id}/schedule`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const j = await r.json().catch(() => ({}));
            if (r.ok) { setSch(null); load(); flash("Schedule saved"); } else flash(j.message || "Could not save");
          }} className="mt-3 w-full rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 py-2.5 font-bold text-white shadow-lg shadow-blue-500/25">Save schedule</button>
        </Modal>
      )}
    </div>
  );
}

function Modal({ title, children, onClose, wide }: any) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm md:items-center md:p-3" onClick={onClose}>
      <div className={`max-h-[90vh] w-full overflow-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl md:rounded-3xl ${wide ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex justify-between"><h3 className="font-black">{title}</h3><button onClick={onClose} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div>
        <div className="space-y-2">{children}</div>
      </div>
    </div>
  );
}

function AddModal({ mode, onClose, onDone }: { mode: "link" | "create"; onClose: () => void; onDone: () => void }) {
  const [q, setQ] = useState("");
  const [cands, setCands] = useState<any[]>([]);
  const [pick, setPick] = useState<any>(null);
  const [f, setF] = useState<any>({ fullName: "", degrees: "", specialty: "", phone: "", consultationFee: "", room: "", rentType: "FREE", rentAmount: "" });
  const [err, setErr] = useState("");
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }));
  const search = async () => {
    const r = await fetch(`/api/diagnostic/doctors?search=${encodeURIComponent(q)}`);
    const j = await r.json().catch(() => ({}));
    setCands(j.candidates || []);
  };
  const save = async () => {
    const base = { room: f.room || undefined, rentType: f.rentType, rentAmount: Number(f.rentAmount) || 0 };
    const body = mode === "link" ? { action: "link", doctorId: pick?.id, ...base } : { action: "create", fullName: f.fullName, degrees: f.degrees || undefined, specialty: f.specialty, phone: f.phone || undefined, consultationFee: Number(f.consultationFee) || 0, ...base };
    const r = await fetch("/api/diagnostic/doctors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) onDone(); else setErr(j.message || "Could not save");
  };
  return (
    <Modal title={mode === "link" ? "Registered doctor jora" : "Notun doctor (quick add)"} onClose={onClose}>
      {mode === "link" ? (
        <>
          <div className="flex gap-2"><input className={inp} placeholder="Naam ba license" value={q} onChange={(e) => setQ(e.target.value)} /><button onClick={search} className="rounded-xl bg-blue-600 px-4 text-sm font-bold text-white">Search</button></div>
          {cands.map((c) => (
            <button key={c.id} onClick={() => setPick(c)} className={`block w-full rounded-xl border p-2.5 text-left text-sm ${pick?.id === c.id ? "border-teal-500 bg-teal-50" : "border-slate-200"}`}>
              <span className="font-bold">{c.name}</span> <span className="text-xs text-slate-500">{c.specialty} · {c.license}</span>
            </button>
          ))}
        </>
      ) : (
        <>
          <input className={inp} placeholder="Full name" value={f.fullName} onChange={(e) => set("fullName", e.target.value)} />
          <input className={inp} placeholder="Degrees (MBBS, FCPS)" value={f.degrees} onChange={(e) => set("degrees", e.target.value)} />
          <input className={inp} placeholder="Specialty" value={f.specialty} onChange={(e) => set("specialty", e.target.value)} />
          <input className={inp} placeholder="Phone" value={f.phone} onChange={(e) => set("phone", e.target.value)} />
          <input type="number" className={inp} placeholder="Visit fee ৳" value={f.consultationFee} onChange={(e) => set("consultationFee", e.target.value)} />
        </>
      )}
      <input className={inp} placeholder="Room (optional)" value={f.room} onChange={(e) => set("room", e.target.value)} />
      <select className={inp} value={f.rentType} onChange={(e) => set("rentType", e.target.value)}>{Object.entries(RENT).map(([k, v]) => <option key={k} value={k}>Rent: {v}</option>)}</select>
      {f.rentType !== "FREE" && <input type="number" className={inp} placeholder="Rent amount ৳" value={f.rentAmount} onChange={(e) => set("rentAmount", e.target.value)} />}
      {err && <div className="text-sm text-rose-600">{err}</div>}
      <button disabled={mode === "link" && !pick} onClick={save} className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 py-2 font-semibold text-white shadow-lg shadow-blue-500/25 disabled:opacity-40">Add</button>
    </Modal>
  );
}
