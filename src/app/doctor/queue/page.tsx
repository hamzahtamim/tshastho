"use client";
import { useT } from "@/i18n/doctor-extra";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Play, Check, Clock, RefreshCw, UserCheck, Stethoscope, Search, Users } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const card = "bg-white rounded-3xl border border-slate-100 p-4 shadow-sm";
const PAGE = 50;
const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 bg-white";
const chip = (on: boolean) => "px-3 py-1.5 rounded-full text-xs font-bold border transition " + (on ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white border-transparent shadow" : "bg-white text-slate-600 border-slate-200");
const dhakaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
const DEAD = ["CANCELLED", "NO_SHOW"];

export default function QueuePage() {
  const { t: tr } = useLanguage();
  const T = useT();
  const router = useRouter();
  const [date, setDate] = useState(dhakaToday);
  const [serials, setSerials] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [schedId, setSchedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const [lastUpd, setLastUpd] = useState<Date | null>(null);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim().toLowerCase()), 150); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setVisible(PAGE); }, [dq, date, schedId]);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/doctor/reception/serial?date=" + date, { credentials: "include" });
      const d = await r.json();
      setSerials(d.serials || []);
      setSchedules(d.schedules || []);
      setSchedId((cur) => cur && (d.schedules || []).some((s: any) => s.id === cur) ? cur : ((d.schedules || [])[0]?.id || ""));
    } catch {}
    setLoading(false);
    setLastUpd(new Date());
  }, [date]);

  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);

  const { list, waiting, done, absent, arrived, next, waitingRest, doneShown } = useMemo(() => {
    const list = serials.filter((s) => !schedId || s.scheduleId === schedId);
    const waiting = list.filter((s) => !DEAD.includes(s.status) && s.status !== "COMPLETED");
    const done = list.filter((s) => s.status === "COMPLETED");
    const absent = list.filter((s) => DEAD.includes(s.status));
    const arrived = waiting.filter((s) => s.arrivedAt);
    const next = arrived[0] || waiting[0];
    const match = (s: any) => !dq || (s.name + " " + (s.phone || "") + " " + s.serialNo).toLowerCase().includes(dq);
    return { list, waiting, done, absent, arrived, next, waitingRest: waiting.filter((s) => s.id !== next?.id && match(s)), doneShown: done.filter(match) };
  }, [serials, schedId, dq]);

  const patch = async (id: string, action: string) => {
    const r = await fetch("/api/doctor/reception/serial", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ id, action }) });
    return r.json().catch(() => ({}));
  };

  const open = async (s: any) => {
    if (date < dhakaToday()) { alert(T("Past date locked")); return; }
    setBusy(s.id);
    try {
      await patch(s.id, "START");
      const d = await patch(s.id, "LINK_PATIENT");
      if (d.onlinePatientId) router.push("/doctor/prescriptions/new?patientId=" + d.onlinePatientId + "&appointmentId=" + s.id);
      else if (d.localPatientId) router.push("/doctor/local-rx/new?patientId=" + d.localPatientId);
      else alert(d.message || d.error || T("Failed"));
    } catch { alert(T("Internet lagbe")); }
    setBusy("");
  };

  const isPastDay = date < dhakaToday();
  const finish = async (s: any) => {
    if (isPastDay) { alert(T("Past date locked")); return; }
    if (!confirm(T("Ei rogi-r dekha shesh?"))) return;
    setBusy(s.id);
    try {
      if (s.source === "ONLINE") {
        const r = await fetch("/api/doctor/appointments/update", { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify({ appointmentId: s.id, status: "COMPLETED" }) });
        if (!r.ok) { const d = await r.json().catch(() => ({})); alert(d.message || T("Failed")); }
      } else {
        const d = await patch(s.id, "DONE");
        if (d && d.success === false) alert(d.message || T("Failed"));
      }
    } catch { alert(T("Internet lagbe")); }
    setBusy(""); load();
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-teal-500 text-white px-4 pt-4 pb-5 shadow-lg">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="p-2 bg-white/15 hover:bg-white/25 rounded-xl"><ArrowLeft size={20} /></button>
            <div className="flex-1 min-w-0">
              <h1 className="font-extrabold text-lg leading-tight">{T("Queue")}</h1>
              <p className="text-xs text-blue-100">{lastUpd ? T("Updated") + " " + lastUpd.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : T("Live serial queue")}</p>
            </div>
            <button onClick={load} className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25"><RefreshCw size={16} /></button>
          </div>
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[[T("Opekkhay"), waiting.length], [T("Chamber-e"), arrived.length], [T("Dekha shesh"), done.length], [T("cancel/no-show"), absent.length]].map(([l, v]: any) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-2xl px-3 py-2.5 border border-white/20 min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-100 truncate">{l}</div>
                <div className="text-lg font-extrabold leading-tight">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        <div className="sticky top-0 z-30 bg-slate-50/95 backdrop-blur py-2 -mt-2 flex gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-4 py-3 border border-slate-300 rounded-2xl text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none bg-white shrink-0 shadow-sm" />
          <div className="relative flex-1 min-w-0">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T("Naam ba serial diye khujun...")} className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" />
          </div>
        </div>
        {schedules.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {schedules.map((s) => (<button key={s.id} onClick={() => setSchedId(s.id)} className={chip(schedId === s.id)}>{s.chamber?.name || T("Session")} {s.startTime}-{s.endTime}</button>))}
          </div>
        )}

        {loading && list.length === 0 && [1, 2, 3].map((i) => (<div key={i} className="bg-white rounded-3xl border border-slate-100 p-4 shadow-sm animate-pulse space-y-2"><div className="h-4 bg-slate-200 rounded-full w-1/2" /><div className="h-3 bg-slate-100 rounded-full w-1/3" /></div>))}
        {!loading && list.length === 0 && (
          <div className={card + " text-center py-10"}>
            <Users size={40} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-500">{T("Ei tarikhe kono serial nei.")}</p>
          </div>
        )}
        {!loading && dq && waitingRest.length === 0 && doneShown.length === 0 && list.length > 0 && (
          <div className={card + " text-center py-8"}>
            <Search size={32} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-semibold text-slate-500">{T("Kichu pawa jay ni")}</p>
            <button onClick={() => setQ("")} className="mt-3 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold">{T("Filter clear korun")}</button>
          </div>
        )}

        {next && (
          <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 shadow-lg">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">{T("Porer rogi")}</div>
            <div className="flex items-center gap-4 mt-2">
              <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center text-3xl font-bold">{next.serialNo}</div>
              <div className="min-w-0 flex-1">
                <div className="text-lg font-bold truncate flex items-center gap-2">{next.name}{next.isReportVisit && <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-400 text-white shrink-0">{T("Report")}</span>}</div>
                <div className="text-xs opacity-80">~{next.time} · {next.source}{next.arrivedAt ? " · " + T("Chamber-e") : " · " + T("Ekhono ashe ni")}</div>
              </div>
            </div>
            <button disabled={busy === next.id} onClick={() => open(next)} className="mt-4 w-full py-3 rounded-xl bg-white text-blue-700 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"><Play size={16} /> {T("Dekhte shuru korun (Rx)")}</button>
          </div>
        )}

        {waitingRest.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-400">{T("Opekkhay")}</div>
            {waitingRest.slice(0, visible).map((s) => (
              <div key={s.id} className={card + " flex items-center gap-3"}>
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold shrink-0">{s.serialNo}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-800 truncate flex items-center gap-2">{s.name}{s.isReportVisit && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 shrink-0">{T("Report")}</span>}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-2"><Clock size={11} /> ~{s.time}{s.arrivedAt && <span className="flex items-center gap-1 text-emerald-600 font-bold"><UserCheck size={11} /> {T("Chamber-e")}</span>}</div>
                </div>
                <button disabled={busy === s.id} onClick={() => open(s)} className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-1"><Stethoscope size={13} />{" "}{tr("px.6f31b584", "Rx")}</button>
                <button disabled={busy === s.id} onClick={() => finish(s)} className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700"><Check size={14} /></button>
              </div>
            ))}
          </div>
        )}

        {doneShown.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-400">{T("Dekha shesh")}</div>
            {doneShown.slice(0, visible).map((s) => (<div key={s.id} className={card + " flex items-center gap-3 opacity-70"}><div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">{s.serialNo}</div><div className="font-semibold text-slate-700 truncate flex-1">{s.name}</div><Check size={16} className="text-emerald-600" /></div>))}
          </div>
        )}
        {(waitingRest.length > visible || doneShown.length > visible) && (
          <button onClick={() => setVisible((v) => v + PAGE)} className="w-full py-3 rounded-2xl bg-white border border-slate-200 text-sm font-bold text-blue-700 shadow-sm">{T("Aro dekhan")}</button>
        )}
        {absent.length > 0 && <p className="text-center text-xs text-slate-400">{absent.length} {T("cancel/no-show")}</p>}
      </div>
    </div>
  );
}
