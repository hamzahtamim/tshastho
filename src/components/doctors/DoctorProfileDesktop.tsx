"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Star, Award, Briefcase, MapPin, Phone, Clock, MessageSquare, Calendar, CheckCircle, User, GraduationCap, Languages, Building2, Activity, Video, ShieldCheck, ExternalLink, Stethoscope, Info, BadgeCheck, ChevronDown } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import DesktopNav from "./DesktopNav";
import { Art } from "./art";

const card = "bg-white rounded-[22px] border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const h3 = "flex items-center gap-2.5 text-[17px] font-extrabold text-slate-900";

function Head({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <h3 className={h3 + " mb-3"}><span className="h-8 w-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">{icon}</span>{children}</h3>;
}
const goto = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

export default function DoctorProfileDesktop(c: any) {
  const { t, locale } = useLanguage();
  const bn = locale === "bn";
  // dd.* keys are not in the dictionaries yet, so t() fell back to English in BN mode.
  const L = (en: string, bnText: string) => (bn ? bnText : en);
  const { doctor, avgRating, reviews, next7Days, selectedDate, setSelectedDate, slots, slotsLoading, selectedSlot, setSelectedSlot,
    setSlotFilter, consultMode, setConsultMode, bookingType, setBookingType, paymentMethod, setPaymentMethod, booking, handleBook,
    message, onWriteReview, handleMessage, messaging } = c;
  const [chamberId, setChamberId] = useState("");
  const [more, setMore] = useState(false);


  const claimed = doctor.isClaimed !== false;
  const verified = claimed && doctor.verificationStatus === "VERIFIED";
  const name = doctor.displayName || doctor.user?.name || t("dp.unknown", "Unknown");
  const chambers: any[] = doctor.chambers || [];
  const mainChamber = chambers.find((x) => x.isPrimary) || chambers[0];
  const shownChamber = chambers.find((x) => x.id === chamberId) || mainChamber;
  const online = consultMode === "ONLINE";
  const totalReviews = doctor.totalReviews || 0;
  const degrees = doctor.degrees ? String(doctor.degrees).split(/[,;]+/).map((x: string) => x.trim()).filter(Boolean) : [];
  const services = doctor.services ? String(doctor.services).split(",").map((x: string) => x.trim()).filter(Boolean) : [];
  const insurances = doctor.insurances ? String(doctor.insurances).split(",").map((x: string) => x.trim()).filter(Boolean) : [];
  const subs = doctor.subSpecialties ? String(doctor.subSpecialties).split(",").map((x: string) => x.trim()).filter(Boolean) : [];
  const lic = doctor.licenseNumber && !String(doctor.licenseNumber).startsWith("TMP-") ? doctor.licenseNumber : "";
  const bio: string = doctor.bio || "";
  const long = bio.length > 280;

  const fees = [doctor.onlineFee, doctor.offlineFee].map(Number).filter((n) => n > 0);
  const feeText = fees.length > 1 && Math.min(...fees) !== Math.max(...fees) ? `৳${Math.min(...fees)}–${Math.max(...fees)}` : `৳${Number(fees[0] || doctor.consultationFee || 0).toFixed(0)}`;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r: any) => r.rating === n).length }));
  const loaded = reviews.length;

  const setMode = (m: "IN_PERSON" | "ONLINE") => {
    setConsultMode(m); setSlotFilter(m); setBookingType(m === "ONLINE" ? "ONLINE" : "OFFLINE"); setSelectedSlot(null);
  };
  const fee = Number(((selectedSlot ? (selectedSlot.slotType === "ONLINE" || (selectedSlot.slotType === "BOTH" && bookingType === "ONLINE")) : online)
    ? (doctor.onlineFee || doctor.consultationFee || 0)
    : ((selectedSlot && selectedSlot.consultationFee) || doctor.offlineFee || doctor.consultationFee || 0)));

  const modeOk = (s: any) => online ? s.slotType !== "IN_PERSON" : s.slotType !== "ONLINE";
  const chamberOk = (s: any) => online || !chamberId || !shownChamber || s.slotType === "BOTH" || !s.chamberName || s.chamberName === shownChamber.name;
  const periods = [
    { k: "m", icon: "🌅", label: t("dp.morning", "Morning"), test: (h: number) => h < 12 },
    { k: "a", icon: "☀️", label: t("dp.afternoon", "Afternoon"), test: (h: number) => h >= 12 && h < 16 },
    { k: "e", icon: "🌇", label: t("dp.evening", "Evening"), test: (h: number) => h >= 16 && h < 20 },
    { k: "n", icon: "🌙", label: t("dp.night", "Night"), test: (h: number) => h >= 20 },
  ];
  const groups = periods.map((g) => ({ ...g, list: slots.filter((s: any) => modeOk(s) && chamberOk(s) && g.test(parseInt(String(s.startTime).slice(0, 2), 10) || 0)) })).filter((g) => g.list.length > 0);
  const mapHref = (ch: any) => ch?.mapUrl || (ch?.gpsLatitude && ch?.gpsLongitude ? `https://www.google.com/maps/search/?api=1&query=${ch.gpsLatitude},${ch.gpsLongitude}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([ch?.name, ch?.address, ch?.area, ch?.city].filter(Boolean).join(", "))}`);

  const tab = "h-11 px-3 xl:px-5 rounded-full text-[13px] xl:text-sm font-bold flex items-center gap-1.5 xl:gap-2 whitespace-nowrap transition";

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 28%,#f8fafc 100%)" }}>
      <DesktopNav />
      <main className="max-w-[1680px] mx-auto px-6 xl:px-8 pt-4 pb-16">
        <nav aria-label="breadcrumb" className="flex items-center gap-2 text-sm text-slate-600 mb-4">
          <Link href="/" className="font-semibold hover:text-blue-600">{t("nav.home", "Home")}</Link><span>›</span>
          <Link href="/doctors" className="font-semibold text-blue-600">{t("w.Find Doctors", "Find Doctors")}</Link><span>›</span>
          <span className="font-semibold text-slate-800">{t("dp.details", "Doctor Details")}</span>
        </nav>

        <div className="grid grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
          <div className="min-w-0 space-y-5">
            {/* Hero */}
            <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-sky-100 via-sky-50 to-white shadow-[0_10px_40px_rgba(30,64,175,0.12)] min-h-[230px]">
              <Art src="/images/dash/banner-bg.webp" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-white/10 rtl:bg-gradient-to-l" />
              <div className="relative z-10 flex gap-7 p-6">
                <div className="w-[180px] h-[200px] shrink-0 rounded-[26px] overflow-hidden bg-gradient-to-br from-sky-100 to-blue-50 ring-4 ring-white shadow-xl shadow-blue-900/15 flex items-center justify-center">
                  {(doctor.photoUrl || doctor.user?.avatarUrl) ? <img src={doctor.photoUrl || doctor.user.avatarUrl} alt={name} className="w-full h-full object-cover" /> : <User className="text-blue-500" size={72} />}
                </div>
                <div className="min-w-0 flex-1 pt-1">
                  {verified && <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-emerald-600 text-white text-sm font-bold"><CheckCircle size={15} />{L("Verified Doctor", "যাচাইকৃত ডাক্তার")}</span>}
                  {!claimed && <span className="inline-flex items-center h-8 px-3 rounded-full bg-slate-200 text-slate-700 text-xs font-bold uppercase tracking-wide">{L("Directory listing", "ডিরেক্টরি তালিকা")}</span>}
                  <h1 className="mt-2 text-[34px] xl:text-[40px] leading-tight font-black text-slate-900 flex items-center gap-2.5 flex-wrap">{bn ? "ডা." : "Dr."} {name}{verified && <BadgeCheck size={30} className="text-blue-600 shrink-0" />}</h1>
                  <p className="text-xl font-extrabold text-blue-600 mt-0.5">{doctor.specialty}</p>
                  {degrees.length > 0 && <p className="mt-2 text-sm font-semibold text-slate-700">{degrees.join(", ")}</p>}
                  {doctor.hospitalAffiliation && <p className="mt-1 text-sm text-slate-600 flex items-center gap-1.5"><Building2 size={14} />{doctor.hospitalAffiliation}</p>}
                </div>
                <div className="hidden xl:block self-center text-end font-serif italic font-bold text-[30px] leading-tight text-blue-700 -rotate-6 pe-2 pointer-events-none">{L("Your Health", "আপনার স্বাস্থ্য")}<br />{L("Our Priority", "আমাদের অগ্রাধিকার")}</div>
              </div>
              {(
                <div className="relative z-10 mx-6 mb-6 -mt-1 grid grid-cols-2 xl:grid-cols-4 gap-3">
                  {[
                    totalReviews > 0 && { i: <Star size={22} className="text-amber-500 fill-amber-500" />, a: avgRating, b: `${totalReviews} ${totalReviews === 1 ? L("review", "রিভিউ") : L("reviews", "রিভিউ")}` },
                    Number(doctor.experience) > 0 && { i: <Briefcase size={22} className="text-blue-600" />, a: `${doctor.experience}`, b: L("Years Experience", "বছরের অভিজ্ঞতা") },
                    (fees.length > 0 || Number(doctor.consultationFee) > 0) && { i: <span className="text-xl font-black text-emerald-600">৳</span>, a: feeText, b: t("dp.fees", "Consultation Fee") },
                    (doctor.hospitalAffiliation || mainChamber?.name) && { i: <Building2 size={22} className="text-blue-600" />, a: doctor.hospitalAffiliation || mainChamber?.name, b: L("Primary chamber", "প্রধান চেম্বার"), small: true },
                  ].filter(Boolean).map((x: any, k) => (
                    <div key={k} className="rounded-2xl bg-white/85 backdrop-blur border border-white shadow-sm px-4 py-3 flex items-center gap-3 min-w-0">
                      <span className="shrink-0">{x.i}</span>
                      <span className="min-w-0 leading-tight"><span className={`block font-extrabold text-slate-900 ${x.small ? "text-sm line-clamp-2" : "text-xl"}`}>{x.a}</span><span className="block text-xs text-slate-600 truncate">{x.b}</span></span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Tabs */}
            <div className="flex gap-2 bg-white/80 rounded-full p-1.5 border border-slate-100 shadow-sm overflow-x-auto">
              <button onClick={() => goto("dp-overview")} className={tab + " bg-blue-600 text-white"}><User size={16} />{L("Overview", "সারসংক্ষেপ")}</button>
              {(doctor.qualifications?.length > 0) && <button onClick={() => goto("dp-qual")} className={tab + " text-slate-700 hover:bg-slate-100"}><GraduationCap size={16} className="text-blue-600" />{t("dp.qualifications", "Qualifications")}</button>}
              {chambers.length > 0 && <button onClick={() => goto("dp-chamber")} className={tab + " text-slate-700 hover:bg-slate-100"}><Building2 size={16} className="text-blue-600" />{L("Chamber & Schedule", "চেম্বার ও শিডিউল")}</button>}
              <button onClick={() => goto("dp-reviews")} className={tab + " text-slate-700 hover:bg-slate-100"}><Star size={16} className="text-blue-600" />{t("dp.reviews", "Reviews")} ({totalReviews})</button>
              {(services.length > 0 || insurances.length > 0) && <button onClick={() => goto("dp-services")} className={tab + " text-slate-700 hover:bg-slate-100"}><Stethoscope size={16} className="text-blue-600" />{t("dp.services", "Services")}</button>}
            </div>

            {/* About / highlights / reviews */}
            <div id="dp-overview" className="grid grid-cols-2 xl:grid-cols-3 gap-5 scroll-mt-24">
              <section className={card + " p-5"}>
                <Head icon={<Info size={17} />}>{L("About the Doctor", "ডাক্তার সম্পর্কে")}</Head>
                {bio ? (<>
                  <p className={`text-[15px] leading-relaxed text-slate-700 ${more || !long ? "" : "line-clamp-5"}`}>{bio}</p>
                  {long && <button onClick={() => setMore(!more)} className="mt-2 text-sm font-bold text-blue-600 inline-flex items-center gap-1">{more ? L("Show less", "কম দেখুন") : L("Read More", "আরও পড়ুন")}<ChevronDown size={14} className={more ? "rotate-180" : ""} /></button>}
                </>) : <p className="text-sm text-slate-500">{L("The doctor has not added a description yet.", "ডাক্তার এখনো কোনো বিবরণ যোগ করেননি।")}</p>}
                <div className="mt-4 space-y-2 text-sm text-slate-700">
                  {doctor.languages && <div className="flex items-center gap-2"><Languages size={15} className="text-blue-600" />{doctor.languages}</div>}
                  {doctor.emergencyAvailable && <div className="flex items-center gap-2 text-red-600 font-semibold"><Activity size={15} />{t("dp.emergency", "Emergency Available")}</div>}
                  {doctor.videoIntroUrl && <a href={doctor.videoIntroUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-purple-700 font-semibold"><Video size={15} />{t("dp.video", "Watch Intro Video")}</a>}
                </div>
              </section>

              <section id="dp-qual" className={card + " p-5 scroll-mt-24"}>
                <Head icon={<GraduationCap size={17} />}>{L("Qualifications & Credentials", "যোগ্যতা ও সনদ")}</Head>
                {doctor.qualifications?.length > 0 ? (
                  <ul className="space-y-2">
                    {doctor.qualifications.map((q: any, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700"><CheckCircle size={15} className="mt-0.5 text-emerald-500 shrink-0" /><span><b className="text-slate-900">{q.degree}</b>{q.institution && <> – {q.institution}</>}{q.year && <span className="text-slate-400"> ({q.year})</span>}</span></li>
                    ))}
                  </ul>
                ) : degrees.length > 0 ? (
                  <ul className="space-y-2">{degrees.map((d: string) => <li key={d} className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle size={15} className="text-emerald-500" />{d}</li>)}</ul>
                ) : <p className="text-sm text-slate-500">{L("No qualifications listed.", "কোনো যোগ্যতা তালিকাভুক্ত নেই।")}</p>}
                {(lic || verified) && (
                  <div className="mt-4 rounded-2xl bg-emerald-50 border border-emerald-100 p-3 flex items-center gap-3">
                    <ShieldCheck size={30} className="text-emerald-600 shrink-0" />
                    <div className="text-sm leading-tight"><div className="font-extrabold text-emerald-800">{verified ? L("BMDC Registered", "BMDC নিবন্ধিত") : L("License", "লাইসেন্স")}</div>{lic && <div className="text-slate-600 font-mono text-xs mt-0.5">{L("Reg. No.", "রেজি. নং")} {lic}</div>}</div>
                  </div>
                )}
              </section>

              <section id="dp-reviews" className={card + " p-5 scroll-mt-24 col-span-2 xl:col-span-1"}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className={h3 + " whitespace-nowrap"}><span className="h-8 w-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center"><Star size={17} className="fill-amber-400" /></span>{t("dp.reviews", "Patient Reviews")} ({totalReviews})</h3>
                  <button type="button" onClick={onWriteReview} disabled={!onWriteReview} title={!onWriteReview ? L("Reviews are open only for KYC-verified doctors", "শুধু KYC-যাচাইকৃত ডাক্তারের ক্ষেত্রেই রিভিউ দেওয়া যাবে") : undefined} className="text-xs font-bold text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-full whitespace-nowrap shrink-0 disabled:opacity-50 disabled:pointer-events-none">{L("Write Review", "রিভিউ লিখুন")}</button>
                </div>
                {loaded === 0 ? <p className="text-sm text-slate-500 py-6 text-center">{t("dp.noReviews", "No reviews yet. Be the first to review!")}</p> : (<>
                  <div className="flex items-center gap-5">
                    <div className="text-center shrink-0"><div className="text-4xl font-black text-blue-700">{avgRating}<span className="text-base text-slate-400 font-bold">/5</span></div>
                      <div className="flex justify-center mt-1">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={15} className={s <= Math.round(Number(avgRating)) ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}</div>
                      <div className="text-xs text-slate-500 mt-1">{L("Based on", "মোট রিভিউ:")} {totalReviews || loaded}</div></div>
                    <div className="flex-1 space-y-1.5">{dist.map((d) => (<div key={d.n} className="flex items-center gap-2 text-xs text-slate-600"><span className="w-6 flex items-center gap-0.5">{d.n}<Star size={10} className="fill-amber-400 text-amber-400" /></span>
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round((d.c / loaded) * 100)}%` }} /></div><span className="w-9 text-end">{Math.round((d.c / loaded) * 100)}%</span></div>))}</div>
                  </div>
                  <div className="mt-4 space-y-3 max-h-[220px] overflow-y-auto pe-1">
                    {reviews.slice(0, 5).map((r: any) => (
                      <div key={r.id} className="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                        <div className="flex items-center gap-2.5">
                          <span className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold text-sm flex items-center justify-center overflow-hidden">{r.patient?.avatarUrl ? <img src={r.patient.avatarUrl} alt="" className="w-full h-full object-cover" /> : (r.patient?.name?.charAt(0) || "P")}</span>
                          <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800 truncate">{r.patient?.name || t("dp.anon", "Anonymous Patient")}</span><span className="flex">{[1, 2, 3, 4, 5].map((s) => <Star key={s} size={11} className={s <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />)}</span></span>
                          <span className="text-[11px] text-slate-400 shrink-0">{new Date(r.createdAt).toLocaleDateString(bn ? "bn-BD" : "en")}</span>
                        </div>
                        {r.comment && <p className="text-sm text-slate-600 mt-2">“{r.comment}”</p>}
                      </div>
                    ))}
                  </div>
                </>)}
              </section>
            </div>

            {/* Specialization / services */}
            {(doctor.specialties?.length > 0 || subs.length > 0 || services.length > 0 || insurances.length > 0) && (
              <section id="dp-services" className={card + " p-5 scroll-mt-24 grid grid-cols-2 gap-6"}>
                <div>
                  <Head icon={<Stethoscope size={17} />}>{t("dp.specialties", "Specialization")}</Head>
                  <div className="flex flex-wrap gap-2">
                    {(doctor.specialties || []).map((s: any, i: number) => <span key={"s" + i} className={`px-3.5 py-1.5 rounded-full text-sm font-semibold ${s.isPrimary ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-700 border border-blue-100"}`}>{s.name}</span>)}
                    {subs.map((s) => <span key={s} className="px-3.5 py-1.5 rounded-full text-sm font-semibold bg-blue-50 text-blue-700 border border-blue-100">{s}</span>)}
                  </div>
                </div>
                {(services.length > 0 || insurances.length > 0) && (
                  <div>
                    <Head icon={<Award size={17} />}>{services.length ? t("dp.services", "Services") : t("dp.insurances", "Accepted Insurances")}</Head>
                    <ul className="grid grid-cols-1 gap-1.5">
                      {services.map((s) => <li key={s} className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle size={15} className="text-emerald-500" />{s}</li>)}
                    </ul>
                    {insurances.length > 0 && services.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{insurances.map((s) => <span key={s} className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-2.5 py-1 flex items-center gap-1"><ShieldCheck size={12} />{s}</span>)}</div>}
                    {services.length === 0 && <div className="flex flex-wrap gap-2">{insurances.map((s) => <span key={s} className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-2.5 py-1 flex items-center gap-1"><ShieldCheck size={12} />{s}</span>)}</div>}
                  </div>
                )}
              </section>
            )}

            {/* Chambers */}
            {chambers.length > 0 && (
              <section id="dp-chamber" className={card + " p-5 scroll-mt-24"}>
                <Head icon={<Building2 size={17} />}>{L("Chamber & Practice", "চেম্বার ও প্র্যাকটিস")}</Head>
                <div className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-5">
                  <div className="space-y-2.5">
                    {chambers.map((ch) => {
                      const on = ch.id === (shownChamber?.id);
                      return (
                        <button key={ch.id} type="button" onClick={() => setChamberId(ch.id)} className={`w-full text-start rounded-2xl border px-4 py-3 flex items-center gap-3 transition ${on ? "bg-blue-50 border-blue-200" : "bg-white border-slate-200 hover:border-blue-200"}`}>
                          <Building2 size={20} className="text-blue-600 shrink-0" />
                          <span className="min-w-0 flex-1 font-bold text-sm text-slate-900 truncate">{ch.name}</span>
                          {ch.isPrimary && <span className="text-[11px] font-bold bg-blue-600 text-white rounded-full px-2.5 py-0.5 shrink-0">{L("Main Chamber", "প্রধান চেম্বার")}</span>}
                        </button>
                      );
                    })}
                  </div>
                  {shownChamber && (
                    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 flex gap-4">
                      <div className="h-24 w-24 shrink-0 rounded-2xl bg-gradient-to-br from-sky-100 to-blue-50 flex items-center justify-center"><Building2 size={40} className="text-blue-500" /></div>
                      <div className="min-w-0 flex-1 space-y-1.5 text-sm text-slate-700">
                        <div className="font-extrabold text-slate-900">{shownChamber.name}</div>
                        <div className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 text-blue-600 shrink-0" /><span>{[shownChamber.address, shownChamber.area, shownChamber.city].filter(Boolean).join(", ")}</span></div>
                        {shownChamber.operatingHours && <div className="flex items-center gap-2"><Clock size={15} className="text-blue-600" />{shownChamber.operatingHours}</div>}
                        {(shownChamber.phone || doctor.bookingPhone) && <div className="flex items-center gap-2"><Phone size={15} className="text-blue-600" />{shownChamber.phone || doctor.bookingPhone}</div>}
                        <a href={mapHref(shownChamber)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 mt-1 text-sm font-bold text-blue-600 bg-white border border-blue-100 rounded-full px-4 py-1.5">{L("View on Map", "ম্যাপে দেখুন")} <ExternalLink size={14} /></a>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {(doctor.experiences?.length > 0 || doctor.awards?.length > 0 || doctor.memberships?.length > 0) && (
              <div className="grid grid-cols-2 xl:grid-cols-3 gap-5">
                {doctor.experiences?.length > 0 && (
                  <section className={card + " p-5"}><Head icon={<Briefcase size={17} />}>{t("dp.experience", "Experience")}</Head>
                    <div className="space-y-3">{doctor.experiences.map((e: any) => (<div key={e.id} className="flex gap-3"><div className="w-1 rounded-full bg-blue-200" /><div><div className="font-bold text-sm text-slate-900">{e.hospitalName}</div><div className="mt-0.5 inline-block rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">{e.designation}</div><div className="text-[11px] text-slate-500">{e.startYear ? e.startYear + " – " : ""}{e.isCurrent ? L("Present", "বর্তমান") : e.endYear}</div></div></div>))}</div></section>
                )}
                {doctor.awards?.length > 0 && (
                  <section className={card + " p-5"}><Head icon={<Award size={17} />}>{t("dp.awards", "Awards & Recognitions")}</Head>
                    <div className="space-y-3">{doctor.awards.map((a: any) => (<div key={a.id} className="flex gap-3"><Award size={18} className="text-amber-500 shrink-0 mt-0.5" /><div><div className="font-bold text-sm text-slate-900">{a.title}</div><div className="text-xs text-slate-600">{[a.issuer, a.year].filter(Boolean).join(" • ")}</div></div></div>))}</div></section>
                )}
                {doctor.memberships?.length > 0 && (
                  <section className={card + " p-5"}><Head icon={<Building2 size={17} />}>{t("dp.memberships", "Memberships")}</Head>
                    <div className="flex flex-wrap gap-2">{doctor.memberships.map((m: any) => <span key={m.id} className="text-sm font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg px-3 py-1.5">{m.organization}{m.role ? ` · ${m.role}` : ""}</span>)}</div></section>
                )}
              </div>
            )}
          </div>

          {/* Booking */}
          <aside className="sticky top-[92px] self-start">
            {!claimed ? (
              <div className={card + " p-6 text-center space-y-3"}>
                <p className="font-extrabold text-slate-900 text-lg">{doctor.isClaimedReal ? L("Claimed, but KYC not approved yet", "দাবি করা হয়েছে, কিন্তু KYC এখনো অনুমোদিত হয়নি") : L("This profile is not claimed yet", "এই প্রোফাইলটি এখনো দাবি করা হয়নি")}</p>
                <p className="text-sm text-slate-600">{doctor.isClaimedReal ? L("Online booking and new reviews stay closed until KYC is approved.", "KYC অনুমোদিত না হওয়া পর্যন্ত অনলাইন বুকিং ও নতুন রিভিউ বন্ধ থাকবে।") : L("Online booking is available once the doctor joins Tshastho.", "ডাক্তার Tshastho-তে যোগ দিলেই অনলাইন বুকিং চালু হবে।")}</p>
                {lic && !doctor.isClaimedReal && <a href={`/register/doctor?bmdc=${encodeURIComponent(doctor.licenseNumber || "")}`} className="inline-block bg-slate-800 text-white px-5 py-2.5 rounded-2xl text-sm font-bold">{L("Are you this doctor? Claim this profile", "আপনি কি এই ডাক্তার? প্রোফাইলটি দাবি করুন")}</a>}
              </div>
            ) : (
              <div id="slots" className={card + " overflow-hidden"}>
                <div className="px-5 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 text-white flex items-center gap-3">
                  <Calendar size={26} /><div><div className="text-xl font-extrabold leading-tight">{L("Book Appointment", "অ্যাপয়েন্টমেন্ট বুক করুন")}</div><div className="text-sm text-white/85">{L("Choose your preferred date & time", "পছন্দের তারিখ ও সময় বাছুন")}</div></div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" disabled={doctor.inPersonAvailable === false} onClick={() => setMode("IN_PERSON")} className={`h-11 rounded-full text-sm font-bold flex items-center justify-center gap-2 border disabled:opacity-40 ${!online ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/25" : "bg-slate-50 text-slate-700 border-slate-200"}`}><Building2 size={17} />{L("In-Person", "সরাসরি")}</button>
                    <button type="button" disabled={doctor.onlineAvailable === false} onClick={() => setMode("ONLINE")} className={`h-11 rounded-full text-sm font-bold flex items-center justify-center gap-2 border disabled:opacity-40 ${online ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/25" : "bg-slate-50 text-slate-700 border-slate-200"}`}><Video size={17} />{L("Video", "ভিডিও")}</button>
                  </div>

                  {!online && chambers.length > 1 && (
                    <div><div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5"><Building2 size={16} className="text-blue-600" />{L("Select Chamber", "চেম্বার বাছুন")}</div>
                      <select value={chamberId} onChange={(e) => { setChamberId(e.target.value); setSelectedSlot(null); }} className="w-full h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
                        <option value="">{L("All chambers", "সব চেম্বার")}</option>{chambers.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}</select></div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-2"><div className="flex items-center gap-2 text-sm font-bold text-slate-800"><Calendar size={16} className="text-blue-600" />{t("dp.selectDate", "Select Date")}</div>
                      <span className="text-sm font-bold text-slate-700">{selectedDate ? new Date(selectedDate + "T00:00:00").toLocaleDateString(bn ? "bn-BD" : "en", { month: "long", year: "numeric" }) : ""}</span></div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {next7Days.map((d: any) => (
                        <button key={d.date} type="button" onClick={() => setSelectedDate(d.date)} className={`rounded-xl py-2 flex flex-col items-center leading-tight border transition ${selectedDate === d.date ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/25" : "bg-white border-slate-200 text-slate-700 hover:border-blue-300"}`}>
                          <span className="text-[11px] font-semibold">{t("dp.day." + String(d.day).toUpperCase().slice(0, 3), String(d.day))}</span><span className="text-lg font-extrabold">{d.dayNum}</span></button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-2"><Clock size={16} className="text-blue-600" />{L("Select Time Slot", "সময় বাছুন")}</div>
                    {slotsLoading ? <p className="text-center text-sm text-slate-500 py-5">{t("dp.loadingSlots", "Loading slots...")}</p>
                      : groups.length === 0 ? <p className="text-center text-sm text-slate-500 py-5 rounded-xl bg-slate-50">{t("dp.noSlots", "No slots available on this date.")}</p>
                      : (
                        <div className="space-y-3 max-h-[300px] overflow-y-auto pe-1">
                          {groups.map((g) => (
                            <div key={g.k}><div className="text-xs font-bold text-slate-500 mb-1.5">{g.icon} {g.label}</div>
                              <div className="grid grid-cols-3 gap-2">
                                {g.list.map((s: any, i: number) => {
                                  const sel = selectedSlot?.startTime === s.startTime && selectedSlot?.scheduleId === s.scheduleId;
                                  return (
                                    <button key={i} type="button" disabled={!s.isAvailable} onClick={() => s.isAvailable && setSelectedSlot(s)} title={s.chamberName || undefined}
                                      className={`py-2 px-1 rounded-full border text-sm font-bold leading-tight transition ${sel ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/25" : s.isAvailable ? "bg-white border-slate-200 text-slate-700 hover:border-blue-400" : "bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed"}`}>
                                      {s.bookingMode === "SERIAL" ? `#${s.nextSerial}` : s.startTime}
                                      {s.bookingMode === "SERIAL" && <span className="block text-[10px] font-normal opacity-80">~{s.estimatedTime}</span>}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>

                  {!online && selectedSlot && selectedSlot.slotType !== "ONLINE" && (
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setPaymentMethod("WALLET")} className={`text-xs px-3 py-2.5 rounded-xl border-2 font-bold ${paymentMethod === "WALLET" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500"}`}>{t("dp.wallet", "Wallet")}</button>
                      <button type="button" onClick={() => setPaymentMethod("CASH")} className={`text-xs px-3 py-2.5 rounded-xl border-2 font-bold ${paymentMethod === "CASH" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}>{t("dp.cash", "Cash at Chamber")}</button>
                    </div>
                  )}

                  <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3">
                    <div className="text-sm text-slate-600 min-w-0">{selectedSlot ? <>{new Date(selectedDate + "T00:00:00").toLocaleDateString(bn ? "bn-BD" : "en")} • <b className="text-slate-900">{selectedSlot.bookingMode === "SERIAL" ? `#${selectedSlot.nextSerial}` : selectedSlot.startTime}</b></> : L("Pick a time slot", "একটি সময় বাছুন")}</div>
                    <div className="text-xl font-black text-slate-900">৳{fee.toFixed(0)}</div>
                  </div>

                  <button onClick={handleBook} disabled={booking || !selectedSlot} className="w-full h-14 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 disabled:opacity-50">
                    <CheckCircle size={19} />{booking ? t("dp.booking", "Booking...") : L("Confirm Appointment", "অ্যাপয়েন্টমেন্ট নিশ্চিত করুন")}
                  </button>
                  {message && <div className={`p-3 rounded-xl text-sm ${message.includes("✅") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>{message}</div>}
                  <button onClick={handleMessage} disabled={messaging} className="w-full h-11 rounded-2xl bg-white border border-blue-200 text-blue-700 font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"><MessageSquare size={17} />{L("Message Doctor", "ডাক্তারকে বার্তা পাঠান")}</button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
