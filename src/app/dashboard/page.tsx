"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Stethoscope, Pill, TestTube, Ambulance, Droplet, Home, Globe, ClipboardCheck, Activity, Shield, Video, Syringe,
  Search, Wallet, Calendar, Clock, MapPin, ChevronDown, ArrowRight, FileText, Bell, User, Menu, Eye, EyeOff,
  AlertCircle, CheckCircle, HeartPulse, FolderHeart, Headphones, Phone, Zap, RotateCcw, Hospital, Building2,
  Receipt, LogOut, RefreshCw, LayoutGrid, Star, ShieldPlus, type LucideIcon,
} from "lucide-react";
import { useBranding } from "@/hooks/useBranding";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { SOON_ROUTES } from "@/lib/soon";
import { usePatientShell, upcomingAppointments, initials } from "@/components/patient/shell";
import { Art, useArt } from "@/components/patient/art";

const CITIES = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];

type Service = { href: string; k: string; label: string; Icon: LucideIcon; img?: string; color: string; desk?: false };
const MAIN_SERVICES: Service[] = [
  { href: "/doctors", k: "w.Find Doctors", label: "Find Doctors", Icon: Stethoscope, img: "doctors", color: "from-blue-400 to-blue-700" },
  { href: "/hospitals", k: "w.Hospitals", label: "Hospitals", Icon: Hospital, img: "hospitals", color: "from-sky-400 to-blue-600" },
  { href: "/diagnostics", k: "w.Diagnostics", label: "Diagnostics", Icon: TestTube, img: "diagnostics", color: "from-indigo-400 to-blue-700" },
  { href: "/medicines", k: "w.Pharmacy", label: "Pharmacy", Icon: Pill, img: "medicines", color: "from-emerald-400 to-teal-600" },
  { href: "/ambulance", k: "w.Ambulance", label: "Ambulance", Icon: Ambulance, img: "ambulance", color: "from-red-400 to-red-600" },
  { href: "/blood-bank", k: "w.Blood Bank", label: "Blood Bank", Icon: Droplet, img: "blood-bank", color: "from-rose-400 to-red-600" },
  { href: "/home-care", k: "w.Home Care", label: "Home Care", Icon: Home, img: "home-care", color: "from-blue-400 to-indigo-600" },
  { href: "/telemedicine", k: "pt.videoShort", label: "Video Consult", Icon: Video, img: "telemedicine", color: "from-blue-400 to-blue-700", desk: false },
  { href: "/vaccination", k: "w.Vaccination", label: "Vaccination", Icon: Syringe, img: "vaccination", color: "from-sky-400 to-blue-600", desk: false },
  { href: "/international", k: "w.International", label: "International Care", Icon: Globe, img: "international", color: "from-sky-400 via-blue-500 to-blue-800" },
];
const MORE_SERVICES: Service[] = [
  { href: "/packages", k: "w.Packages", label: "Packages", Icon: ClipboardCheck, color: "from-cyan-400 to-sky-600" },
  { href: "/equipment", k: "w.Equipment", label: "Equipment", Icon: Activity, color: "from-amber-400 to-orange-600" },
  { href: "/insurance", k: "w.Insurance", label: "Insurance", Icon: Shield, color: "from-lime-500 to-emerald-700" },
  { href: "/dashboard/prescriptions", k: "dh.svc.prescriptions", label: "Prescriptions", Icon: FileText, color: "from-emerald-400 to-green-700" },
  { href: "/dashboard/lab-reports", k: "dh.svc.labreports", label: "Lab Reports", Icon: TestTube, color: "from-indigo-400 to-blue-700" },
  { href: "/dashboard/medical-history", k: "dh.svc.healthrecords", label: "Health Records", Icon: FolderHeart, color: "from-rose-400 to-pink-600" },
  { href: "/dashboard/profile", k: "dh.svc.profile", label: "Profile", Icon: User, color: "from-slate-400 to-slate-600" },
];

// undefined = loading, null = load hoyni
type Loaded<T> = T | null | undefined;

const card = "bg-white rounded-3xl border border-white shadow-[0_8px_30px_-12px_rgba(30,64,175,0.18)]";
const money = (n: unknown) => "৳" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
// boro onko holeo jeno ek line e dhore
const amountSize = (n: unknown) => {
  const len = money(n).length;
  return len > 12 ? "text-[15px] md:text-2xl xl:text-xl" : len > 8 ? "text-xl md:text-3xl xl:text-2xl 2xl:text-3xl" : "text-[26px] md:text-3xl 2xl:text-4xl";
};

function Heading({ Icon, tone, title, href, link, extra }: { Icon: LucideIcon; tone: string; title: string; href?: string; link?: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 min-[390px]:gap-2.5 mb-3 xl:mb-2">
      <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${tone}`}><Icon size={18} /></span>
      <h2 className="min-w-0 text-[13px] min-[360px]:text-[13.5px] min-[390px]:text-[15px] md:text-base leading-tight font-black text-blue-950">{title}</h2>
      {extra}
      {href && (
        <Link href={href} className="ms-auto shrink-0 inline-flex items-center gap-1 py-1 text-xs font-bold text-blue-600 hover:text-blue-800">
          {link} <ArrowRight size={13} className="rtl:rotate-180" />
        </Link>
      )}
    </div>
  );
}

function Avatar({ src, name, className }: { src?: string | null; name?: string | null; className: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={`overflow-hidden flex items-center justify-center bg-gradient-to-br from-blue-100 to-sky-200 text-blue-700 font-black ${className}`}>
      {src && !broken ? (
        <img src={src} alt="" className="w-full h-full object-cover" onError={() => setBroken(true)} />
      ) : (
        initials(name) || <User size={18} />
      )}
    </span>
  );
}

function ServiceTile({ s }: { s: Service }) {
  const { t, locale } = useLanguage();
  const [broken, setBroken] = useState(false);
  return (
    <Link
      href={s.href}
      className={`relative min-w-0 flex flex-col items-center justify-start gap-1 rounded-2xl bg-gradient-to-b from-white to-blue-50/70 border border-blue-100/80 shadow-[0_4px_14px_-8px_rgba(30,64,175,0.35)] px-0.5 py-2 md:py-3 xl:py-2 hover:-translate-y-0.5 hover:shadow-lg active:scale-95 transition ${s.desk === false ? "xl:hidden group-data-[all=true]/svc:xl:flex" : ""}`}
    >
      {SOON_ROUTES.includes(s.href) && (
        <span className="absolute top-0.5 end-0.5 md:top-1.5 md:end-1.5 text-[7.5px] md:text-[9px] font-bold bg-amber-100 text-amber-700 px-1 md:px-1.5 py-px rounded-full">{t("soon.badge", "Soon")}</span>
      )}
      {s.img && !broken ? (
        <img src={`/images/icons/${s.img}.webp`} alt="" onError={() => setBroken(true)} className="w-10 h-10 md:w-14 md:h-14 xl:w-12 xl:h-12 object-contain mix-blend-multiply brightness-[1.06]" />
      ) : (
        <span className={`w-10 h-10 md:w-14 md:h-14 xl:w-12 xl:h-12 p-0.5 flex items-center justify-center text-white bg-gradient-to-br shadow-md ${s.href === "/international" ? "rounded-full" : "rounded-2xl"} ${s.color}`}>
          <s.Icon className="w-6 h-6 md:w-8 md:h-8" strokeWidth={2} />
        </span>
      )}
      <span className="max-w-full text-center text-[clamp(7.2px,2.4vw,10.5px)] md:text-[13px] tracking-tight md:tracking-normal leading-tight font-bold text-blue-950">{locale === "en" ? s.label : t(s.k, s.label)}</span>
    </Link>
  );
}

function Gauge({ id, color, children }: { id: string; color: string; children: React.ReactNode }) {
  const round = 2 * Math.PI * 45;
  return (
    <span className="relative w-full max-w-[72px] aspect-square flex flex-col items-center justify-center">
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 w-full h-full">
        <defs>
          <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
            <stop offset="35%" stopColor={color} />
            <stop offset="100%" stopColor={color} stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <circle cx="50" cy="50" r="45" fill="none" stroke={`url(#${id})`} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${round * 0.76} ${round}`} transform="rotate(133 50 50)" />
      </svg>
      {children}
    </span>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { t: tr, locale } = useLanguage();
  const { branding } = useBranding();
  const { user, logout, unread, notifications, notifLoading, markRead, appointments, reloadAppointments, openMenu } = usePatientShell();

  const [wallet, setWallet] = useState<Loaded<any>>(undefined);
  const [dues, setDues] = useState<Loaded<{ total: number; count: number }>>(undefined);
  const [rx, setRx] = useState<Loaded<any[]>>(undefined);
  const [history, setHistory] = useState<Loaded<any>>(undefined);
  const [blood, setBlood] = useState<Loaded<string>>(undefined);
  const [hide, setHide] = useState(false);
  const [all, setAll] = useState(false);
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [suggest, setSuggest] = useState(false);
  const [account, setAccount] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    setWallet(undefined); setDues(undefined); setRx(undefined); setHistory(undefined); setBlood(undefined);
    const fill = (v: any, fn: (x: any) => void, pick: (d: any) => any) => {
      if (v == null) { fn(null); return; }
      try { fn(pick(v)); } catch { fn(null); }
    };
    fetch("/api/dashboard/summary", { credentials: "include", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("summary"))))
      .then((s) => {
        fill(s.wallet, setWallet, (d) => d.wallet ?? null);
        fill(s.dues, setDues, (d) => ({ total: Number(d.totalDue || 0), count: d.dues?.length || 0 }));
        fill(s.rx, setRx, (d) => d.prescriptions || []);
        fill(s.history, setHistory, (d) => d);
        fill(s.profile, setBlood, (d) => d.user?.patientProfile?.bloodGroup || "");
      })
      .catch(() => { setWallet(null); setDues(null); setRx(null); setHistory(null); setBlood(null); });
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    try {
      setHide(localStorage.getItem("pt_hide_balance") === "1");
      const c = localStorage.getItem("pt_city");
      if (c && CITIES.includes(c)) setCity(c);
    } catch {}
  }, []);

  useEffect(() => {
    if (!account) return;
    const close = (e: Event) => { if (!accountRef.current?.contains(e.target as Node)) setAccount(false); };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [account]);

  const toggleHide = () => {
    setHide(!hide);
    try { localStorage.setItem("pt_hide_balance", hide ? "0" : "1"); } catch {}
  };
  const pickCity = (c: string) => {
    setCity(c);
    try { localStorage.setItem("pt_city", c); } catch {}
  };
  const searchHref = (base: string) => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (city) p.set("city", city);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };

  const date = (v: string | Date, o: Intl.DateTimeFormatOptions) => {
    // "2026-12-06" ke local din hisebe dhori (UTC dhorle din pichiye jete pare)
    const m = typeof v === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v) : null;
    const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v);
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString(locale, o);
  };
  const ago = (v: string) => {
    const s = Math.round((new Date(v).getTime() - Date.now()) / 1000);
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
    const a = Math.abs(s);
    if (a < 60) return rtf.format(0, "second");
    if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
    if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
    if (a < 86400 * 30) return rtf.format(Math.round(s / 86400), "day");
    return date(v, { day: "numeric", month: "short" });
  };

  const upcoming = upcomingAppointments(appointments);
  const apt = upcoming[0];
  const doctorName: string = apt?.doctor?.user?.name || apt?.doctor?.fullName || "";
  const doctorLabel = !doctorName ? tr("dh.doctor", "Doctor") : /^(dr\.?\s|prof|ডা)/i.test(doctorName) ? doctorName : `${tr("ap.dr", "Dr.")} ${doctorName}`;
  const session = apt?.telemedicine && ["SCHEDULED", "WAITING", "ACTIVE"].includes(apt.telemedicine.status) ? apt.telemedicine : null;
  const online = !!session || apt?.slotType === "ONLINE";
  const place: string = online ? tr("pt.online", "Online video consultation") : apt?.doctor?.chamberAddress || "";

  const failed = [wallet, dues, rx, history, appointments].some((v) => v === null);
  const welcome = tr("auth.welcome", "Welcome Back!").replace(/[!！]\s*$/, "");
  // the cut-out doctor needs both of its pictures; otherwise the existing banner is used
  const bannerBg = useArt("/images/dash/banner-bg.webp");
  const bannerDoctor = useArt("/images/dash/banner-doctor.webp");
  const popOut = bannerBg === true && bannerDoctor === true;
  const oldBanner = bannerBg === false || bannerDoctor === false;
  const name = user?.name || "";
  const phone = branding.supportPhone;

  const stats = [
    { id: "conditions", label: tr("mh.tab.conditions", "Conditions"), n: history?.conditions?.length, v: history, href: "/dashboard/medical-history", Icon: HeartPulse, color: "#f43f5e", tone: "text-rose-500" },
    { id: "allergies", label: tr("mh.tab.allergies", "Allergies"), n: history?.allergies?.length, v: history, href: "/dashboard/medical-history", Icon: AlertCircle, color: "#f59e0b", tone: "text-amber-500" },
    { id: "medicines", label: tr("w.Medicines", "Medicines"), n: history?.medications?.length, v: history, href: "/dashboard/medical-history", Icon: Pill, color: "#10b981", tone: "text-emerald-500" },
    { id: "rx", label: tr("dh.svc.prescriptions", "Prescriptions"), n: rx?.length, v: rx, href: "/dashboard/prescriptions", Icon: FileText, color: "#8b5cf6", tone: "text-violet-500" },
  ];
  const allergyNames = (history?.allergies || []).map((a: any) => a.allergen).join(", ");

  const bell = (cls: string) => (
    <Link href="/dashboard/notifications" aria-label={tr("dn.notifications", "Notifications")} className={`relative shrink-0 flex items-center justify-center text-blue-950 ${cls}`}>
      <Bell size={21} />
      {unread > 0 && (
        <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-white">
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );

  return (
    <div className="text-slate-900">
      {/* ===== Phone / tablet header ===== */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-white shadow-sm">
        <div className="max-w-2xl mx-auto flex items-center gap-2 px-3 py-2">
          <Link href="/" className="min-w-0 flex-1">
            <img src={branding.logo || "/logo.png"} alt="Tshastho" className="h-11 max-w-full object-contain object-left rtl:object-right" />
          </Link>
          {bell("h-11 w-10")}
          <Link href="/dashboard/profile" aria-label={tr("dn.profile", "Profile")} className="relative shrink-0">
            <Avatar src={user?.avatarUrl} name={name} className="w-11 h-11 rounded-full text-sm border-2 border-white shadow" />
            <span aria-hidden className="absolute bottom-0 end-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
          </Link>
          <button type="button" onClick={openMenu} aria-label={tr("pt.openMenu", "Open menu")} className="shrink-0 h-11 w-10 flex items-center justify-center text-blue-950">
            <Menu size={28} />
          </button>
        </div>
      </header>

      <div className="max-w-2xl lg:max-w-[1500px] mx-auto px-3 py-3 lg:px-5 lg:py-3.5">
        {/* ===== Desktop top bar ===== */}
        <div className="hidden lg:flex relative z-30 items-center gap-3 mb-3.5">
          <form
            role="search"
            className="relative flex-1 max-w-xl xl:max-w-[41%]"
            onSubmit={(e) => { e.preventDefault(); router.push(searchHref("/doctors")); }}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSuggest(false); }}
          >
            <Search size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-blue-600" />
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setSuggest(true); }}
              onFocus={() => setSuggest(true)}
              onKeyDown={(e) => { if (e.key === "Escape") setSuggest(false); }}
              aria-label={tr("pt.search", "Search doctors, hospitals...")}
              placeholder={tr("pt.search", "Search doctors, hospitals...")}
              className="w-full h-12 rounded-full bg-white border border-blue-100 shadow-sm ps-11 pe-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
            {suggest && q.trim() && (
              <div className="absolute inset-x-0 top-full mt-2 z-30 bg-white rounded-2xl border border-blue-100 shadow-xl p-1.5">
                {[
                  { base: "/doctors", Icon: Stethoscope, label: tr("w.Doctors", "Doctors") },
                  { base: "/hospitals", Icon: Building2, label: tr("w.Hospitals", "Hospitals") },
                ].map((s) => (
                  <Link key={s.base} href={searchHref(s.base)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm hover:bg-blue-50 focus:bg-blue-50">
                    <s.Icon size={17} className="text-blue-600" />
                    <span className="min-w-0 truncate"><b><bdi>{q.trim()}</bdi></b> · {s.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </form>

          <label className="ms-auto relative flex items-center">
            <MapPin size={17} className="absolute start-3.5 text-blue-600 pointer-events-none" />
            <select
              value={city}
              onChange={(e) => pickCity(e.target.value)}
              aria-label={tr("pt.location", "Location")}
              className="appearance-none h-12 rounded-full bg-white border border-blue-100 shadow-sm ps-10 pe-9 text-sm font-bold text-blue-950 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              <option value="">{tr("pt.allBd", "All Bangladesh")}</option>
              {CITIES.map((c) => <option key={c} value={c}>{tr("w." + c, c)}</option>)}
            </select>
            <ChevronDown size={15} className="absolute end-3.5 text-slate-500 pointer-events-none" />
          </label>
          <LanguageSwitcher />
          <span aria-hidden className="w-px h-7 bg-blue-200" />
          {bell("h-12 w-12 rounded-full bg-white border border-blue-100 shadow-sm")}
          <div ref={accountRef} className="relative">
            <button type="button" aria-expanded={account} onClick={() => setAccount(!account)} className="h-12 flex items-center gap-2.5 rounded-full bg-white border border-blue-100 shadow-sm ps-1.5 pe-3">
              <Avatar src={user?.avatarUrl} name={name} className="w-9 h-9 rounded-full text-sm" />
              <span className="hidden xl:block text-start leading-tight max-w-[140px]">
                <bdi className="block truncate text-sm font-black text-blue-950">{name || tr("nav.profile", "Profile")}</bdi>
                <span className="block text-[11px] text-slate-500">{tr("pf.patient", "Patient")}</span>
              </span>
              <ChevronDown size={15} className="text-slate-500" />
            </button>
            {account && (
              <div className="absolute end-0 top-full mt-2 z-30 w-48 bg-white rounded-2xl border border-blue-100 shadow-xl p-1.5">
                <Link href="/dashboard/profile" className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-50">
                  <User size={16} /> {tr("pt.settings", "Profile & Settings")}
                </Link>
                <button type="button" onClick={logout} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50">
                  <LogOut size={16} className="rtl:rotate-180" /> {tr("pf.logout", "Log Out")}
                </button>
              </div>
            )}
          </div>
        </div>

        {failed && (
          <div role="alert" className="mb-3 flex items-center gap-3 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm text-amber-800">
            <AlertCircle size={18} className="shrink-0" />
            <span className="flex-1">{tr("pt.loadFail", "Some information could not be loaded.")}</span>
            <button type="button" onClick={() => { load(); reloadAppointments(); }} className="shrink-0 inline-flex items-center gap-1.5 font-bold py-1">
              <RefreshCw size={14} /> {tr("pt.retry", "Retry")}
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3">
          {/* wide screens: banner on the left, wallet and dues on the right */}
          <div className="contents xl:order-1 xl:grid xl:grid-cols-[minmax(0,1fr)_250px] 2xl:grid-cols-[minmax(0,1fr)_270px] xl:gap-3">
            {/* ===== Welcome banner ===== */}
            <section className="order-1 relative min-w-0 flex min-h-[180px] sm:min-h-[240px] xl:min-h-[256px] 2xl:min-h-[266px]">
              <div className="absolute inset-0 overflow-hidden rounded-3xl bg-gradient-to-br from-sky-100 to-blue-200 shadow-[0_10px_30px_-12px_rgba(30,64,175,0.35)]">
                {popOut && <img src="/images/dash/banner-bg.webp" alt="" className="absolute inset-0 w-full h-full object-cover object-right rtl:-scale-x-100" />}
                {oldBanner && <img src="/images/hero-bg.webp" alt="" className="absolute inset-y-0 end-0 w-full lg:w-[84%] h-full object-cover object-[69%_top] sm:object-top lg:object-[center_12%] lg:[mask-image:linear-gradient(to_right,transparent,black_28%)] rtl:-scale-x-100" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
                <div className="absolute inset-0 bg-gradient-to-r rtl:bg-gradient-to-l from-white/95 via-white/70 via-40% to-transparent to-65%" />
                {popOut && (
                  <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute end-0 bottom-0 w-[62%] h-[46%] rtl:-scale-x-100">
                    <path d="M0 120 C120 112 190 40 400 8 L400 120 Z" fill="#10b981" fillOpacity="0.75" />
                    <path d="M60 120 C170 110 260 60 400 42 L400 120 Z" fill="#0ea5e9" fillOpacity="0.85" />
                    <path d="M150 120 C240 112 320 86 400 78 L400 120 Z" fill="#1d4ed8" />
                  </svg>
                )}
              </div>
              {popOut && (
                <img src="/images/dash/banner-doctor.webp" alt="" className="pointer-events-none absolute z-[1] bottom-0 end-0 sm:end-[4%] 2xl:end-[21%] h-full 2xl:h-[121%] w-auto max-w-[50%] sm:max-w-[46%] object-contain object-bottom" />
              )}
              <div className="relative z-[2] flex flex-col justify-center items-start p-3.5 sm:p-6 xl:py-4 xl:ps-12 max-w-[64%] sm:max-w-[56%] 2xl:max-w-[48%]">
                <h1 className="text-[19px] min-[390px]:text-[21px] sm:text-3xl xl:text-[32px] 2xl:text-[38px] leading-[1.1] font-black text-blue-950 tracking-tight">
                  {welcome}{name ? "," : ""}
                  {name && <bdi className="line-clamp-2 break-words">{name}! 👋</bdi>}
                </h1>
                <p className="mt-1 sm:mt-2 text-[10.5px] sm:text-sm 2xl:text-[15px] leading-snug font-semibold text-blue-950/85 max-w-sm">
                  {tr("pt.priority", "Your health is our priority. Stay healthy and connected with Tshastho.")}
                </p>
                {apt && (
                  <Link href="/dashboard/appointments" className="mt-1.5 sm:mt-2 inline-flex max-w-full items-center gap-1.5 sm:gap-2 rounded-full bg-emerald-50/95 border border-emerald-100 ps-1 pe-3 py-1 shadow-sm">
                    <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-emerald-500 text-white flex items-center justify-center"><CheckCircle size={16} /></span>
                    <span className="min-w-0 leading-tight">
                      <span className="block truncate text-[10px] sm:text-xs font-black text-emerald-800">{tr("pt.nextApt", "Next Appointment")}</span>
                      <span className="block truncate text-[9.5px] sm:text-[11px] font-semibold text-emerald-700">{date(apt.date, { weekday: "short", day: "numeric", month: "short" })} · <bdi dir="ltr">{apt.time}</bdi></span>
                    </span>
                  </Link>
                )}
                <Link href="/doctors" className="mt-2 sm:mt-2.5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 text-white text-[11.5px] sm:text-sm font-bold px-4 sm:px-6 py-2 sm:py-2.5 shadow-lg shadow-blue-600/30 hover:shadow-xl transition">
                  {tr("dh.bookAppt", "Book Appointment")} <ArrowRight size={15} className="rtl:rotate-180" />
                </Link>
              </div>
            </section>

            {/* ===== Wallet & dues ===== */}
            <div className="order-3 min-w-0 grid grid-cols-2 xl:grid-cols-1 xl:grid-rows-[minmax(0,1.75fr)_minmax(0,1fr)] gap-2.5 lg:gap-3">
              <section className="relative overflow-hidden rounded-3xl p-3 md:p-4 text-white bg-gradient-to-br from-emerald-500 via-sky-600 to-blue-700 shadow-lg shadow-blue-600/25 flex flex-col justify-between gap-2">
                <Art
                  src="/images/dash/wallet.webp"
                  className="absolute end-0.5 bottom-1.5 w-[38%] xl:w-[42%] max-h-[56%] object-contain object-bottom opacity-95 max-[379px]:opacity-40"
                  fallback={<Wallet aria-hidden size={84} strokeWidth={1.4} className="absolute -end-3 bottom-1 text-white/15" />}
                />
                <div className="relative flex items-center gap-1.5 md:gap-2">
                  <span className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-white text-blue-600 flex items-center justify-center shrink-0"><Wallet size={16} /></span>
                  <h2 className="min-w-0 text-[12.5px] md:text-sm font-black leading-tight">{tr("dh.wallet", "My Wallet")}</h2>
                  <button type="button" onClick={toggleHide} aria-pressed={hide} aria-label={tr("pt.hideBalance", "Hide balance")} className="ms-auto shrink-0 w-7 h-8 flex items-center justify-center rounded-full hover:bg-white/15">
                    {hide ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                <p data-testid="balance" className={`relative min-h-8 flex items-center font-black tracking-tight break-all drop-shadow-sm ${amountSize(wallet?.balance)}`}>
                  {wallet === undefined ? <span className="inline-block w-24 h-7 rounded-lg bg-white/25 animate-pulse align-middle" /> : wallet === null ? "৳ —" : hide ? "৳ ••••" : money(wallet.balance)}
                </p>
                <Link href="/wallet" className="relative self-start inline-flex items-center gap-1.5 rounded-full bg-white text-blue-700 text-xs font-bold px-3.5 py-2">
                  {tr("dh.viewDetails", "View Details")} <ArrowRight size={13} className="rtl:rotate-180" />
                </Link>
              </section>
              <section className={`relative overflow-hidden rounded-3xl p-3 md:p-4 xl:py-2.5 flex flex-col justify-between gap-2 xl:gap-1 border ${dues && dues.total === 0 ? "bg-gradient-to-br from-white to-emerald-100 border-emerald-100" : "bg-gradient-to-br from-white to-rose-100 xl:to-rose-50 border-rose-100"} shadow-[0_8px_30px_-12px_rgba(30,64,175,0.18)]`}>
                <span className="xl:hidden">
                  <Art
                    src="/images/dash/dues.webp"
                    className="absolute end-0.5 bottom-1.5 w-[36%] max-h-[56%] object-contain object-bottom max-[379px]:opacity-40"
                    fallback={<Receipt aria-hidden size={72} strokeWidth={1.3} className="absolute -end-3 bottom-1 text-rose-500/10" />}
                  />
                </span>
                <div className="relative flex items-center gap-1.5 md:gap-2">
                  <span className={`w-7 h-7 xl:w-6 xl:h-6 rounded-full text-white flex items-center justify-center shrink-0 ${dues && dues.total === 0 ? "bg-emerald-500" : "bg-red-500"}`}>
                    {dues && dues.total === 0 ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  </span>
                  <h2 className="min-w-0 text-[12.5px] md:text-sm font-black text-blue-950 leading-tight">{tr("dh.dues", "My Dues")}</h2>
                  {dues && dues.total === 0 && <span className="hidden xl:inline ms-auto text-[10px] font-bold text-emerald-700">{tr("pt.noDues", "Nothing due")}</span>}
                </div>
                <div className="relative flex flex-col xl:flex-row xl:flex-wrap xl:items-center xl:justify-between gap-2 xl:gap-1.5">
                  <div className="max-w-full">
                    <p data-testid="dues" className={`min-h-8 flex items-center font-black tracking-tight break-all ${amountSize(dues?.total)} xl:!text-xl 2xl:!text-2xl ${dues && dues.total > 0 ? "text-red-600" : "text-blue-950"}`}>
                      {dues === undefined ? <span className="inline-block w-20 h-7 rounded-lg bg-slate-200 animate-pulse align-middle" /> : dues === null ? "৳ —" : money(dues.total)}
                    </p>
                    {dues && dues.total === 0 && <p className="xl:hidden text-[11px] font-semibold text-emerald-700">{tr("pt.noDues", "Nothing due")}</p>}
                  </div>
                  <Link href="/dashboard/dues" className={`self-start xl:self-auto shrink-0 inline-flex items-center gap-1.5 rounded-full text-xs font-bold px-3.5 py-2 xl:py-1.5 ${dues && dues.total === 0 ? "bg-white border border-emerald-200 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                    {tr("dh.viewDetails", "View Details")} <ArrowRight size={13} className="rtl:rotate-180" />
                  </Link>
                </div>
              </section>
            </div>
          </div>

          {/* ===== Quick services ===== */}
          <section data-all={all} className={`group/svc order-2 min-w-0 ${card} p-2 pt-3 md:p-4 xl:py-2.5`}>
            <div className="flex items-center gap-2.5 mb-2.5 xl:mb-1.5 px-1.5 md:px-0">
              <span className="xl:hidden text-blue-600"><LayoutGrid size={24} fill="currentColor" /></span>
              <span className="hidden xl:flex w-8 h-8 rounded-xl items-center justify-center bg-amber-100 text-amber-500"><Zap size={18} fill="currentColor" /></span>
              <h2 className="text-[15px] md:text-base font-black text-blue-950">{tr("dh.services", "Quick Services")}</h2>
              <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="ms-auto inline-flex items-center gap-1 py-1 text-xs font-bold text-blue-600">
                {all ? tr("dp.showLess", "Show less") : tr("dh.viewAll", "View All")}
                {all ? <ChevronDown size={14} className="rotate-180" /> : <ArrowRight size={13} className="rtl:rotate-180" />}
              </button>
            </div>
            <div className="grid grid-cols-5 xl:grid-cols-8 gap-1.5 md:gap-3">
              {MAIN_SERVICES.map((s) => <ServiceTile key={s.href} s={s} />)}
              {all && MORE_SERVICES.map((s) => <ServiceTile key={s.href} s={s} />)}
            </div>
          </section>

          {/* wide screens: appointment and health summary side by side */}
          <div className="contents xl:order-3 xl:grid xl:grid-cols-2 xl:gap-3">
            {/* ===== Upcoming appointment ===== */}
            <section className={`order-4 min-w-0 ${card} p-3 md:p-4 xl:py-3`}>
              <Heading Icon={Calendar} tone="bg-blue-100 text-blue-600" title={tr("pt.upcoming", "Upcoming Appointment")} href="/dashboard/appointments" link={tr("dh.viewAll", "View All")} />
              {appointments === undefined ? (
                <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
              ) : appointments === null ? (
                <p className="py-6 text-center text-sm text-slate-500">{tr("pt.aptFail", "Appointments could not be loaded.")}</p>
              ) : !apt ? (
                <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 rounded-2xl bg-blue-50/70 p-4 text-center sm:text-start">
                  <span className="w-14 h-14 shrink-0 rounded-2xl bg-white text-blue-500 flex items-center justify-center shadow-sm"><Calendar size={26} /></span>
                  <div className="flex-1">
                    <p className="font-black text-blue-950">{tr("pt.noApt", "No upcoming appointment")}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{tr("dh.consultTop", "Consult top doctors")}</p>
                  </div>
                  <Link href="/doctors" className="w-full sm:w-auto text-center rounded-full bg-blue-600 text-white text-sm font-bold px-5 py-2.5">{tr("dh.bookDoctor", "Book Doctor")}</Link>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] min-[390px]:grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-2 md:gap-3">
                    <div className="w-[52px] md:w-[76px] 2xl:w-[88px] self-stretch flex flex-col items-center justify-center rounded-2xl bg-blue-50 border border-blue-100 py-1.5 text-center text-blue-700">
                      <p className="text-[11px] 2xl:text-sm font-bold">{date(apt.date, { weekday: "short" })}</p>
                      <p className="text-[13px] md:text-base 2xl:text-lg font-black leading-tight">{date(apt.date, { month: "short", day: "numeric" })}</p>
                      <p className="text-[11px] 2xl:text-sm font-bold">{date(apt.date, { year: "numeric" })}</p>
                    </div>
                    <Avatar key={apt.id} src={apt.doctor?.user?.avatarUrl} name={doctorName} className="w-[48px] h-[72px] md:w-16 md:h-[88px] 2xl:w-20 2xl:h-24 rounded-2xl text-lg" />
                    <div className="min-w-0">
                      <h3 className="font-black text-blue-950 text-[12.5px] md:text-[15px] 2xl:text-lg leading-snug break-words"><bdi>{doctorLabel}</bdi></h3>
                      <p className="text-[11px] md:text-xs font-semibold text-slate-600 break-words">{apt.doctor?.specialty}</p>
                      <p className="mt-1 flex items-center gap-1 md:gap-1.5 text-[11px] md:text-xs text-slate-600"><Clock size={13} className="shrink-0 text-blue-600" /> <bdi dir="ltr">{apt.time}</bdi></p>
                      {place && <p className="mt-0.5 flex items-start gap-1 md:gap-1.5 text-[11px] md:text-xs text-slate-600"><MapPin size={13} className="shrink-0 mt-0.5 text-blue-600" /> <span className="min-w-0 line-clamp-2 break-words">{place}</span></p>}
                      <span className={`mt-1 inline-block text-[9.5px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full ${apt.status === "REQUESTED" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                        {tr("ap.st." + apt.status, tr("ap.tab." + apt.status, apt.status.replace(/_/g, " ")))}
                      </span>
                    </div>
                    <div className="col-span-3 min-[390px]:col-span-1 grid grid-cols-2 min-[390px]:grid-cols-1 gap-2 min-[390px]:w-[96px] sm:min-[390px]:w-40 xl:min-[390px]:w-36 2xl:min-[390px]:w-44">
                      <Link href={session ? `/telemedicine/${session.id}` : "/dashboard/appointments"} className="min-w-0 flex items-center justify-center gap-1.5 rounded-full bg-blue-600 text-white text-[11px] md:text-[12.5px] leading-tight text-center font-bold px-2 py-2.5 shadow-md shadow-blue-600/25">
                        {session ? <Video size={15} className="shrink-0" /> : <Calendar size={15} className="shrink-0" />}
                        {session ? tr("ap.join", "Join Video Call") : tr("dh.viewDetails", "View Details")}
                      </Link>
                      <Link href={`/dashboard/appointments?reschedule=${encodeURIComponent(apt.id)}`} className="min-w-0 flex items-center justify-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] md:text-[12.5px] leading-tight text-center font-bold px-2 py-2.5">
                        <RotateCcw size={14} className="shrink-0" /> {tr("ap.reschedule", "Reschedule")}
                      </Link>
                    </div>
                  </div>
                  {upcoming.length > 1 && (
                    <Link href="/dashboard/appointments" className="mt-2.5 block text-center text-xs font-bold text-blue-600 border-t border-slate-100 pt-2">
                      {tr("pt.moreApt", "+{n} more upcoming").replace("{n}", String(upcoming.length - 1))}
                    </Link>
                  )}
                </>
              )}
            </section>

            {/* ===== Health summary ===== */}
            <section className={`order-5 min-w-0 ${card} p-3 md:p-4 xl:py-3 flex flex-col`}>
              <Heading
                Icon={HeartPulse}
                tone="bg-emerald-100 text-emerald-600"
                title={tr("pt.summary", "Health Summary")}
                href="/dashboard/medical-history"
                link={tr("dh.viewDetails", "View Details")}
                extra={
                  <Link href="/dashboard/profile" aria-label={tr("pf.blood", "Blood Group")} className="shrink-0 inline-flex items-center gap-1 rounded-full bg-red-50 text-red-600 text-[11px] font-black px-2 py-1">
                    <Droplet size={12} fill="currentColor" />
                    {blood ? <bdi dir="ltr">{blood}</bdi> : blood === "" ? <><span className="sm:hidden">—</span><span className="max-sm:hidden">+ {tr("pf.blood", "Blood Group")}</span></> : "—"}
                  </Link>
                }
              />
              <div className="flex-1 grid grid-cols-4 gap-1.5 items-center">
                {stats.map((s) => (
                  <Link key={s.id} href={s.href} className="min-w-0 flex flex-col items-center gap-0.5">
                    <Gauge id={`gauge-${s.id}`} color={s.color}>
                      <s.Icon size={18} className={s.tone} />
                      <span className="text-xl font-black text-blue-950 leading-tight">{s.v === undefined ? "…" : s.v === null ? "—" : s.n ?? 0}</span>
                    </Gauge>
                    <span className="max-w-full text-center text-[clamp(9px,2.6vw,12px)] font-bold text-slate-600 leading-tight break-words">{s.label}</span>
                  </Link>
                ))}
              </div>
              {allergyNames ? (
                <p className="mt-1.5 xl:mt-1 truncate text-center text-[11.5px] font-semibold text-amber-700">{tr("mh.tab.allergies", "Allergies")}: {allergyNames}</p>
              ) : history && !history.conditions?.length && !history.medications?.length ? (
                <Link href="/dashboard/medical-history" className="mt-2 text-center text-xs font-bold text-blue-600">+ {tr("pt.addRecords", "Add your health records")}</Link>
              ) : null}
            </section>
          </div>

          {/* wide screens: packages, activity and help in one row */}
          <div className="contents xl:order-4 xl:grid xl:grid-cols-[minmax(0,4fr)_minmax(0,3.1fr)_minmax(0,3fr)] xl:gap-3">
            {/* ===== Health packages ===== */}
            <section className="order-6 min-w-0 relative overflow-hidden rounded-3xl flex flex-col bg-gradient-to-br from-sky-100 via-white to-emerald-100 lg:bg-none lg:bg-white border border-white shadow-[0_8px_30px_-12px_rgba(30,64,175,0.18)] lg:p-4 xl:py-3">
              <div className="hidden lg:block">
                <Heading Icon={Star} tone="bg-amber-100 text-amber-500" title={tr("pt.packages", "Health Packages")} href="/packages" link={tr("dh.viewAll", "View All")} extra={<span className="shrink-0 text-[10px] font-black bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{tr("soon.title", "Coming Soon")}</span>} />
              </div>
              <div className="relative flex-1 flex items-center gap-2 lg:gap-3 min-h-[128px] sm:min-h-[170px] lg:min-h-[120px] p-3 lg:p-0">
                <div className="w-[20%] min-[360px]:w-[23%] sm:w-[22%] lg:w-28 xl:w-24 2xl:w-[104px] shrink-0 self-center aspect-square rounded-2xl lg:bg-gradient-to-br lg:from-sky-100 lg:to-emerald-100 flex items-center justify-center">
                  <Art
                    src="/images/dash/package.webp"
                    className="w-full h-full object-contain p-0.5"
                    fallback={<span className="w-14 h-14 lg:w-16 lg:h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-500 text-white flex items-center justify-center shadow-lg"><ShieldPlus size={32} /></span>}
                  />
                </div>
                <div className="relative z-[1] min-w-0 flex-1 flex flex-col items-start">
                  <span className="lg:hidden text-[9.5px] sm:text-[10px] font-black bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">{tr("soon.title", "Coming Soon")}</span>
                  <h2 className="mt-1 lg:mt-0 text-sm sm:text-lg xl:text-[15px] 2xl:text-base font-black leading-snug text-blue-950">
                    <span className="lg:hidden">{tr("pt.packages", "Health Packages")}</span>
                    <span className="hidden lg:inline">{tr("dh.pkgTitle", "Health Checkup Packages")}</span>
                  </h2>
                  <p className="mt-0.5 text-[10.5px] sm:text-xs leading-snug font-semibold text-slate-600">{tr("pt.pkgSoon", "Healthcare packages for you and your family are on the way.")}</p>
                  <Link href="/packages" className="mt-1.5 xl:mt-2 inline-flex items-center gap-1 min-[390px]:gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-[11px] min-[390px]:text-xs font-bold px-3 min-[390px]:px-3.5 py-2 shadow-md shadow-emerald-500/25">
                    {tr("pt.pkgBtn", "See Packages")} <ArrowRight size={13} className="rtl:rotate-180" />
                  </Link>
                </div>
                {/* family picture: phones and very wide screens */}
                <div className="w-[23%] min-[360px]:w-[28%] min-[390px]:w-[30%] sm:w-[32%] shrink-0 self-stretch relative lg:hidden 2xl:block 2xl:w-[28%]">
                  <Art
                    src="/images/dash/family.webp"
                    className="absolute -bottom-3 -end-3 lg:bottom-0 lg:end-0 h-[calc(100%+12px)] lg:h-full w-[calc(100%+12px)] lg:w-full object-contain object-bottom"
                    fallback={<img src="/images/about-family.webp" alt="" loading="lazy" className="absolute -inset-y-3 -end-3 lg:inset-y-0 lg:end-0 h-[calc(100%+24px)] lg:h-full w-[calc(100%+24px)] lg:w-full max-w-none object-cover object-top lg:rounded-2xl [mask-image:linear-gradient(to_right,transparent,black_30%)] rtl:[mask-image:linear-gradient(to_left,transparent,black_30%)]" onError={(e) => { e.currentTarget.style.display = "none"; }} />}
                  />
                </div>
              </div>
            </section>

            {/* ===== Recent activity (computer screens; phones use the bell) ===== */}
            <section className={`hidden lg:block order-6 min-w-0 ${card} p-4 xl:py-3`}>
              <Heading Icon={Activity} tone="bg-blue-100 text-blue-600" title={tr("pt.activity", "Recent Activities")} href="/dashboard/notifications" link={tr("dh.viewAll", "View All")} />
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">{notifLoading ? "…" : tr("pt.noActivity", "No activity yet.")}</p>
              ) : (
                <ol>
                  {notifications.slice(0, 4).map((n, i, list) => (
                    <li key={n.id} className="relative ps-6">
                      <span aria-hidden className={`absolute start-0.5 top-2.5 w-2.5 h-2.5 rounded-full ring-4 ${["bg-emerald-500 ring-emerald-100", "bg-blue-500 ring-blue-100", "bg-violet-500 ring-violet-100", "bg-amber-500 ring-amber-100"][i]}`} />
                      {i < list.length - 1 && <span aria-hidden className="absolute start-[6px] top-6 -bottom-1 w-px bg-slate-200" />}
                      <Link
                        href={typeof n.link === "string" && n.link.startsWith("/") && !n.link.startsWith("//") ? n.link : "/dashboard/notifications"}
                        onClick={() => { if (!n.isRead) markRead(n.id); }}
                        className="flex items-start gap-2 py-[3px] rounded-lg hover:bg-blue-50/60"
                      >
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-[12.5px] leading-tight text-blue-950 ${n.isRead ? "font-semibold" : "font-black"}`}>{n.title}</span>
                          <span className="block truncate text-[11px] leading-snug text-slate-500">{n.message}</span>
                        </span>
                        <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${["bg-emerald-50 text-emerald-700", "bg-blue-50 text-blue-700", "bg-violet-50 text-violet-700", "bg-amber-50 text-amber-700"][i]}`}>{ago(n.createdAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* ===== Help ===== */}
            <section className="order-7 min-w-0 relative overflow-hidden rounded-3xl min-h-[110px] xl:min-h-[160px] flex items-center xl:items-start gap-3 p-3 sm:p-4 bg-gradient-to-br from-emerald-50 via-white to-sky-100 border border-white shadow-[0_8px_30px_-12px_rgba(30,64,175,0.18)]">
              <svg aria-hidden viewBox="0 0 400 100" preserveAspectRatio="none" className="absolute end-0 bottom-0 w-3/4 h-2/3 rtl:-scale-x-100">
                <path d="M0 100 C130 96 210 40 400 14 L400 100 Z" fill="#10b981" fillOpacity="0.16" />
                <path d="M110 100 C220 96 300 60 400 46 L400 100 Z" fill="#0ea5e9" fillOpacity="0.22" />
              </svg>
              <Headphones aria-hidden size={44} strokeWidth={2.2} className="xl:hidden relative shrink-0 text-blue-600 drop-shadow" />
              <div className="relative z-[1] min-w-0 flex-1 sm:max-w-none xl:max-w-[64%] flex flex-col sm:flex-row xl:flex-col items-start sm:items-center xl:items-start gap-1.5 sm:gap-2.5">
                <div className="sm:flex-1 xl:flex-none min-w-0">
                  <h2 className="flex items-center gap-2 text-base md:text-lg font-black text-blue-950">
                    <Headphones aria-hidden size={24} className="hidden xl:block shrink-0 text-blue-600" />{tr("pt.needHelp", "Need Help?")}
                  </h2>
                  <p className="text-[11.5px] md:text-xs xl:mt-1.5 font-semibold text-slate-600">{tr("pt.helpText", "Our support team is here for you.")}</p>
                  {phone && (
                    <a href={`tel:${phone}`} className="mt-1 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-700">
                      <Phone size={12} /> <bdi dir="ltr">{phone}</bdi>
                    </a>
                  )}
                </div>
                <Link href="/contact" className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white text-xs font-bold px-4 py-2 sm:py-2.5 shadow-md shadow-emerald-600/25">
                  {tr("pt.contact", "Contact Support")} <ArrowRight size={13} className="rtl:rotate-180" />
                </Link>
              </div>
              <div className="relative w-[26%] sm:w-28 xl:absolute xl:end-0 xl:bottom-0 xl:w-[42%] self-stretch shrink-0">
                <Art
                  src="/images/dash/support.webp"
                  className="absolute -bottom-4 -end-4 xl:bottom-0 xl:end-0 h-[calc(100%+24px)] xl:h-full w-[calc(100%+20px)] xl:w-full object-contain object-bottom"
                  fallback={<Headphones aria-hidden size={96} strokeWidth={1.2} className="absolute -end-5 -bottom-5 text-blue-600/10" />}
                />
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
