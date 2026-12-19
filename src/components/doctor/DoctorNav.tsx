"use client";
import { useT } from "@/i18n/doctor-extra";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { Bell, LayoutDashboard, Calendar, Video, MessageSquare, MapPin, Users, FilePlus, FileText, Award, UserPlus, Clock, Building, UserCheck, ShieldAlert, Footprints, DollarSign, CreditCard, QrCode, User, Menu, X, LogOut, CheckCircle, XCircle, Star, Settings, Wallet, Crown, ClipboardList } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function DoctorNav() {
  const T = useT();
  const { t: tr } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const { user, loading: authLoading } = useAuth();
  const { unread, loading: notifLoading } = useNotifications();
  const [kycStatus, setKycStatus] = useState<string | null>(null); // null = ekhono jana nei, "PENDING" flash na
  const [adminNote, setAdminNote] = useState<string | null>(null);

  const mainLinks = [
    { name: "Dashboard", href: "/doctor", icon: LayoutDashboard },
    { name: "Appointments", href: "/doctor/appointments", icon: Calendar },
    { name: "Patients", href: "/doctor/patients", icon: Users },
    { name: "Messages", href: "/doctor/chat", icon: MessageSquare },
  ];

  const menuCategories = [
    {
      title: "Clinical",
      links: [
        { name: "Telemedicine", href: "/doctor/telemedicine", icon: Video },
        { name: "Queue", href: "/doctor/queue", icon: UserCheck },
        { name: "Reception", href: "/doctor/reception", icon: UserPlus },
        { name: "Local Practice", href: "/doctor/local-practice", icon: MapPin },
        { name: "New Local Rx", href: "/doctor/local-rx/new", icon: FilePlus },
        { name: "Local Rx", href: "/doctor/local-rx", icon: FileText },
        { name: "Local Patients", href: "/doctor/local-patients", icon: Users },
        { name: "New Prescription", href: "/doctor/prescriptions/new", icon: FilePlus },
        { name: "Online Rx", href: "/doctor/prescriptions", icon: FileText },
        { name: "Rx Templates", href: "/doctor/prescription-templates", icon: FileText },
      ]
    },
    {
      title: "Practice Management",
      links: [
        { name: "Chambers", href: "/doctor/chambers", icon: Building },
        { name: "Hospital Requests", href: "/doctor/hospital-requests", icon: Building },
        { name: "Schedule", href: "/doctor/schedule", icon: Calendar },
        { name: "Staff", href: "/doctor/staff", icon: UserCheck },
        { name: "Attendance", href: "/doctor/staff-attendance", icon: UserCheck },
        { name: "Attendance Report", href: "/doctor/staff-attendance/report", icon: ClipboardList },
        { name: "Attendance Rules", href: "/doctor/attendance-rules", icon: ShieldAlert },
        { name: "Staff HR", href: "/doctor/hr", icon: UserCheck },
        { name: "Chamber Report", href: "/doctor/chambers/report", icon: Building },
        { name: "Walk-in Earnings", href: "/doctor/walk-in-earnings", icon: Footprints },
        { name: "Visits & Commission", href: "/doctor/visits", icon: DollarSign },
        { name: "Agents", href: "/doctor/agents", icon: UserCheck },
      ]
    },
    {
      title: "Finance & Settings",
      links: [
        { name: "Earnings", href: "/doctor/earnings", icon: DollarSign },
        { name: "Payouts", href: "/doctor/payouts", icon: CreditCard },
        { name: "Payout Methods", href: "/doctor/payout-methods", icon: Wallet },
        { name: "Subscription", href: "/doctor/subscribe", icon: Crown },
        { name: "Referrals", href: "/doctor/referrals", icon: UserPlus },
        { name: "Certificates", href: "/doctor/certificates", icon: Award },
        { name: "Follow-ups", href: "/doctor/follow-ups", icon: Clock },
        { name: "My Code", href: "/doctor/referral", icon: QrCode },
        { name: "Practice Settings", href: "/doctor/practice-settings", icon: Building },
        { name: "Reviews", href: "/doctor/reviews", icon: Star },
        { name: "Profile & KYC", href: "/doctor/profile", icon: User },
        { name: "Settings", href: "/doctor/settings", icon: Settings },
      ]
    }
  ];

  const authPending = authLoading || !user;
  const isStaff = user?.role === 'DOCTOR_STAFF';
  const perms = (user?.permissions as any) || {};

  const filteredMainLinks = authPending ? [] : mainLinks.filter((link: any) => {
    if (!isStaff) return true;
    if (link.name === 'Appointments') return perms.canViewAppointments !== false;
    if (link.name === 'Patients') return perms.canViewPatients === true;
    return true;
  });

  const filteredMenuCategories = authPending ? [] : menuCategories.map((cat: any) => {
    if (!isStaff) return cat;
    if (cat.title === 'Finance & Settings') return null;
    if (cat.title === 'Practice Management') return null;

    if (cat.title === 'Clinical') {
       if (isStaff) {
         let staffLinks = [];
         if (perms.canViewAppointments !== false) {
           staffLinks.push({ name: "Telemedicine", href: "/doctor/telemedicine", icon: Video });
          staffLinks.push({ name: "Reception", href: "/doctor/reception", icon: UserPlus });
         }
         staffLinks.push({ name: 'Logout', href: '/login', icon: LogOut });
         return { title: 'Staff Settings', links: staffLinks };
       }
       let links = cat.links.filter((l: any) => ['New Prescription', 'Online Rx', 'Rx Templates'].includes(l.name));
       if (!perms.canCreateLocalRx) links = [];
       return { ...cat, links };
    }
    return cat;
  }).filter((cat: any) => cat && cat.links.length > 0);

  let displayName = user?.name || '';
  if (user && !isStaff && displayName && !displayName.toLowerCase().includes('doctor')) {
    displayName = 'Dr. ' + displayName;
  }

  useEffect(() => {
    if (!isMenuOpen) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setIsMenuOpen(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [isMenuOpen]);

  useEffect(() => {
    if (user && !isStaff) {
      fetch('/api/doctor/update-profile', { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
          if (data.doctor && data.doctor.verificationStatus) {
            setKycStatus(data.doctor.verificationStatus);
            setAdminNote(data.doctor.adminNote || data.kyc?.adminNote || null);
          }
        })
        .catch(console.error);
    }
  }, [user, isStaff]);

  return (
    <>
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6 overflow-x-auto scrollbar-hide h-full">
            <span className="text-xl font-black text-blue-600 hidden sm:block">{tr("px.0050a65c", "Tshastho")}</span>
            <div className="flex items-center gap-1 h-full">
              {authPending && [0, 1, 2, 3].map((i) => (
                <span key={i} aria-hidden className="h-8 w-20 shrink-0 animate-pulse rounded-lg bg-slate-200" />
              ))}
              {filteredMainLinks.map((link: any) => {
                const isActive = pathname === link.href || (link.href !== '/doctor' && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.name}
                    href={link.href}
                    className={`flex items-center gap-2 px-3 h-full text-sm font-medium border-b-2 transition-colors ${isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                  >
                    <link.icon size={18} />
                    <span className="hidden sm:block">{T(link.name)}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              aria-haspopup="menu" aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
              className="p-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl transition flex items-center gap-2 text-sm font-semibold"
            >
              <Menu size={20} />
              <span className="hidden sm:block">{tr("px.57f5f5ef", "Menu")}</span>
            </button>
            <Link
              href="/doctor/notifications"
              aria-label={tr("px.753a22b2", "Notifications")}
              className="relative p-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl transition"
            >
              <Bell size={20} />
              {notifLoading ? (<span className="absolute -top-1 -right-1 h-4 w-4 animate-pulse rounded-full bg-slate-200" aria-hidden />) : unread > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center border-2 border-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <button
              onClick={() => setConfirmLogout(true)}
              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition"
              title={tr("px.e43d612e", "Logout")}
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </nav>

      {/* KYC warning banner — every panel page. Not VERIFIED = not publicly
          bookable (no slots/fee/booking), whatever the subscription state. */}
      {!isStaff && kycStatus && kycStatus !== 'VERIFIED' && (
        <div
          role="alert"
          className={kycStatus === 'REJECTED'
            ? "border-b border-red-200 bg-red-50"
            : "border-b border-amber-200 bg-amber-50"}
        >
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
            <ShieldAlert size={17} className={kycStatus === 'REJECTED' ? "shrink-0 text-red-600" : "shrink-0 text-amber-600"} />
            <p className={kycStatus === 'REJECTED' ? "font-semibold text-red-800" : "font-semibold text-amber-800"}>
              {kycStatus === 'REJECTED'
                ? "KYC Rejected — আপনার প্রোফাইলে অনলাইন বুকিং বন্ধ আছে। সঠিক BMDC License / NID আবার upload করুন, admin re-review করবে।"
                : kycStatus === 'UNDER_REVIEW'
                  ? "KYC Under Review — admin approve না করা পর্যন্ত অনলাইন বুকিং বন্ধ থাকবে।"
                  : "KYC Pending — BMDC License / NID upload করে যাচাই সম্পন্ন করুন। Approve না হলে অনলাইন বুকিং চালু হবে না।"}
              {adminNote ? <span className="block text-xs font-medium opacity-80">Admin note: {adminNote}</span> : null}
            </p>
            <Link
              href="/doctor/profile"
              className={kycStatus === 'REJECTED'
                ? "ml-auto shrink-0 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                : "ml-auto shrink-0 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"}
            >
              Profile &amp; KYC
            </Link>
          </div>
        </div>
      )}

      {isMenuOpen && (
        <div className="fixed inset-0 z-[10050] flex justify-end">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMenuOpen(false)}
          ></div>

          <div className="relative w-full max-w-sm bg-slate-50 h-full shadow-2xl flex flex-col animate-slide-in-right overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 p-4 flex items-center justify-between z-10">
              <h2 className="text-lg font-bold text-slate-800">{tr("px.1f97c74f", "Doctor Menu")}</h2>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-2 bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-full transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4 space-y-6 pb-20">
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                {authPending ? (
                  <div aria-hidden className="h-14 w-14 shrink-0 animate-pulse rounded-full bg-slate-200" />
                ) : (
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-inner overflow-hidden shrink-0">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={tr("px.7631b26e", "Avatar")} className="w-full h-full object-cover" />
                    ) : (
                      user?.name?.charAt(0).toUpperCase() || <User size={22} />
                    )}
                  </div>
                )}
                <div>
                  {authPending ? (
                    <>
                      <div aria-hidden className="h-5 w-32 animate-pulse rounded bg-slate-200" />
                      <div aria-hidden className="mt-2 h-3 w-20 animate-pulse rounded bg-slate-200" />
                    </>
                  ) : (
                    <>
                      <h3 className="font-bold text-slate-800 text-lg">{displayName}</h3>
                      <p className="text-xs text-slate-500 font-medium mb-1.5">
                        {isStaff ? (user?.staffRole || tr("px.a4730a22", "Staff")) : tr("px.987688f6", "Medicine Specialist")}
                      </p>
                    </>
                  )}
                  {!isStaff && (
                    <>
                      {kycStatus === 'VERIFIED' && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle size={10} />{" "}{tr("px.f096633c", "KYC Verified")}
                        </span>
                      )}
                      {kycStatus === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-red-100 text-red-700">
                          <XCircle size={10} />{" "}{tr("px.5f37719e", "KYC Rejected")}
                        </span>
                      )}
                      {kycStatus === 'UNDER_REVIEW' && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-blue-100 text-blue-700">
                          <Clock size={10} />{" "}KYC Under Review
                        </span>
                      )}
                      {kycStatus === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-700">
                          <Clock size={10} />{" "}{tr("px.4fa26ec6", "KYC Pending")}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>

              {filteredMenuCategories.map((category: any, idx: number) => (
                <div key={idx}>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-2">{T(category.title)}</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {category.links.map((link: any) => {
                      const isActive = pathname === link.href || pathname.startsWith(link.href + '/');
                      return (
                        <Link
                          key={link.name}
                          href={link.href}
                          onClick={() => setIsMenuOpen(false)}
                          className={`flex flex-col items-start gap-2 p-3 rounded-xl transition ${isActive ? 'bg-blue-600 text-white shadow-md' : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200 shadow-sm'}`}
                        >
                          <link.icon size={20} className={isActive ? "text-white" : "text-blue-500"} />
                          <span className="text-xs font-semibold leading-tight">{T(link.name)}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {confirmLogout && (
        <div className="fixed inset-0 z-[10060] grid place-items-center bg-slate-900/50 backdrop-blur-sm px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-red-50 text-red-500 grid place-items-center"><LogOut size={26} /></div>
            <h2 className="mt-4 text-lg font-black text-slate-800">Logout করবেন?</h2>
            <p className="mt-1 text-sm text-slate-500">ডাক্তার প্যানেল থেকে বের হয়ে যাবেন। আবার ঢুকতে লগইন করতে হবে।</p>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button onClick={() => setConfirmLogout(false)} className="rounded-2xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">না, থাকি</button>
              <button
                onClick={async () => {
                  try { await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }); } catch {}
                  document.cookie = "tshastho_session=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;";
                  document.cookie = "userRole=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;";
                  router.push('/login');
                }}
                className="rounded-2xl bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-600 shadow-lg shadow-red-200"
              >হ্যাঁ, Logout</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}