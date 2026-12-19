"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Star, Heart, Award, Briefcase, MapPin, Phone, Clock, MessageSquare, Calendar, CheckCircle, User, GraduationCap, Languages, Building2, Activity, Video, ShieldCheck, ExternalLink, Stethoscope, Info, BadgeCheck, ChevronDown, ChevronRight, Headset, ClipboardCheck, ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import MobileTopBar from "./MobileTopBar";
import PatientBottomNav from "./PatientBottomNav";
import { useSavedDoctors } from "./saved";
import { Art } from "./art";

const card = "rounded-[24px] bg-white border border-slate-100 shadow-[0_8px_28px_rgba(30,64,175,0.09)]";

function Title({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <h3 className="flex items-center gap-2 text-[18px] font-black text-slate-900 min-w-0"><span className="h-5 w-1 rounded-full bg-blue-600 shrink-0" /><span className="truncate">{children}</span></h3>
      {right}
    </div>
  );
}

/** Gold laurel wreath around the years of experience. */
function Laurel({ years, label }: { years: number; label: string }) {
  const leaves = Array.from({ length: 9 }, (_, i) => 15 + i * 17); // angle from the bottom of the ring, degrees
  const leaf = (side: 1 | -1, th: number) => {
    const r = (th * Math.PI) / 180;
    const x = 50 + side * 40 * Math.sin(r);
    const y = 50 + 40 * Math.cos(r);
    return <ellipse key={`${side}${th}`} cx={x} cy={y} rx="8.5" ry="3.7" transform={`rotate(${side === 1 ? -th - 22 : th + 22} ${x} ${y})`} fill="url(#lg)" />;
  };
  return (
    <div className="relative h-[104px] w-[104px] shrink-0" aria-label={`${years} ${label}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6cf5a" /><stop offset="1" stopColor="#c98a12" /></linearGradient></defs>
        {leaves.map((th) => leaf(1, th))}
        {leaves.map((th) => leaf(-1, th))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none text-center px-4">
        <span className="text-[26px] font-black text-blue-800">{years}{years >= 5 ? "+" : ""}</span>
        <span className="mt-0.5 text-[10.5px] font-extrabold text-slate-800 leading-tight">{label}</span>
      </div>
    </div>
  );
}

const CRED_ICONS = [GraduationCap, Stethoscope, ClipboardCheck, Award, ShieldCheck];

export default function DoctorProfileMobile(c: any) {
  const { t, locale } = useLanguage();
  const bn = locale === "bn";
  // dd.* keys are not in the dictionaries yet, so t() fell back to English in BN mode.
  const L = (en: string, bnText: string) => (bn ? bnText : en);
  const { doctor, avgRating, reviews, next7Days, selectedDate, setSelectedDate, slots, slotsLoading, selectedSlot, setSelectedSlot,
    setSlotFilter, consultMode, setConsultMode, bookingType, setBookingType, paymentMethod, setPaymentMethod, booking, handleBook,
    message, onWriteReview, handleMessage, messaging } = c;
  const [chamberId, setChamberId] = useState("");
  const [more, setMore] = useState(false);
  const [moreSlots, setMoreSlots] = useState(false);
  const [allReviews, setAllReviews] = useState(false);
  const [tab, setTab] = useState("m-about");
  const [hotline, setHotline] = useState("");
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const lock = useRef(0);
  const saved = useSavedDoctors();

  const claimed = doctor.isClaimed !== false;
  const verified = claimed && doctor.verificationStatus === "VERIFIED";
  const name = doctor.displayName || doctor.user?.name || t("dp.unknown", "Unknown");
  const chambers: any[] = doctor.chambers || [];
  const mainChamber = chambers.find((x) => x.isPrimary) || chambers[0];
  const shownChamber = chambers.find((x) => x.id === chamberId) || mainChamber;
  const online = consultMode === "ONLINE";
  const totalReviews = doctor.totalReviews || 0;
  const exp = Number(doctor.experience) || 0;
  const degrees = doctor.degrees ? String(doctor.degrees).split(/[,;]+/).map((x: string) => x.trim()).filter(Boolean) : [];
  const services = doctor.services ? String(doctor.services).split(",").map((x: string) => x.trim()).filter(Boolean) : [];
  const insurances = doctor.insurances ? String(doctor.insurances).split(",").map((x: string) => x.trim()).filter(Boolean) : [];
  const subs = doctor.subSpecialties ? String(doctor.subSpecialties).split(",").map((x: string) => x.trim()).filter(Boolean) : [];
  const lic = doctor.licenseNumber && !String(doctor.licenseNumber).startsWith("TMP-") ? doctor.licenseNumber : "";
  const bio: string = doctor.bio || "";
  const long = bio.length > 190;
  const place = doctor.hospitalAffiliation || mainChamber?.name || "";
  const hasExp = doctor.experiences?.length > 0 || doctor.awards?.length > 0 || doctor.memberships?.length > 0;
  const hasServ = doctor.specialties?.length > 0 || subs.length > 0 || services.length > 0 || insurances.length > 0;

  // credential tiles: the listed qualifications, or the degree line
  const creds: { a: string; b?: string }[] = doctor.qualifications?.length > 0
    ? doctor.qualifications.map((q: any) => ({ a: q.degree, b: q.institution || (q.year ? String(q.year) : "") }))
    : degrees.map((d: string) => ({ a: d }));

  useEffect(() => {
    fetch("/api/settings/public").then((r) => r.json()).then((d) => { if (d?.hotlineNumber) setHotline(String(d.hotlineNumber)); }).catch(() => {});
  }, []); // eslint-disable-line

  const tabs = [
    { id: "m-about", label: L("About", "সম্পর্কে"), icon: <User size={16} />, show: true },
    { id: "m-exp", label: t("dp.experience", "Experience"), icon: <Briefcase size={16} />, show: hasExp },
    { id: "m-chamber", label: L("Chamber", "চেম্বার"), icon: <Building2 size={16} />, show: chambers.length > 0 },
    { id: "m-services", label: t("dp.services", "Services"), icon: <Stethoscope size={16} />, show: hasServ },
    { id: "m-reviews", label: L("Reviews", "রিভিউ"), icon: <Star size={16} />, show: true },
  ].filter((x) => x.show);
  const tabKey = tabs.map((x) => x.id).join(",");

  // highlight the tab of the section being read
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (Date.now() < lock.current) return;
        let cur = tabs[0]?.id || "m-about";
        for (const x of tabs) { const el = document.getElementById(x.id); if (el && el.getBoundingClientRect().top <= 130) cur = x.id; }
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) cur = tabs[tabs.length - 1]?.id || cur;
        setTab(cur);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, [tabKey]); // eslint-disable-line
  useEffect(() => {
    const el = tabsRef.current?.querySelector(`[data-tab="${tab}"]`) as HTMLElement | null;
    const box = tabsRef.current;
    if (el && box) box.scrollTo({ left: el.offsetLeft - 16, behavior: "smooth" });
  }, [tab]);
  const jump = (id: string) => { lock.current = Date.now() + 900; setTab(id); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const fees = [doctor.onlineFee, doctor.offlineFee].map(Number).filter((n) => n > 0);
  const setMode = (m: "IN_PERSON" | "ONLINE") => {
    setConsultMode(m); setSlotFilter(m); setBookingType(m === "ONLINE" ? "ONLINE" : "OFFLINE"); setSelectedSlot(null); setMoreSlots(false);
  };
  const fee = Number(((selectedSlot ? (selectedSlot.slotType === "ONLINE" || (selectedSlot.slotType === "BOTH" && bookingType === "ONLINE")) : online)
    ? (doctor.onlineFee || doctor.consultationFee || 0)
    : ((selectedSlot && selectedSlot.consultationFee) || doctor.offlineFee || doctor.consultationFee || 0)));
  const modeOk = (s: any) => online ? s.slotType !== "IN_PERSON" : s.slotType !== "ONLINE";
  const chamberOk = (s: any) => online || !chamberId || !shownChamber || s.slotType === "BOTH" || !s.chamberName || s.chamberName === shownChamber.name;
  const usable = slots.filter((s: any) => modeOk(s) && chamberOk(s));
  const periods = [
    { k: "m", icon: "🌅", label: t("dp.morning", "Morning"), test: (h: number) => h < 12 },
    { k: "a", icon: "☀️", label: t("dp.afternoon", "Afternoon"), test: (h: number) => h >= 12 && h < 16 },
    { k: "e", icon: "🌇", label: t("dp.evening", "Evening"), test: (h: number) => h >= 16 && h < 20 },
    { k: "n", icon: "🌙", label: t("dp.night", "Night"), test: (h: number) => h >= 20 },
  ];
  const groups = periods.map((g) => ({ ...g, list: usable.filter((s: any) => g.test(parseInt(String(s.startTime).slice(0, 2), 10) || 0)) })).filter((g) => g.list.length > 0);
  const free = usable.filter((s: any) => s.isAvailable);
  const preview = free.slice(0, usable.length > 4 ? 3 : 4);
  const showAll = moreSlots;
  const isSel = (s: any) => selectedSlot?.startTime === s.startTime && selectedSlot?.scheduleId === s.scheduleId;
  const slotLabel = (s: any) => (s.bookingMode === "SERIAL" ? `#${s.nextSerial}` : s.startTime);
  const mapHref = (ch: any) => ch?.mapUrl || (ch?.gpsLatitude && ch?.gpsLongitude ? `https://www.google.com/maps/search/?api=1&query=${ch.gpsLatitude},${ch.gpsLongitude}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([ch?.name, ch?.address, ch?.area, ch?.city].filter(Boolean).join(", "))}`);
  const dayText = (d: string) => (d ? new Date(d + "T00:00:00").toLocaleDateString(bn ? "bn-BD" : "en", { weekday: "short", month: "short", day: "2-digit", year: "numeric" }) : "");

  const loaded = reviews.length;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r: any) => r.rating === n).length }));

  const slotBtn = (s: any, i: number) => (
    <button key={i} type="button" disabled={!s.isAvailable} onClick={() => s.isAvailable && setSelectedSlot(s)} title={s.chamberName || undefined}
      className={`min-h-[44px] px-1 rounded-full border text-[13.5px] font-bold leading-tight flex items-center justify-center gap-1 transition active:scale-95 ${isSel(s) ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/30" : s.isAvailable ? "bg-white border-slate-200 text-slate-800" : "bg-slate-100 border-slate-200 text-slate-400 line-through"}`}>
      <span className="flex flex-col items-center">{slotLabel(s)}{s.bookingMode === "SERIAL" && <span className="text-[10px] font-normal opacity-80">~{s.estimatedTime}</span>}</span>
      {isSel(s) && <CheckCircle size={15} className="shrink-0" />}
    </button>
  );

  return (
    <div className="min-h-screen pb-8 overflow-x-hidden" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" }}>
      <MobileTopBar back />

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-100 via-sky-50 to-white">
        <Art src="/images/dash/banner-bg.webp" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-white/30 via-white/55 to-white/90 rtl:bg-gradient-to-l" />
        <button type="button" onClick={() => saved.toggle(doctor.id)} aria-pressed={saved.has(doctor.id)} aria-label={saved.has(doctor.id) ? L("Remove from saved doctors", "সংরক্ষিত তালিকা থেকে সরান") : L("Save doctor", "ডাক্তার সংরক্ষণ করুন")}
          className="absolute z-20 top-2.5 end-3 h-10 w-10 rounded-full bg-white/90 shadow flex items-center justify-center active:scale-90 transition"><Heart size={22} className={saved.has(doctor.id) ? "text-red-500 fill-red-500" : "text-slate-500"} /></button>
        <div className="relative z-10 px-4 pt-5 pb-5 flex gap-3.5 items-start">
          <div className="w-[132px] h-[172px] max-[380px]:w-[112px] max-[380px]:h-[150px] shrink-0 rounded-[26px] overflow-hidden bg-gradient-to-br from-sky-100 to-blue-50 ring-4 ring-white shadow-xl shadow-blue-900/20 flex items-center justify-center">
            {(doctor.photoUrl || doctor.user?.avatarUrl) ? <img src={doctor.photoUrl || doctor.user.avatarUrl} alt={name} className="w-full h-full object-cover" /> : <User className="text-blue-400" size={64} />}
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            {verified && <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-emerald-600 text-white text-[12px] font-extrabold shadow-sm"><CheckCircle size={14} />{L("Verified Doctor", "যাচাইকৃত ডাক্তার")}</span>}
            {!claimed && <span className="inline-flex items-center h-7 px-3 rounded-full bg-slate-200 text-slate-700 text-[11px] font-bold uppercase tracking-wide">{L("Directory listing", "ডিরেক্টরি তালিকা")}</span>}
            <h1 className="mt-1.5 text-[25px] max-[380px]:text-[22px] leading-[1.1] font-black text-slate-900">{bn ? "ডা." : "Dr."} {name}</h1>
            <p className="mt-1 text-[16px] font-extrabold text-blue-600 leading-tight">{doctor.specialty}</p>
            {claimed && totalReviews > 0 && (
              <div className="mt-2 flex items-center gap-1.5 flex-wrap"><Star size={18} className="text-amber-500 fill-amber-500" /><b className="text-[19px] text-slate-900 leading-none">{avgRating}</b><span className="text-[12px] text-slate-600">({totalReviews} {totalReviews === 1 ? L("review", "রিভিউ") : L("reviews", "রিভিউ")})</span></div>
            )}
            {exp > 0 && <div className="mt-2 inline-flex items-center gap-1.5 h-9 px-3 whitespace-nowrap rounded-full bg-gradient-to-r from-blue-700 to-blue-500 text-white text-[13px] font-bold shadow-md shadow-blue-600/25"><Briefcase size={15} />{exp}{exp >= 5 ? "+" : ""} {L("Years Experience", "বছরের অভিজ্ঞতা")}</div>}
          </div>
        </div>
      </section>

      <div className="px-3 space-y-3.5 -mt-1">
        {/* Credentials */}
        {creds.length > 0 && (
          <div className={card + " p-2"}>
            <div className="flex gap-2 overflow-x-auto snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {creds.map((q, i) => {
                const I = CRED_ICONS[i % CRED_ICONS.length];
                return (
                  <div key={i} className="snap-start shrink-0 w-[92px] rounded-2xl bg-gradient-to-b from-sky-50 to-white border border-blue-50 px-1.5 py-2.5 flex flex-col items-center text-center gap-1">
                    <I size={26} className="text-blue-600" />
                    <span className="text-[12.5px] font-extrabold text-slate-900 leading-tight line-clamp-2">{q.a}</span>
                    {q.b ? <span className="text-[10px] text-slate-500 leading-tight line-clamp-1 w-full">{q.b}</span> : null}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Hospital + registration */}
        {(place || lic) && (
          <div className={card + " grid divide-x divide-slate-100 rtl:divide-x-reverse " + (place && lic ? "grid-cols-2" : "grid-cols-1")}>
            {place && (
              <button type="button" onClick={() => chambers.length > 0 && jump("m-chamber")} className="p-3.5 flex items-center gap-2.5 text-start min-w-0">
                <span className="h-11 w-11 shrink-0 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center"><Building2 size={24} /></span>
                <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13.5px] font-extrabold text-slate-900 line-clamp-2">{place}</span><span className="block text-[11px] text-blue-600 font-semibold mt-0.5">{L("Primary chamber", "প্রধান চেম্বার")}</span></span>
                {chambers.length > 0 && <ChevronRight size={16} className="shrink-0 text-blue-600 rtl:rotate-180" />}
              </button>
            )}
            {lic && (
              <div className="p-3.5 flex items-center gap-2.5 min-w-0">
                <span className={`h-11 w-11 shrink-0 rounded-2xl flex items-center justify-center ${verified ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}><ShieldCheck size={26} /></span>
                <span className="min-w-0 flex-1 leading-tight"><span className="block text-[13.5px] font-extrabold text-slate-900">{verified ? L("BMDC Registered", "BMDC নিবন্ধিত") : L("License", "লাইসেন্স")}</span><span className="block text-[12px] text-slate-600 font-mono truncate">{lic}</span><span className={`block text-[11px] font-semibold mt-0.5 ${verified ? "text-emerald-600" : "text-slate-500"}`}>{verified ? L("Verified & Trusted", "যাচাইকৃত ও বিশ্বস্ত") : L("Not verified yet", "এখনো যাচাই হয়নি")}</span></span>
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="sticky top-[60px] z-40 -mx-3 px-3 py-2 bg-gradient-to-b from-[#eef5ff] to-[#eef5ff]/90 backdrop-blur">
          <div ref={tabsRef} className="relative flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((x) => (
              <button key={x.id} data-tab={x.id} type="button" onClick={() => jump(x.id)} className={`shrink-0 h-11 px-4 rounded-full text-[14px] font-bold flex items-center gap-2 border transition ${tab === x.id ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/25" : "bg-white border-slate-200 text-slate-800"}`}>
                <span className={tab === x.id ? "" : "text-blue-600"}>{x.icon}</span>{x.label}
              </button>
            ))}
          </div>
        </div>

        {/* About */}
        <section id="m-about" className={card + " p-4 scroll-mt-32"}>
          <Title>{bn ? `ডা. ${name} সম্পর্কে` : `About Dr. ${name}`}</Title>
          <div className="flex gap-3 items-start">
            <div className="min-w-0 flex-1">
              {bio ? (<>
                <p className={`text-[14.5px] leading-relaxed text-slate-700 ${more || !long ? "" : "line-clamp-5"}`}>{bio}</p>
                {long && <button type="button" onClick={() => setMore(!more)} className="mt-1.5 text-[14px] font-bold text-blue-600 inline-flex items-center gap-1">{more ? L("Show less", "কম দেখুন") : L("Read More", "আরও পড়ুন")}{more ? <ChevronDown size={15} className="rotate-180" /> : <ArrowRight size={15} className="rtl:rotate-180" />}</button>}
              </>) : <p className="text-sm text-slate-500">{L("The doctor has not added a description yet.", "ডাক্তার এখনো কোনো বিবরণ যোগ করেননি।")}</p>}
            </div>
            {exp > 0 && <Laurel years={exp} label={L("Years Experience", "বছরের অভিজ্ঞতা")} />}
          </div>
          {(doctor.languages || doctor.emergencyAvailable || doctor.videoIntroUrl) && (
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-2 text-[13px]">
              {doctor.languages && <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200 px-3 py-1.5 text-slate-700 font-semibold"><Languages size={14} className="text-blue-600" />{doctor.languages}</span>}
              {doctor.emergencyAvailable && <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-100 px-3 py-1.5 text-red-600 font-bold"><Activity size={14} />{t("dp.emergency", "Emergency Available")}</span>}
              {doctor.videoIntroUrl && <a href={doctor.videoIntroUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 border border-purple-100 px-3 py-1.5 text-purple-700 font-bold"><Video size={14} />{t("dp.video", "Watch Intro Video")}</a>}
            </div>
          )}
        </section>

        {/* Booking */}
        {!claimed ? (
          <section id="slots" className={card + " p-5 text-center space-y-3 scroll-mt-32"}>
            <p className="font-extrabold text-slate-900 text-lg">{doctor.isClaimedReal ? L("Claimed, but KYC not approved yet", "দাবি করা হয়েছে, কিন্তু KYC এখনো অনুমোদিত হয়নি") : L("This profile is not claimed yet", "এই প্রোফাইলটি এখনো দাবি করা হয়নি")}</p>
            <p className="text-sm text-slate-600">{doctor.isClaimedReal ? L("Online booking and new reviews stay closed until KYC is approved.", "KYC অনুমোদিত না হওয়া পর্যন্ত অনলাইন বুকিং ও নতুন রিভিউ বন্ধ থাকবে।") : L("Online booking is available once the doctor joins Tshastho.", "ডাক্তার Tshastho-তে যোগ দিলেই অনলাইন বুকিং চালু হবে।")}</p>
            {lic && !doctor.isClaimedReal && <a href={`/register/doctor?bmdc=${encodeURIComponent(doctor.licenseNumber || "")}`} className="inline-block bg-slate-800 text-white px-5 py-3 rounded-2xl text-sm font-bold">{L("Are you this doctor? Claim this profile", "আপনি কি এই ডাক্তার? প্রোফাইলটি দাবি করুন")}</a>}
          </section>
        ) : (
          <section id="slots" className="rounded-[26px] overflow-hidden shadow-[0_12px_36px_rgba(30,64,175,0.18)] border border-blue-100 bg-white scroll-mt-32">
            <div className="relative px-4 pt-4 pb-14 text-white bg-gradient-to-r from-blue-700 via-blue-600 to-emerald-500 overflow-hidden">
              <Calendar size={120} className="absolute -end-5 -top-3 text-white/15 -rotate-6" />
              <div className="relative flex items-center gap-3">
                <span className="h-12 w-12 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0"><Calendar size={26} /></span>
                <div className="min-w-0"><div className="text-[21px] font-black leading-tight">{L("Book Appointment", "অ্যাপয়েন্টমেন্ট বুক করুন")}</div><div className="text-[13px] text-white/85">{L("Choose your preferred date & time", "পছন্দের তারিখ ও সময় বাছুন")}</div></div>
              </div>
            </div>
            <div className="relative -mt-11 px-3 pb-4 space-y-3">
              <div className="grid grid-cols-2 gap-1.5 rounded-full bg-white/95 p-1.5 shadow-lg shadow-blue-900/10 border border-white">
                <button type="button" disabled={doctor.inPersonAvailable === false} onClick={() => setMode("IN_PERSON")} className={`h-11 rounded-full text-[14.5px] font-extrabold flex items-center justify-center gap-2 disabled:opacity-40 transition ${!online ? "bg-gradient-to-r from-blue-700 to-blue-500 text-white shadow-md shadow-blue-600/30" : "text-slate-700"}`}><User size={17} />{L("In-Person", "সরাসরি")}</button>
                <button type="button" disabled={doctor.onlineAvailable === false} onClick={() => setMode("ONLINE")} className={`h-11 rounded-full text-[14.5px] font-extrabold flex items-center justify-center gap-2 disabled:opacity-40 transition ${online ? "bg-gradient-to-r from-blue-700 to-blue-500 text-white shadow-md shadow-blue-600/30" : "text-slate-700"}`}><Video size={17} />{L("Online", "অনলাইন")}</button>
              </div>

              {!online && chambers.length > 1 && (
                <label className="relative block">
                  <span className="flex items-center gap-2 h-12 px-3.5 rounded-2xl border border-slate-200 bg-white text-[14px] font-bold text-slate-800"><Building2 size={18} className="text-blue-600 shrink-0" /><span className="flex-1 truncate">{shownChamber && chamberId ? shownChamber.name : L("All chambers", "সব চেম্বার")}</span><ChevronDown size={17} className="text-slate-500 shrink-0" /></span>
                  <select aria-label={L("Select Chamber", "চেম্বার বাছুন")} value={chamberId} onChange={(e) => { setChamberId(e.target.value); setSelectedSlot(null); }} className="absolute inset-0 h-full w-full opacity-0 text-base">
                    <option value="">{L("All chambers", "সব চেম্বার")}</option>{chambers.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
                  </select>
                </label>
              )}

              <div className="flex items-center gap-2.5">
                <label className="relative flex-1 min-w-0">
                  <span className="flex items-center gap-2 h-12 px-3 rounded-2xl border border-slate-200 bg-white text-[14px] font-bold text-slate-900"><Calendar size={18} className="text-blue-600 shrink-0" /><span className="flex-1 truncate">{dayText(selectedDate)}</span><ChevronDown size={17} className="text-slate-600 shrink-0" /></span>
                  <select aria-label={t("dp.selectDate", "Select Date")} value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setMoreSlots(false); }} className="absolute inset-0 h-full w-full opacity-0 text-base">
                    {next7Days.map((d: any) => <option key={d.date} value={d.date}>{dayText(d.date)}{d.isToday ? ` · ${t("dp.today", "Today")}` : ""}</option>)}
                  </select>
                </label>
                <span className="shrink-0 text-[13px] font-bold text-blue-700">{t("dp.slots", "Available Slots")}</span>
              </div>

              {slotsLoading ? <p className="text-center text-sm text-slate-500 py-5">{t("dp.loadingSlots", "Loading slots...")}</p>
                : usable.length === 0 ? <p className="text-center text-sm text-slate-500 py-5 rounded-2xl bg-slate-50">{t("dp.noSlots", "No slots available on this date.")}</p>
                : !showAll ? (
                  <div className="grid grid-cols-4 gap-2">
                    {preview.map(slotBtn)}
                    {usable.length > 4 && <button type="button" onClick={() => setMoreSlots(true)} className="min-h-[44px] rounded-full border border-blue-200 bg-white text-blue-700 text-[13.5px] font-bold flex items-center justify-center gap-1">{L("More", "আরও")}<ChevronDown size={15} /></button>}
                    {preview.length === 0 && <p className="col-span-4 text-center text-sm text-slate-500 py-3">{L("All slots on this date are booked.", "এই তারিখের সব সময় বুক হয়ে গেছে।")}</p>}
                  </div>
                ) : (
                  <div className="space-y-3 rounded-2xl bg-slate-50 border border-slate-100 p-2.5">
                    {groups.map((g) => (
                      <div key={g.k}><div className="text-[12px] font-extrabold text-slate-500 mb-1.5">{g.icon} {g.label} · {g.list.filter((s: any) => s.isAvailable).length}/{g.list.length}</div>
                        <div className="grid grid-cols-3 gap-2">{g.list.map(slotBtn)}</div></div>
                    ))}
                    <button type="button" onClick={() => setMoreSlots(false)} className="w-full h-10 rounded-full text-blue-700 text-[13.5px] font-bold flex items-center justify-center gap-1">{L("Show less", "কম দেখুন")}<ChevronDown size={15} className="rotate-180" /></button>
                  </div>
                )}

              {!online && selectedSlot && selectedSlot.slotType !== "ONLINE" && !(selectedSlot.slotType === "BOTH" && bookingType === "ONLINE") && (
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setPaymentMethod("WALLET")} className={`min-h-[44px] px-2 rounded-2xl border-2 text-[13px] font-bold ${paymentMethod === "WALLET" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500"}`}>{t("dp.wallet", "Wallet")}</button>
                  <button type="button" onClick={() => setPaymentMethod("CASH")} className={`min-h-[44px] px-2 rounded-2xl border-2 text-[13px] font-bold ${paymentMethod === "CASH" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}>{t("dp.cash", "Cash at Chamber")}</button>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-100 px-4 py-2.5">
                <div className="text-[13px] text-slate-600 min-w-0">{selectedSlot ? <>{dayText(selectedDate)} • <b className="text-slate-900">{slotLabel(selectedSlot)}</b></> : L("Pick a time slot", "একটি সময় বাছুন")}</div>
                <div className="text-[22px] font-black text-slate-900 shrink-0">৳{fee.toFixed(0)}</div>
              </div>

              <button type="button" onClick={handleBook} disabled={booking || !selectedSlot} className="w-full h-[54px] rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16.5px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-50 active:scale-[0.99]">
                <CheckCircle size={20} />{booking ? t("dp.booking", "Booking...") : L("Confirm Appointment", "অ্যাপয়েন্টমেন্ট নিশ্চিত করুন")}{!booking && <ArrowRight size={19} className="rtl:rotate-180" />}
              </button>
              {message && <div className={`p-3 rounded-2xl text-[13.5px] ${message.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{message}</div>}
              <button type="button" onClick={handleMessage} disabled={messaging} className="w-full h-12 rounded-2xl bg-white border border-blue-200 text-blue-700 font-bold text-[14.5px] flex items-center justify-center gap-2 disabled:opacity-50"><MessageSquare size={18} />{L("Message Doctor", "ডাক্তারকে বার্তা পাঠান")}</button>
              <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-slate-600"><ShieldCheck size={15} className="text-blue-600" />{L("Your data is secure and confidential", "আপনার তথ্য নিরাপদ ও গোপনীয়")}</p>
            </div>
          </section>
        )}

        {/* Experience / awards / memberships */}
        {hasExp && (
          <section id="m-exp" className={card + " p-4 space-y-4 scroll-mt-32"}>
            {doctor.experiences?.length > 0 && (<div><Title>{t("dp.experience", "Experience")}</Title>
              <div className="space-y-3">{doctor.experiences.map((e: any) => (<div key={e.id} className="flex gap-3"><div className="w-1 rounded-full bg-blue-200" /><div><div className="font-bold text-[14.5px] text-slate-900">{e.hospitalName}</div><div className="mt-0.5 inline-block rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">{e.designation}</div><div className="text-[12px] text-slate-500">{e.startYear ? e.startYear + " – " : ""}{e.isCurrent ? L("Present", "বর্তমান") : e.endYear}</div></div></div>))}</div></div>)}
            {doctor.awards?.length > 0 && (<div><Title>{t("dp.awards", "Awards & Recognitions")}</Title>
              <div className="space-y-3">{doctor.awards.map((a: any) => (<div key={a.id} className="flex gap-3"><span className="h-9 w-9 rounded-full bg-amber-50 flex items-center justify-center shrink-0"><Award size={17} className="text-amber-500" /></span><div><div className="font-bold text-[14.5px] text-slate-900">{a.title}</div><div className="text-[12.5px] text-slate-600">{[a.issuer, a.year].filter(Boolean).join(" • ")}</div></div></div>))}</div></div>)}
            {doctor.memberships?.length > 0 && (<div><Title>{t("dp.memberships", "Memberships")}</Title>
              <div className="flex flex-wrap gap-2">{doctor.memberships.map((m: any) => <span key={m.id} className="text-[13px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-xl px-3 py-1.5">{m.organization}{m.role ? ` · ${m.role}` : ""}</span>)}</div></div>)}
          </section>
        )}

        {/* Chambers */}
        {chambers.length > 0 && (
          <section id="m-chamber" className={card + " p-4 scroll-mt-32"}>
            <Title>{L("Chamber & Practice", "চেম্বার ও প্র্যাকটিস")}</Title>
            {chambers.length > 1 && (
              <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mb-3">
                {chambers.map((ch) => { const on = ch.id === shownChamber?.id; return (
                  <button key={ch.id} type="button" onClick={() => setChamberId(ch.id)} className={`shrink-0 max-w-[75%] h-11 px-4 rounded-full border text-[13.5px] font-bold flex items-center gap-2 ${on ? "bg-blue-50 border-blue-300 text-blue-800" : "bg-white border-slate-200 text-slate-700"}`}><Building2 size={16} className="text-blue-600 shrink-0" /><span className="truncate">{ch.name}</span>{ch.isPrimary && <span className="text-[10px] font-bold bg-blue-600 text-white rounded-full px-2 py-0.5 shrink-0">{L("Main Chamber", "প্রধান চেম্বার")}</span>}</button>); })}
              </div>
            )}
            {shownChamber && (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 flex gap-3">
                <span className="h-14 w-14 shrink-0 rounded-2xl bg-gradient-to-br from-sky-100 to-blue-50 flex items-center justify-center"><Building2 size={28} className="text-blue-500" /></span>
                <div className="min-w-0 flex-1 space-y-1.5 text-[13.5px] text-slate-700">
                  <div className="font-extrabold text-slate-900 text-[15px] flex items-center gap-2 flex-wrap">{shownChamber.name}{chambers.length === 1 && shownChamber.isPrimary && <span className="text-[10px] font-bold bg-blue-600 text-white rounded-full px-2 py-0.5">{L("Main Chamber", "প্রধান চেম্বার")}</span>}</div>
                  <div className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 text-blue-600 shrink-0" /><span>{[shownChamber.address, shownChamber.area, shownChamber.city].filter(Boolean).join(", ")}</span></div>
                  {shownChamber.operatingHours && <div className="flex items-start gap-2"><Clock size={15} className="mt-0.5 text-blue-600 shrink-0" />{shownChamber.operatingHours}</div>}
                  {(shownChamber.phone || doctor.bookingPhone) && <a href={`tel:${shownChamber.phone || doctor.bookingPhone}`} className="flex items-center gap-2"><Phone size={15} className="text-blue-600" />{shownChamber.phone || doctor.bookingPhone}</a>}
                  <a href={mapHref(shownChamber)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-1 h-10 px-4 rounded-full bg-white border border-blue-200 text-[13.5px] font-bold text-blue-600">{L("View on Map", "ম্যাপে দেখুন")}<ExternalLink size={14} /></a>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Specialization / services */}
        {hasServ && (
          <section id="m-services" className={card + " p-4 space-y-4 scroll-mt-32"}>
            {(doctor.specialties?.length > 0 || subs.length > 0) && (<div><Title>{t("dp.specialties", "Specialization")}</Title>
              <div className="flex flex-wrap gap-2">
                {(doctor.specialties || []).map((s: any, i: number) => <span key={"s" + i} className={`px-3.5 py-1.5 rounded-full text-[13.5px] font-semibold ${s.isPrimary ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700 border border-blue-100"}`}>{s.name}</span>)}
                {subs.map((s) => <span key={s} className="px-3.5 py-1.5 rounded-full text-[13.5px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">{s}</span>)}
              </div></div>)}
            {services.length > 0 && (<div><Title>{t("dp.services", "Services")}</Title>
              <ul className="space-y-2">{services.map((s) => <li key={s} className="flex items-start gap-2 text-[14px] text-slate-700"><CheckCircle size={17} className="text-emerald-500 mt-0.5 shrink-0" />{s}</li>)}</ul></div>)}
            {insurances.length > 0 && (<div><Title>{t("dp.insurances", "Accepted Insurances")}</Title>
              <div className="flex flex-wrap gap-2">{insurances.map((s) => <span key={s} className="text-[13px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1.5 flex items-center gap-1.5"><ShieldCheck size={14} />{s}</span>)}</div></div>)}
          </section>
        )}

        {/* Reviews */}
        <section id="m-reviews" className={card + " p-4 scroll-mt-32"}>
          <Title right={<button type="button" onClick={onWriteReview} disabled={!onWriteReview} title={!onWriteReview ? L("Reviews are open only for KYC-verified doctors", "শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রেই রিভিউ দেওয়া যাবে") : undefined} className="shrink-0 h-9 px-3.5 rounded-full text-[12.5px] font-bold text-blue-600 bg-blue-50 border border-blue-100 disabled:opacity-50 disabled:pointer-events-none">{L("Write Review", "রিভিউ লিখুন")}</button>}>
            {L("Patient Reviews", "রোগীর রিভিউ")} ({totalReviews})
          </Title>
          {loaded === 0 ? <p className="text-center text-slate-500 text-sm py-5">{t("dp.noReviews", "No reviews yet. Be the first to review!")}</p> : (<>
            <div className="flex items-center gap-4">
              <div className="text-center shrink-0">
                <div className="text-[40px] leading-none font-black text-blue-700">{avgRating}</div>
                <div className="flex justify-center mt-1.5">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={16} className={s <= Math.round(Number(avgRating)) ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}</div>
                <div className="text-[11.5px] text-slate-500 mt-1.5">{L("Based on", "মোট রিভিউ:")} {totalReviews || loaded}</div>
              </div>
              <div className="flex-1 min-w-0 space-y-1.5">{dist.map((d) => { const p = Math.round((d.c / loaded) * 100); return (
                <div key={d.n} className="flex items-center gap-2 text-[12px] text-slate-600"><span className="w-7 flex items-center gap-0.5 shrink-0">{d.n}<Star size={11} className="fill-amber-400 text-amber-400" /></span>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${p}%` }} /></div><span className="w-9 text-end shrink-0">{p}%</span></div>); })}</div>
            </div>
            <div className="mt-4 space-y-3">
              {(allReviews ? reviews : reviews.slice(0, 3)).map((r: any) => (
                <div key={r.id} className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">{r.patient?.avatarUrl ? <img src={r.patient.avatarUrl} alt="" className="w-full h-full object-cover" /> : (r.patient?.name?.charAt(0) || "P")}</span>
                    <span className="min-w-0 flex-1"><span className="block text-[14px] font-bold text-slate-800 truncate">{r.patient?.name || t("dp.anon", "Anonymous Patient")}</span><span className="flex">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={12} className={s <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}</span></span>
                    <span className="text-[11px] text-slate-400 shrink-0">{new Date(r.createdAt).toLocaleDateString(bn ? "bn-BD" : "en")}</span>
                  </div>
                  {r.comment && <p className="text-[14px] text-slate-600 mt-2">“{r.comment}”</p>}
                </div>
              ))}
            </div>
            {reviews.length > 3 && <button type="button" onClick={() => setAllReviews(!allReviews)} className="mt-3 w-full h-11 rounded-full border border-blue-200 text-blue-700 text-[14px] font-bold flex items-center justify-center gap-1.5">{allReviews ? L("Show less", "কম দেখুন") : L("View All Reviews", "সব রিভিউ দেখুন")}{allReviews ? <ChevronDown size={16} className="rotate-180" /> : <ArrowRight size={16} className="rtl:rotate-180" />}</button>}
          </>)}
        </section>

        {/* Trust strip (only things that are true for this profile) */}
        <section className="rounded-[22px] bg-emerald-50/80 border border-emerald-100 py-3 px-2 grid gap-1 text-[12px] text-center" style={{ gridTemplateColumns: `repeat(${1 + (verified ? 1 : 0) + (hotline ? 1 : 0)},minmax(0,1fr))` }}>
          {verified && <div className="flex flex-col items-center gap-1 min-w-0 px-1"><ShieldCheck size={26} className="text-emerald-600" /><span className="leading-tight"><b className="block text-slate-900">{L("Verified Profile", "যাচাইকৃত প্রোফাইল")}</b><span className="text-slate-600">{L("BMDC checked", "BMDC যাচাই করা")}</span></span></div>}
          <div className="flex flex-col items-center gap-1 min-w-0 px-1"><BadgeCheck size={26} className="text-blue-600" /><span className="leading-tight"><b className="block text-slate-900">{L("Secure", "নিরাপদ")}</b><span className="text-slate-600">{L("Confidential", "গোপনীয়")}</span></span></div>
          {hotline && <a href={`tel:${hotline}`} className="flex flex-col items-center gap-1 min-w-0 px-1"><Headset size={26} className="text-blue-600" /><span className="leading-tight"><b className="block text-slate-900">{L("Support", "সহায়তা")}</b><span className="text-slate-600 block truncate">{hotline}</span></span></a>}
        </section>
      </div>
      <PatientBottomNav />
    </div>
  );
}
