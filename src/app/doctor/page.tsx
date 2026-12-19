"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Clock, User, Check, X, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import ProfileViewsCard from "@/components/doctor/ProfileViewsCard";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function DoctorDashboard() {
  const { t: tr } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const [doctor, setDoctor] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [greeting, setGreeting] = useState("Hello");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [today, setToday] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/doctor/my-appointments', { next: { revalidate: 10 } });
      const data = await res.json();
      
      if (res.ok && data.success) {
        setDoctor(data.doctor);
        setAppointments(data.appointments || []);
        setToday(data.today || new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date()));
        setError("");
      } else {
        setError(data.error || tr("px.8fc07bbb", "Failed to load profile"));
      }
    } catch (err) {
      setError(tr("px.e95b5c94", "Network error occurred"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) { router.push("/login"); return; }

    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", hour12: false }).format(new Date())) % 24;
    let text = "Good Morning";
    if (hour >= 12 && hour < 17) text = "Good Afternoon";
    else if (hour >= 17 && hour < 21) text = "Good Evening";
    else if (hour >= 21 || hour < 5) text = "Good Night";
    setGreeting(text);

    loadData();
  }, [user, authLoading, router]);

  const updateStatus = async (appointmentId: string, status: string) => {
    setNotice("");
    const res = await fetch('/api/doctor/appointments/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ appointmentId, status }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setNotice(d.message || "Update hoyni");
    }
    loadData();
  };

  if (authLoading || loading) {
    return <div className="p-10 text-center text-slate-500">{tr("px.19b03c0b", "Loading doctor dashboard...")}</div>;
  }

  if (error || !doctor) {
    return (
      <div className="p-6 max-w-md mx-auto mt-10 text-center">
        <div className="bg-red-50 border border-red-200 text-red-600 p-6 rounded-2xl mb-4 flex flex-col items-center">
          <AlertCircle size={40} className="mb-3" />
          <h2 className="font-bold text-lg mb-1">{tr("px.55bada84", "Profile Error")}</h2>
          <p className="text-sm">{error || tr("px.293cd78d", "Doctor profile not found for this account.")}</p>
          <p className="text-xs mt-2 text-red-500">{tr("px.bbf2713d", "Are you logged in with a Patient account instead?")}</p>
        </div>
      </div>
    );
  }

  const ACTIVE = ["REQUESTED", "CONFIRMED", "PATIENT_CONFIRMED", "RESCHEDULED"];
  const isExpired = (a: any) => !!today && a.date < today && ACTIVE.includes(a.status);
  const pending = appointments.filter(a => a.status === "REQUESTED" && !isExpired(a));
  const expiredCount = appointments.filter(isExpired).length;
  const confirmed = appointments.filter(a => ["CONFIRMED", "PATIENT_CONFIRMED"].includes(a.status) && !isExpired(a));
  const completed = appointments.filter(a => a.status === "COMPLETED");
  const initial = doctor.user?.name?.charAt(0).toUpperCase() || "D";

  const doctorName = (user?.role === 'DOCTOR_STAFF' ? (user?.name || 'Staff Member') : `Dr. ${doctor?.user?.name || 'Doctor'}`);

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto">
      <div className="mb-4"><ProfileViewsCard /></div>
      {/* Profile Banner */}
      <div className="bg-gradient-to-br from-blue-600 to-cyan-600 text-white rounded-3xl p-6 mb-6 shadow-lg">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-2xl font-bold border-2 border-white/30">
            {initial}
          </div>
          <div>
            <h1 className="text-xl font-bold">{greeting}, {doctorName}!</h1>
            <p className="text-blue-100 text-sm">{user?.role === 'DOCTOR_STAFF' ? (user?.staffRole || tr("px.a4730a22", "Staff")) : doctor.specialty}</p>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
            <p className="text-2xl font-bold">{pending.length}</p>
            <p className="text-[10px] text-blue-100 uppercase font-semibold">{tr("px.c26bf60f", "Requested")}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
            <p className="text-2xl font-bold">{confirmed.length}</p>
            <p className="text-[10px] text-blue-100 uppercase font-semibold">{tr("px.8cc7acb8", "Confirmed")}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 text-center border border-white/10">
            <p className="text-2xl font-bold">{completed.length}</p>
            <p className="text-[10px] text-blue-100 uppercase font-semibold">{tr("px.1798b3ba", "Completed")}</p>
          </div>
        </div>
      </div>

      {notice && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm font-medium">{notice}</div>}
      {expiredCount > 0 && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-100 text-amber-800 text-sm font-medium">
          ⏰ {expiredCount}টি পুরোনো appointment Expired — এগুলো locked, Accept/Reject করা যাবে না।{" "}
          <Link href="/doctor/appointments" className="underline font-bold">Past tab-e dekhen</Link>
        </div>
      )}

      {/* Appointment List */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-800">{tr("px.7e4b8506", "Recent Appointments")}</h2>
        <Link href="/doctor/appointments" className="text-sm text-blue-600 font-medium hover:underline">{tr("px.efd83559", "View All")}</Link>
      </div>

      {appointments.length === 0 ? (
        <div className="bg-white p-10 rounded-2xl text-center border-2 border-dashed border-slate-200 flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mb-4">
            <Calendar size={28} />
          </div>
          <h3 className="text-slate-800 font-bold text-lg mb-1">{tr("px.ce7c3dca", "No appointments yet")}</h3>
          <p className="text-slate-500 text-sm mb-6 max-w-xs">{tr("px.0594bb8e", "When patients book an appointment, it will appear here.")}</p>
          <button onClick={loadData} className="px-6 py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl hover:bg-slate-200 transition text-sm">
            {tr("px.56e3badc", "Refresh")}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {[...appointments].sort((x, y) => Number(isExpired(x)) - Number(isExpired(y)) || String(x.date).localeCompare(String(y.date))).slice(0, 5).map((apt) => (
            <div key={apt.id} className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                    <User size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{apt.patient?.name || apt.localPatient?.name || apt.walkInName || tr("px.de5c57ff", "Patient")}</h3>
                    <p className="text-xs text-slate-500">{apt.patient?.phone || apt.localPatient?.phone || apt.walkInPhone || ""}</p>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                  isExpired(apt) ? 'bg-red-100 text-red-700' :
                  apt.status === 'REQUESTED' ? 'bg-yellow-100 text-yellow-700' :
                  apt.status === 'CONFIRMED' || apt.status === 'PATIENT_CONFIRMED' ? 'bg-blue-100 text-blue-700' :
                  apt.status === 'CANCELLED' || apt.status === 'NO_SHOW' ? 'bg-slate-200 text-slate-600' :
                  'bg-green-100 text-green-700'
                }`}>
                  {isExpired(apt) ? "EXPIRED" : apt.status}
                </span>
              </div>
              
              <div className="flex items-center gap-4 text-xs text-slate-600 bg-slate-50 p-2 rounded-lg">
                <div className="flex items-center gap-1"><Calendar size={14} /> {apt.date}</div>
                <div className="flex items-center gap-1"><Clock size={14} /> {apt.time}</div>
              </div>

              {apt.status === "REQUESTED" && !isExpired(apt) && (
                <div className="flex gap-2 pt-2">
                  <button onClick={() => updateStatus(apt.id, "CONFIRMED")} className="flex-1 flex items-center justify-center gap-1 bg-green-600 text-white py-2 rounded-lg text-xs font-semibold hover:bg-green-700 transition">
                    <Check size={14} />{" "}{tr("px.bb54db51", "Accept")}
                  </button>
                  <button onClick={() => updateStatus(apt.id, "REJECTED")} className="flex-1 flex items-center justify-center gap-1 bg-red-50 text-red-600 py-2 rounded-lg text-xs font-semibold hover:bg-red-100 transition">
                    <X size={14} />{" "}{tr("px.2b03b592", "Reject")}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
