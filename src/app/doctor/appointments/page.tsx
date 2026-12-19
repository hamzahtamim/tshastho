"use client";

// Appointments — Today / Upcoming / Past (Asia/Dhaka date server theke).
// Card-e: patient, phone, serial, chamber, type (video/in-person), fee +
// payment status, symptoms. Action: accept/reject, reschedule, cancel
// (karon shoho), complete (shudhu aj), no-show, collect cash, video join,
// prescription (thakle dekha, na thakle notun — appointmentId prefill).
// Past appointment PURAPURI locked: accept/complete/reschedule/collect/
// cancel/no-show shob bondho (server-o enforce kore) — shudhu Rx dekha jay.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar, Clock, User, CheckCircle, XCircle, Search, DollarSign,
  RefreshCw, Video, MapPin, FileText, FilePlus, Phone, Ban, UserX, Hash,
} from "lucide-react";
import { useT } from "@/i18n/doctor-extra";

type Tab = "TODAY" | "UPCOMING" | "PAST";
const ACTIVE = ["REQUESTED", "CONFIRMED", "PATIENT_CONFIRMED", "RESCHEDULED"];
const CONFIRMED_LIKE = ["CONFIRMED", "PATIENT_CONFIRMED", "RESCHEDULED"];

const money = (n: any) => "৳" + Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });

export default function DoctorAppointmentsPage() {
  const T = useT();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("TODAY");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reschedule, setReschedule] = useState<{ id: string; date: string; time: string } | null>(null);
  const [cancelFor, setCancelFor] = useState<{ id: string; reason: string } | null>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/doctor/my-appointments", { credentials: "include" });
      const data = await res.json();
      if (data.success) {
        setAppointments(data.appointments || []);
        setToday(data.today || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date()));
        setError("");
      } else {
        setError(data.error || "Failed to load appointments");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const act = async (appointmentId: string, status: string, extra: any = {}) => {
    setBusyId(appointmentId); setError(""); setNotice("");
    try {
      const res = await fetch("/api/doctor/appointments/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ appointmentId, status, ...extra }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.message || "Failed"); return false; }
      await load();
      return true;
    } catch {
      setError("Network error"); return false;
    } finally {
      setBusyId("");
    }
  };

  const collectCash = async (apt: any) => {
    if (!confirm(`${T("Collect Cash")} ${money(apt.consultationFee)}?`)) return;
    setBusyId(apt.id); setError("");
    try {
      const res = await fetch(`/api/appointments/${apt.id}/collect-cash`, {
        method: "POST", credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error || "Failed"); return; }
      setNotice("✅ " + T("Collect Cash"));
      await load();
    } catch {
      setError("Network error");
    } finally {
      setBusyId("");
    }
  };

  const nameOf = (a: any) =>
    a.patient?.name || a.localPatient?.name || a.walkInName || T("Patient");
  const phoneOf = (a: any) =>
    a.patient?.phone || a.localPatient?.phone || a.walkInPhone || "";

  const groups = useMemo(() => {
    const g: Record<Tab, any[]> = { TODAY: [], UPCOMING: [], PAST: [] };
    for (const a of appointments) {
      if (!today || a.date === today) g.TODAY.push(a);
      else if (a.date > today) g.UPCOMING.push(a);
      else g.PAST.push(a);
    }
    const byWhen = (x: any, y: any) =>
      x.date === y.date ? String(x.time).localeCompare(String(y.time)) : x.date < y.date ? -1 : 1;
    g.TODAY.sort(byWhen); g.UPCOMING.sort(byWhen);
    g.PAST.sort((x, y) => byWhen(y, x));
    return g;
  }, [appointments, today]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups[tab].filter((a) => {
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (!q) return true;
      return nameOf(a).toLowerCase().includes(q) || phoneOf(a).includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, tab, statusFilter, search]);

  const pendingCount = appointments.filter(
    (a) => a.status === "REQUESTED" && today && a.date >= today
  ).length;
  const unpaidToday = groups.TODAY
    .filter((a) => a.paymentStatus !== "PAID" && ACTIVE.includes(a.status))
    .reduce((s, a) => s + Number(a.consultationFee || 0), 0);

  const statusBadge = (a: any) => {
    if (today && a.date < today && ACTIVE.includes(a.status))
      return { label: a.status === "REQUESTED" ? T("Expired request") : T("Expired"), cls: "bg-red-100 text-red-700" };
    const map: Record<string, [string, string]> = {
      REQUESTED: [T("Requested"), "bg-amber-100 text-amber-700"],
      CONFIRMED: [T("Confirmed"), "bg-blue-100 text-blue-700"],
      PATIENT_CONFIRMED: [T("Confirmed"), "bg-blue-100 text-blue-700"],
      RESCHEDULED: [T("Rescheduled"), "bg-purple-100 text-purple-700"],
      COMPLETED: [T("Completed"), "bg-green-100 text-green-700"],
      CANCELLED: [T("Cancelled"), "bg-red-100 text-red-700"],
      NO_SHOW: [T("No-show"), "bg-slate-200 text-slate-600"],
    };
    const m = map[a.status] || [a.status, "bg-slate-100 text-slate-700"];
    return { label: m[0], cls: m[1] };
  };

  const btn = "flex-1 min-w-[104px] flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition disabled:opacity-50";

  const renderCard = (apt: any) => {
    const isPast = today && apt.date < today;
    const isToday = apt.date === today;
    const isVideo = apt.slotType === "ONLINE";
    const badge = statusBadge(apt);
    const busy = busyId === apt.id;
    const rxId = apt.prescription?.id || apt.prescriptionId;
    const paid = apt.paymentStatus === "PAID";

    return (
      <div key={apt.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex justify-between items-start mb-3 gap-2">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
              <User className="text-blue-600" size={18} />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-slate-900 truncate">{nameOf(apt)}</div>
              {phoneOf(apt) && (
                <a href={`tel:${phoneOf(apt)}`} className="text-xs font-bold text-blue-700 flex items-center gap-1">
                  <Phone size={11} /> {phoneOf(apt)}
                </a>
              )}
            </div>
          </div>
          <span className={`px-2 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${badge.cls}`}>
            {badge.label}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold ${isVideo ? "bg-violet-100 text-violet-700" : "bg-teal-100 text-teal-700"}`}>
            {isVideo ? <Video size={12} /> : <MapPin size={12} />}
            {isVideo ? T("Video") : T("In-person")}
          </span>
          {apt.serialNo != null && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700">
              <Hash size={12} /> {T("Serial")} {apt.serialNo}
            </span>
          )}
          {apt.isReportVisit && (
            <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700">
              {T("Report visit")} · {T("Free")}
            </span>
          )}
          <span className={`px-2 py-1 rounded-lg text-[11px] font-bold ${paid ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
            {T("Fee")} {money(apt.feeCollected ?? apt.consultationFee)} · {paid ? T("Paid") : T("Unpaid")}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
          <div className="bg-slate-50 p-2 rounded-lg flex items-center gap-1.5">
            <Calendar size={12} className="text-slate-500" />
            <span className="font-semibold text-slate-800">{apt.date}</span>
          </div>
          <div className="bg-slate-50 p-2 rounded-lg flex items-center gap-1.5">
            <Clock size={12} className="text-slate-500" />
            <span className="font-semibold text-slate-800">{apt.time}</span>
          </div>
        </div>

        {!isVideo && (apt.chamberName || apt.chamberAddress) && (
          <div className="text-xs text-slate-600 mb-3 flex items-start gap-1.5">
            <MapPin size={13} className="text-slate-400 mt-0.5 shrink-0" />
            <span>
              <span className="font-bold text-slate-800">{apt.chamberName || T("Chamber")}</span>
              {apt.chamberAddress ? ` — ${apt.chamberAddress}` : ""}
            </span>
          </div>
        )}

        {apt.symptoms && (
          <div className="text-xs text-slate-600 bg-amber-50 p-2 rounded-lg mb-3">
            <span className="font-medium">{T("Symptoms")}:</span> {apt.symptoms}
          </div>
        )}
        {apt.consultationNotes && apt.status === "COMPLETED" && (
          <div className="text-xs text-slate-600 bg-green-50 p-2 rounded-lg mb-3">{apt.consultationNotes}</div>
        )}
        {apt.cancelReason && apt.status === "CANCELLED" && (
          <div className="text-xs text-red-600 bg-red-50 p-2 rounded-lg mb-3">{apt.cancelReason}</div>
        )}

        {isPast && ACTIVE.includes(apt.status) && (
          <div className="text-[11px] font-semibold text-slate-500 bg-slate-50 border border-slate-100 p-2 rounded-lg mb-3">
            🔒 {T("Past appointment - actions locked")}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {!isPast && apt.status === "REQUESTED" && (
            <>
              <button disabled={busy} onClick={() => act(apt.id, "CONFIRMED")} className={`${btn} bg-blue-600 text-white hover:bg-blue-700`}>
                <CheckCircle size={14} /> {T("Accept")}
              </button>
              <button disabled={busy} onClick={() => setCancelFor({ id: apt.id, reason: "" })} className={`${btn} bg-white text-red-600 border border-red-200 hover:bg-red-50`}>
                <XCircle size={14} /> {T("Reject")}
              </button>
            </>
          )}

          {!isPast && ACTIVE.includes(apt.status) && (
            <button disabled={busy} onClick={() => setReschedule({ id: apt.id, date: apt.date, time: apt.time })} className={`${btn} bg-purple-50 text-purple-600 border border-purple-200 hover:bg-purple-100`}>
              <RefreshCw size={14} /> {T("Reschedule")}
            </button>
          )}

          {isVideo && ACTIVE.includes(apt.status) && !isPast && (
            <Link
              href={apt.telemedicine?.id ? `/telemedicine/${apt.telemedicine.id}` : "/doctor/telemedicine"}
              className={`${btn} bg-violet-600 text-white hover:bg-violet-700`}
            >
              <Video size={14} /> {T("Join Video")}
            </Link>
          )}

          {!paid && !isVideo && !isPast && ACTIVE.includes(apt.status) && Number(apt.consultationFee) > 0 && (
            <button disabled={busy} onClick={() => collectCash(apt)} className={`${btn} bg-amber-500 text-white hover:bg-amber-600`}>
              <DollarSign size={14} /> {T("Collect Cash")} ({money(apt.consultationFee)})
            </button>
          )}

          {isToday && CONFIRMED_LIKE.includes(apt.status) && (
            <button disabled={busy} onClick={() => act(apt.id, "COMPLETED")} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>
              <CheckCircle size={14} /> {T("Mark Completed")}
            </button>
          )}

          {!isPast && !isFutureDate(apt.date, today) && CONFIRMED_LIKE.includes(apt.status) && (
            <button disabled={busy} onClick={() => { if (confirm(T("Mark No-show") + "?")) act(apt.id, "NO_SHOW"); }} className={`${btn} bg-white text-slate-600 border border-slate-200 hover:bg-slate-50`}>
              <UserX size={14} /> {T("Mark No-show")}
            </button>
          )}

          {!isPast && ACTIVE.includes(apt.status) && apt.status !== "REQUESTED" && (
            <button disabled={busy} onClick={() => setCancelFor({ id: apt.id, reason: "" })} className={`${btn} bg-white text-red-600 border border-red-200 hover:bg-red-50`}>
              <Ban size={14} /> {T("Cancel appointment")}
            </button>
          )}

          {rxId ? (
            <Link href={`/doctor/prescriptions/${rxId}`} className={`${btn} bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100`}>
              <FileText size={14} /> {T("View Prescription")}
            </Link>
          ) : (
            (CONFIRMED_LIKE.includes(apt.status) || apt.status === "COMPLETED") && (
              <Link href={`/doctor/prescriptions/new?appointmentId=${apt.id}`} className={`${btn} bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100`}>
                <FilePlus size={14} /> {T("New Prescription")}
              </Link>
            )
          )}
        </div>
      </div>
    );
  };

  if (loading) return <div className="p-10 text-center text-slate-500">{T("Loading appointments...")}</div>;

  const tabs: { k: Tab; label: string; count: number }[] = [
    { k: "TODAY", label: T("Today"), count: groups.TODAY.length },
    { k: "UPCOMING", label: T("Upcoming"), count: groups.UPCOMING.length },
    { k: "PAST", label: T("Past"), count: groups.PAST.length },
  ];
  const statusChips = ["ALL", "REQUESTED", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"];

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto pb-24">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{T("Appointments")}</h1>
          <p className="text-slate-500 text-sm">
            {today} · {pendingCount} {T("pending requests")}
            {unpaidToday > 0 ? ` · ${money(unpaidToday)} ${T("unpaid today")}` : ""}
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder={T("Search patient name or phone...")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm shadow-sm"
          />
        </div>
      </div>

      {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm font-medium">{error}</div>}
      {notice && <div className="mb-4 p-3 rounded-xl bg-green-50 border border-green-100 text-green-700 text-sm font-medium">{notice}</div>}

      <div className="flex gap-2 mb-3">
        {tabs.map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k)}
            className={`flex-1 px-4 py-3 rounded-2xl text-sm font-bold transition ${
              tab === t.k ? "bg-blue-600 text-white shadow-md shadow-blue-200" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {t.label}
            <span className={`ml-2 inline-flex items-center justify-center min-w-5 h-5 px-1 text-[10px] rounded-full ${tab === t.k ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600"}`}>
              {t.count}
            </span>
          </button>
        ))}
      </div>

      <div className="flex overflow-x-auto gap-2 pb-2 mb-5 scrollbar-hide">
        {statusChips.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              statusFilter === s ? "bg-slate-800 text-white" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {s === "ALL" ? T("All") : s === "NO_SHOW" ? T("No-show") : T(s.charAt(0) + s.slice(1).toLowerCase())}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl text-center border-2 border-dashed border-slate-200 flex flex-col items-center">
          <Calendar size={32} className="text-slate-300 mb-3" />
          <h3 className="text-slate-800 font-bold text-lg">{T("No appointments here")}</h3>
          {tab === "TODAY" && groups.UPCOMING.length > 0 && (
            <button onClick={() => setTab("UPCOMING")} className="mt-4 px-5 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl">
              {T("Upcoming")} ({groups.UPCOMING.length})
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{visible.map(renderCard)}</div>
      )}

      {reschedule && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-800 mb-4">{T("Reschedule")}</h3>
            <label className="block text-sm font-bold text-slate-700 mb-1">{T("New date")}</label>
            <input type="date" min={today} value={reschedule.date}
              onChange={(e) => setReschedule({ ...reschedule, date: e.target.value })}
              className="w-full p-3 border border-slate-200 rounded-xl mb-3" />
            <label className="block text-sm font-bold text-slate-700 mb-1">{T("New time")}</label>
            <input type="time" value={reschedule.time}
              onChange={(e) => setReschedule({ ...reschedule, time: e.target.value })}
              className="w-full p-3 border border-slate-200 rounded-xl" />
            <div className="flex gap-3 pt-5">
              <button onClick={() => setReschedule(null)} className="flex-1 py-3 text-slate-600 font-bold bg-slate-100 rounded-xl">{T("Close")}</button>
              <button
                disabled={busyId === reschedule.id}
                onClick={async () => {
                  const ok = await act(reschedule.id, "RESCHEDULED", { newDate: reschedule.date, newTime: reschedule.time });
                  if (ok) setReschedule(null);
                }}
                className="flex-1 py-3 text-white font-bold bg-purple-600 rounded-xl disabled:opacity-50"
              >
                {T("Reschedule")}
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelFor && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-slate-800 mb-4">{T("Cancel appointment")}</h3>
            <label className="block text-sm font-bold text-slate-700 mb-1">{T("Reason (optional)")}</label>
            <textarea value={cancelFor.reason} rows={3}
              onChange={(e) => setCancelFor({ ...cancelFor, reason: e.target.value })}
              className="w-full p-3 border border-slate-200 rounded-xl" />
            <div className="flex gap-3 pt-5">
              <button onClick={() => setCancelFor(null)} className="flex-1 py-3 text-slate-600 font-bold bg-slate-100 rounded-xl">{T("Close")}</button>
              <button
                disabled={busyId === cancelFor.id}
                onClick={async () => {
                  const ok = await act(cancelFor.id, "CANCELLED", { reason: cancelFor.reason || undefined });
                  if (ok) setCancelFor(null);
                }}
                className="flex-1 py-3 text-white font-bold bg-red-600 rounded-xl disabled:opacity-50"
              >
                {T("Confirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function isFutureDate(date: string, today: string) {
  return !!today && date > today;
}
