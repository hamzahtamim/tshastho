"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mic, Clock, ArrowRight, type LucideIcon, Stethoscope, Search, MapPin, ShieldCheck, BadgeCheck, Heart, LayoutGrid, List, ChevronDown, ChevronRight, ChevronLeft, SlidersHorizontal, Siren, Headset, Phone, Building2, Check, RefreshCw, Star, Users, Video, HeartPulse } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAuth } from "@/hooks/useAuth";
import MobileTopBar from "@/components/doctors/MobileTopBar";
import PatientBottomNav from "@/components/doctors/PatientBottomNav";
import { Art } from "@/components/doctors/art";
import type { HospitalCardData } from "@/lib/hospital-view";
import { BADGE_STYLE, BuildingArt, Cover, TrustStrip, deptIcon, typeLabel, useSavedHospitals } from "./shared";

type Props = {
  items: HospitalCardData[]; total: number; page: number; pages: number; pageSize: number;
  q: string; city: string; types: string[]; emergency: boolean; is24x7: boolean; services: string[]; depts: string[]; minRating: number; area: string; sort: string;
  cities: string[]; areas: string[]; typeOptions: string[]; filterServices: string[]; deptOptions: string[];
};

const bg = { background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" };
const panel = "rounded-[24px] bg-white border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)]";

/* ---------------- one hospital card ---------------- */
function HCardView({ h, saved, onSave, row = false }: { h: HospitalCardData; saved: boolean; onSave: () => void; row?: boolean }) {
  const { t } = useLanguage();
  const showBadge = h.badge && (h.badge !== "Top Rated" || h.reviews > 0);
  const bs = showBadge ? BADGE_STYLE[h.badge as keyof typeof BADGE_STYLE] : null;
  const icons = (h.departments.length > 0 ? h.departments : h.services).slice(0, 5);
  const extra = (h.departments.length > 0 ? h.departments.length : h.services.length) - icons.length;
  return (
    <article className={`group relative overflow-hidden ${panel} transition hover:shadow-[0_16px_44px_rgba(30,64,175,0.16)] hover:-translate-y-0.5 ${row ? "flex flex-row" : "flex flex-col"}`}>
      <Link href={`/hospitals/${h.slug}`} className="absolute inset-0 z-[1]" aria-label={h.name} />
      <Cover src={h.cover} className={row ? "w-[300px] shrink-0" : "h-[168px]"}>
        {bs && showBadge && <span className={`absolute top-3 start-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-full ${bs.cls} text-white text-[12.5px] font-extrabold shadow-md`}><bs.Icon size={14} className={h.badge === "Top Rated" ? "fill-white" : ""} />{h.badge}</span>}
        <button type="button" onClick={onSave} aria-pressed={saved} aria-label={saved ? t("hp.unsave", "Remove from saved hospitals") : t("hp.save", "Save hospital")}
          className="absolute z-[2] top-2.5 end-2.5 h-10 w-10 rounded-full bg-white/95 shadow flex items-center justify-center active:scale-90 transition"><Heart size={21} className={saved ? "text-red-500 fill-red-500" : "text-slate-500"} /></button>
        {h.logo && <img src={h.logo} alt="" className="absolute bottom-3 start-3 h-12 w-12 rounded-2xl object-cover bg-white ring-2 ring-white shadow-md" />}
      </Cover>
      <div className="flex-1 min-w-0 p-4 flex flex-col">
        <h2 className="flex items-start gap-1.5 text-[18px] leading-tight font-black text-slate-900"><span className="line-clamp-2">{h.name}</span>{h.verified && <BadgeCheck size={19} className="text-blue-600 shrink-0 mt-0.5" />}</h2>
        <p className="mt-0.5 text-[13.5px] font-bold text-slate-700">{typeLabel(h.type)}</p>
        <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px]">
          {h.reviews > 0 ? (<><Star size={16} className="text-amber-400 fill-amber-400" /><b className="text-slate-900">{h.rating.toFixed(1)}</b><span className="text-slate-600">({h.reviews} {h.reviews === 1 ? t("hp.review", "Review") : t("hp.reviews", "Reviews")})</span></>)
            : (<><Star size={16} className="text-slate-300" /><span className="text-slate-500">{t("hp.noReviews", "No reviews yet")}</span></>)}
        </p>
        {(h.city || h.address) && <p className="mt-1 flex items-start gap-1.5 text-[13px] text-slate-600"><MapPin size={14} className="mt-0.5 shrink-0 text-blue-600" /><span className="line-clamp-2">{h.city || h.address}</span></p>}
        {icons.length > 0 && (
          <div className="mt-3 flex items-center gap-1.5">
            {icons.map((n) => { const I = deptIcon(n); return <span key={n} title={n} className="h-9 w-9 rounded-full bg-gradient-to-b from-sky-50 to-blue-100 border border-white shadow-sm flex items-center justify-center text-blue-600"><I size={17} /></span>; })}
            {extra > 0 && <span className="text-[12px] font-bold text-slate-500 ms-0.5">+{extra}</span>}
          </div>
        )}
        <div className="mt-auto pt-3.5 flex flex-wrap gap-2.5 relative z-[2]">
          <Link href={`/hospitals/${h.slug}`} className="flex-1 basis-[128px] whitespace-nowrap min-h-[44px] rounded-2xl border border-blue-200 bg-blue-50/70 text-blue-700 text-[14px] font-bold flex items-center justify-center gap-1.5 hover:bg-blue-100">{t("hp.view", "View Details")}<ChevronRight size={16} className="rtl:rotate-180" /></Link>
          {h.doctors > 0 && <Link href={`/hospitals/${h.slug}/book`} className="flex-1 basis-[128px] whitespace-nowrap min-h-[44px] rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-[14px] font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-100">{t("hp.book", "Book Appointment")}</Link>}
        </div>
      </div>
    </article>
  );
}

/* ---------------- compact phone card ---------------- */
function MCard({ h, saved, onSave }: { h: HospitalCardData; saved: boolean; onSave: () => void }) {
  const { t } = useLanguage();
  const showBadge = h.badge && (h.badge !== "Top Rated" || h.reviews > 0);
  const bs = showBadge ? BADGE_STYLE[h.badge as keyof typeof BADGE_STYLE] : null;
  const chips = (h.departments.length > 0 ? h.departments : h.services).slice(0, 3);
  const status = h.is24x7 ? { l: t("hp.open247", "Open 24/7"), c: "text-emerald-700", I: Clock } : h.emergency ? { l: t("hp.emergencyAvail", "Emergency available"), c: "text-red-600", I: Siren } : h.doctors > 0 ? { l: `${h.doctors} ${t("hp.doctorsShort", "Doctors")}`, c: "text-blue-700", I: Stethoscope } : null;
  return (
    <article className={`relative ${panel} p-2.5`}>
      <Link href={`/hospitals/${h.slug}`} className="absolute inset-0 z-[1] rounded-[24px]" aria-label={h.name} />
      <div className="flex gap-3">
        <Cover src={h.cover} className="h-[112px] w-[112px] shrink-0 rounded-2xl">
          {h.verified && <span className="absolute top-1.5 start-1.5 inline-flex items-center gap-1 h-6 ps-1 pe-2 rounded-full bg-emerald-600 text-white text-[10.5px] font-extrabold shadow"><BadgeCheck size={13} />{t("hp.verifiedShort", "Verified")}</span>}
        </Cover>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <h2 className="flex-1 min-w-0 text-[16px] leading-tight font-black text-slate-900"><span className="line-clamp-2">{h.name}</span></h2>
            {h.verified && <BadgeCheck size={17} className="text-blue-600 shrink-0 mt-0.5" />}
            <button type="button" onClick={onSave} aria-pressed={saved} aria-label={saved ? t("hp.unsave", "Remove from saved hospitals") : t("hp.save", "Save hospital")} className="relative z-[2] -mt-1 -me-1 h-9 w-9 shrink-0 rounded-full flex items-center justify-center active:scale-90 transition"><Heart size={21} className={saved ? "text-red-500 fill-red-500" : "text-blue-600"} /></button>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[12.5px] flex-wrap">
            {h.reviews > 0 ? (<><Star size={14} className="text-amber-400 fill-amber-400" /><b className="text-slate-900">{h.rating.toFixed(1)}</b><span className="text-slate-600">({h.reviews >= 1000 ? `${(h.reviews / 1000).toFixed(1)}k` : h.reviews} {t("hp.reviews", "reviews")})</span></>)
              : <span className="text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}
            {bs && showBadge && <span className={`inline-flex items-center gap-1 h-[22px] px-2 rounded-full text-[10.5px] font-extrabold text-white ${bs.cls}`}><bs.Icon size={11} className={h.badge === "Top Rated" ? "fill-white" : ""} />{h.badge}</span>}
          </p>
          {(h.city || h.address) && <p className="mt-1 flex items-center gap-1 text-[12.5px] text-slate-700"><MapPin size={13} className="text-blue-600 shrink-0" /><span className="truncate">{h.address && h.city ? `${h.address.split(",")[0]}, ${h.city}` : h.city || h.address}</span></p>}
          {chips.length > 0 && <div className="mt-1.5 flex gap-1.5 overflow-hidden">{chips.map((n) => <span key={n} className="shrink-0 max-w-[96px] truncate h-6 px-2.5 rounded-full bg-blue-50 border border-blue-100 text-blue-800 text-[11px] font-semibold flex items-center">{n}</span>)}</div>}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 ps-1">
        {status ? <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-bold ${status.c}`}><status.I size={15} />{status.l}</span> : <span />}
        <Link href={`/hospitals/${h.slug}`} className="relative z-[2] h-10 px-5 rounded-full bg-blue-600 text-white text-[13.5px] font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/25 active:scale-95">{t("hp.view", "View Details")}<ArrowRight size={16} className="rtl:rotate-180" /></Link>
      </div>
    </article>
  );
}

function Pagination({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  const { t } = useLanguage();
  if (pages <= 1) return null;
  const nums = Array.from(new Set([1, page - 1, page, page + 1, pages])).filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="flex items-center justify-center gap-1.5 flex-wrap" aria-label="Pages">
      {page > 1 && <Link href={href(page - 1)} className="h-11 px-3.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 flex items-center gap-1"><ChevronLeft size={16} className="rtl:rotate-180" />{t("hp.prev", "Prev")}</Link>}
      {nums.map((n, i) => (<span key={n} className="flex items-center gap-1.5">{i > 0 && n - nums[i - 1] > 1 && <span className="text-slate-400">…</span>}
        <Link href={href(n)} aria-current={n === page ? "page" : undefined} className={`h-11 min-w-[44px] px-3 rounded-full text-sm font-bold flex items-center justify-center ${n === page ? "bg-blue-600 text-white shadow-md shadow-blue-600/30" : "bg-white border border-slate-200 text-slate-700"}`}>{n}</Link></span>))}
      {page < pages && <Link href={href(page + 1)} className="h-11 px-3.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 flex items-center gap-1">{t("hp.next", "Next")}<ChevronRight size={16} className="rtl:rotate-180" /></Link>}
    </nav>
  );
}

export default function HospitalsList(p: Props) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const saved = useSavedHospitals();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [open, setOpen] = useState(false); // phone filter panel
  const [moreDepts, setMoreDepts] = useState(false);
  const [hotline, setHotline] = useState("");
  const [canVoice, setCanVoice] = useState(false);
  const [listening, setListening] = useState(false);
  useEffect(() => { const w = window as any; setCanVoice(!!(w.SpeechRecognition || w.webkitSpeechRecognition)); }, []);
  const voice = () => {
    const w = window as any; const SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) return;
    try {
      const r = new SR(); r.lang = document.documentElement.lang === "bn" ? "bn-BD" : "en-US"; r.interimResults = false;
      r.onstart = () => setListening(true); r.onend = () => setListening(false); r.onerror = () => setListening(false);
      r.onresult = (e: any) => { const v = e.results?.[0]?.[0]?.transcript; const el = mForm.current?.querySelector<HTMLInputElement>("input[name=q]"); if (v && el) { el.value = v; mForm.current?.requestSubmit(); } };
      r.start();
    } catch { setListening(false); }
  };
  const dForm = useRef<HTMLFormElement | null>(null);
  const mForm = useRef<HTMLFormElement | null>(null);
  useEffect(() => { fetch("/api/settings/public").then((r) => r.json()).then((d) => { if (d?.hotlineNumber) setHotline(String(d.hotlineNumber)); }).catch(() => {}); }, []);

  const href = (n: number, over: Record<string, string | string[] | null> = {}) => {
    const u = new URLSearchParams();
    const cur: Record<string, string | string[]> = { q: p.q, city: p.city, area: p.area, type: p.types, dept: p.depts, service: p.services, emergency: p.emergency ? "1" : "", is24x7: p.is24x7 ? "1" : "", rating: p.minRating ? String(p.minRating) : "", sort: p.sort === "popular" ? "" : p.sort };
    for (const [k, v] of Object.entries({ ...cur, ...over })) { if (v == null) continue; (Array.isArray(v) ? v : [v]).filter(Boolean).forEach((x) => u.append(k, x)); }
    if (n > 1) u.set("page", String(n));
    const s = u.toString(); return `/hospitals${s ? `?${s}` : ""}`;
  };
  const from = p.total === 0 ? 0 : (p.page - 1) * p.pageSize + 1, to = Math.min(p.total, p.page * p.pageSize);
  const nFilters = p.types.length + p.services.length + p.depts.length + (p.emergency ? 1 : 0) + (p.is24x7 ? 1 : 0) + (p.city ? 1 : 0) + (p.area ? 1 : 0) + (p.minRating ? 1 : 0);
  const cities = p.city && !p.cities.includes(p.city) ? [p.city, ...p.cities] : p.cities;
  const areas = p.area && !p.areas.includes(p.area) ? [p.area, ...p.areas] : p.areas;
  const field = "w-full h-12 rounded-2xl border border-slate-200 bg-white px-4 text-[15px] text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500";
  const chip = (on: boolean) => `h-10 px-4 rounded-full text-[13px] font-bold border whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer select-none transition ${on ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-200 text-slate-700"} has-[:checked]:bg-blue-600 has-[:checked]:border-blue-600 has-[:checked]:text-white`;
  const anyReviews = p.items.some((h: any) => h.reviews > 0);
  const sortLabel: Record<string, string> = { popular: t("hp.sortPopular", "Most Popular"), ...(anyReviews ? { rating: t("hp.sortRating", "Top Rated") } : {}), doctors: t("hp.sortDoctors", "Most doctors"), name: t("hp.sortName", "Name A–Z") };
  const hasReviews = p.items.some((h: any) => h.reviews > 0) || p.minRating > 0;
  const ratings: [string, number][] = [[t("hp.allRatings", "All Ratings"), 0], ["4.5+ " + t("hp.stars", "Stars"), 4.5], ["4.0+ " + t("hp.stars", "Stars"), 4], ["3.5+ " + t("hp.stars", "Stars"), 3.5]];
  const shownDepts = moreDepts ? p.deptOptions : p.deptOptions.filter((x, i) => i < 4 || p.depts.includes(x));
  const empty = (
    <div className={`${panel} p-10 text-center text-slate-500 text-sm col-span-full`}>
      <Building2 size={40} className="mx-auto text-blue-300 mb-3" />{t("hp.none", "No hospitals found. Try different filters.")}
      {nFilters + (p.q ? 1 : 0) > 0 && <div className="mt-3"><Link href="/hospitals" className="text-blue-600 font-bold">{t("hp.clear", "Clear all filters")}</Link></div>}
    </div>
  );
  const sel = "absolute inset-0 h-full w-full opacity-0 cursor-pointer text-base";
  const focusSearch = () => { const el = dForm.current?.querySelector<HTMLInputElement>("input[name=q]"); el?.scrollIntoView({ behavior: "smooth", block: "center" }); el?.focus(); };
  const legend = "flex items-center gap-2 text-[14.5px] font-extrabold text-slate-900 mb-2.5";

  return (<>
    {/* ================= DESKTOP ================= */}
    <div className="hidden min-[960px]:block min-h-screen" style={bg}>
      <main className="max-w-[1680px] mx-auto px-6 xl:px-8 pt-5 pb-10">
        {/* banner */}
        <section className="relative overflow-hidden rounded-[30px] min-h-[270px] bg-gradient-to-r from-blue-950 via-blue-800 to-blue-600 shadow-[0_18px_50px_rgba(30,64,175,0.28)]">
          <div className="absolute inset-y-0 end-0 w-[66%]"><Art src="/images/hosp/hero.webp" className="h-full w-full object-cover object-center" fallback={<div className="h-full w-full opacity-90"><BuildingArt wide className="h-full w-full" /></div>} /></div>
          <div className="absolute inset-0 bg-gradient-to-r from-blue-950 via-blue-900/85 to-transparent rtl:bg-gradient-to-l" />
          <div className="relative z-10 px-9 py-7 max-w-[780px]">
            <span className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-white/15 border border-white/25 text-white text-[13px] font-bold backdrop-blur"><ShieldCheck size={16} />{t("hp.badge2", "Verified & Trusted")}</span>
            <h1 className="mt-3 text-[46px] leading-[1.05] font-black text-white">{t("hp.heroA", "Find the Best Hospitals")}<br /><span className="text-emerald-400">{t("hp.heroB", "Near You")}</span></h1>
            <p className="mt-2 text-[16px] text-blue-100 font-medium">{t("hp.heroSub2", "World-Class Healthcare at Your Fingertips")}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {([[t("hp.c1", "Trusted Hospitals"), ShieldCheck], [t("hp.c2", "Expert Doctors"), Users], ["24/7 " + t("hp.emergency", "Emergency"), Siren], [t("hp.c4", "Quality Care"), BadgeCheck]] as const).map(([l, I]) => (
                <span key={l} className="h-10 px-4 rounded-full bg-white/15 border border-white/25 text-white text-[13.5px] font-bold flex items-center gap-2 backdrop-blur"><I size={16} />{l}</span>))}
            </div>
            <form id="hf-d" ref={dForm} method="GET" className="mt-5 flex items-center gap-2 rounded-full bg-white p-1.5 shadow-xl max-w-[780px]">
              <label className="flex-1 min-w-0 flex items-center gap-2.5 ps-4"><Search size={20} className="text-blue-600 shrink-0" /><input name="q" defaultValue={p.q} placeholder={t("hp.ph", "Search hospitals by name or area…")} className="w-full h-11 bg-transparent text-[15px] text-slate-800 placeholder:text-slate-500 focus:outline-none" /></label>
              <label className="relative shrink-0 w-[190px] h-11 border-s border-slate-200 ps-3 flex items-center gap-2 text-[14px] text-slate-700"><MapPin size={17} className="text-blue-600 shrink-0" />
                <select name="city" defaultValue={p.city} className="w-full bg-transparent appearance-none focus:outline-none pe-6 font-semibold"><option value="">{t("hp.allCities", "All cities")}</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select><ChevronDown size={16} className="absolute end-2 text-slate-500 pointer-events-none" /></label>
              <button type="submit" className="shrink-0 h-12 px-7 rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[15px] flex items-center gap-2 shadow-lg shadow-emerald-600/25">{t("hp.search", "Search Hospitals")}<ChevronRight size={17} className="rtl:rotate-180" /></button>
            </form>
          </div>
        </section>

        <div className="mt-6 grid grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[290px_minmax(0,1fr)_300px] gap-6 items-start">
          {/* filters */}
          <aside className={`${panel} p-5 space-y-5 sticky top-[96px] max-h-[calc(100vh-110px)] overflow-y-auto`}>
            <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><SlidersHorizontal size={20} className="text-blue-600" />{t("hp.filters", "Filter Hospitals")}</h2>
              <Link href="/hospitals" className="text-sm font-semibold text-blue-600 flex items-center gap-1"><RefreshCw size={14} />{t("hp.clearShort", "Clear All")}</Link></div>
            {areas.length > 0 && <fieldset><legend className={legend}><MapPin size={16} className="text-blue-600" />{t("hp.location", "Location")}</legend>
              <label className="relative block"><select form="hf-d" name="area" defaultValue={p.area} className="w-full h-11 rounded-2xl border border-slate-200 bg-white ps-4 pe-9 text-[14px] font-semibold text-slate-800 appearance-none"><option value="">{t("hp.allAreas", "All Areas")}</option>{areas.map((c) => <option key={c} value={c}>{c}</option>)}</select><ChevronDown size={16} className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" /></label></fieldset>}
            {p.typeOptions.length > 0 && <fieldset><legend className={legend}><Building2 size={16} className="text-blue-600" />{t("hp.type", "Hospital Type")}</legend>
              <div className="space-y-2">{p.typeOptions.map((x) => <label key={x} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="checkbox" name="type" value={x} defaultChecked={p.types.includes(x)} className="h-4 w-4 rounded border-slate-300 accent-blue-600" />{typeLabel(x)}</label>)}</div></fieldset>}
            {hasReviews && <fieldset><legend className={legend}><Star size={16} className="text-amber-400 fill-amber-400" />{t("hp.rating", "Rating")}</legend>
              <div className="space-y-2">{ratings.map(([l, v]) => <label key={v} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="radio" name="rating" value={v || ""} defaultChecked={p.minRating === v} className="h-4 w-4 accent-blue-600" />{l}</label>)}</div></fieldset>}
            <fieldset><legend className={legend}><Siren size={16} className="text-blue-600" />{t("hp.availability", "Availability")}</legend>
              <div className="space-y-2">
                <label className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="checkbox" name="emergency" value="1" defaultChecked={p.emergency} className="h-4 w-4 rounded accent-blue-600" />{t("hp.emergency", "Emergency")}</label>
                <label className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="checkbox" name="is24x7" value="1" defaultChecked={p.is24x7} className="h-4 w-4 rounded accent-blue-600" />{t("hp.open247", "Open 24/7")}</label></div></fieldset>
            {(p.deptOptions.length > 0 || p.filterServices.length > 0) && <fieldset><legend className={legend}><Stethoscope size={16} className="text-blue-600" />{t("hp.services", "Services")}</legend>
              <div className="space-y-2">
                {shownDepts.map((x) => <label key={"d" + x} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="checkbox" name="dept" value={x} defaultChecked={p.depts.includes(x)} className="h-4 w-4 rounded accent-blue-600" />{x}</label>)}
                {moreDepts && p.filterServices.map((x) => <label key={"s" + x} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="checkbox" name="service" value={x} defaultChecked={p.services.includes(x)} className="h-4 w-4 rounded accent-blue-600" />{x}</label>)}
                {!moreDepts && p.services.map((x) => <label key={"s" + x} className="flex items-center gap-2.5 text-[14px] text-slate-700 cursor-pointer"><input form="hf-d" type="checkbox" name="service" value={x} defaultChecked className="h-4 w-4 rounded accent-blue-600" />{x}</label>)}
              </div>
              {(p.deptOptions.length > 4 || p.filterServices.length > 0) && <button type="button" onClick={() => setMoreDepts(!moreDepts)} className="mt-2.5 text-[13.5px] font-bold text-blue-600">{moreDepts ? "− " + t("hp.fewer", "Fewer Services") : "+ " + t("hp.more", "More Services")}</button>}
            </fieldset>}
            <button form="hf-d" type="submit" className="w-full h-12 rounded-full bg-gradient-to-r from-blue-700 to-blue-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"><SlidersHorizontal size={17} />{t("hp.apply", "Apply Filters")}</button>
          </aside>

          {/* results */}
          <section className="min-w-0">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="text-[18px] font-extrabold text-slate-900">{t("hp.showing", "Showing")} {from}–{to} {t("hp.of", "of")} {p.total} {p.total === 1 ? t("hp.hospital", "Hospital") : t("hp.hospitals", "Hospitals")}</h2>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-slate-600">{t("hp.sort", "Sort by")}:
                  <span className="relative"><select form="hf-d" name="sort" defaultValue={p.sort} onChange={() => dForm.current?.requestSubmit()} className="h-10 ps-4 pe-9 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-800 appearance-none">{Object.entries(sortLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><ChevronDown size={15} className="absolute end-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500" /></span></label>
                <div className="flex rounded-full bg-white border border-slate-200 p-1">
                  <button type="button" aria-label="Grid" aria-pressed={view === "grid"} onClick={() => setView("grid")} className={`h-8 w-9 rounded-full flex items-center justify-center ${view === "grid" ? "bg-blue-600 text-white" : "text-slate-500"}`}><LayoutGrid size={17} /></button>
                  <button type="button" aria-label="List" aria-pressed={view === "list"} onClick={() => setView("list")} className={`h-8 w-9 rounded-full flex items-center justify-center ${view === "list" ? "bg-blue-600 text-white" : "text-slate-500"}`}><List size={17} /></button></div>
              </div>
            </div>
            <div className={view === "grid" ? "grid grid-cols-2 min-[1500px]:grid-cols-3 gap-5" : "space-y-4"}>
              {p.items.length === 0 ? empty : p.items.map((h) => <HCardView key={h.id} h={h} row={view === "list"} saved={saved.has(h.id)} onSave={() => saved.toggle(h.id)} />)}
            </div>
            <div className="mt-8"><Pagination page={p.page} pages={p.pages} href={(n) => href(n)} /></div>
          </section>

          {/* help rail */}
          <aside className="max-2xl:hidden space-y-5 sticky top-[96px]">
            <div className="relative overflow-hidden rounded-[24px] text-white bg-gradient-to-br from-blue-900 via-blue-700 to-blue-500 shadow-[0_14px_40px_rgba(30,64,175,0.3)] min-h-[200px]">
              <div className="absolute bottom-0 end-0 h-[170px] w-[150px]"><Art src="/images/hosp/support.webp" className="h-full w-full object-contain object-bottom" fallback={<Headset size={64} className="absolute top-4 end-4 text-white/25" />} /></div>
              <div className="relative p-5 pe-[120px]">
                <p className="text-[24px] font-black leading-tight">{t("hp.help", "Need Help?")}</p>
                <p className="text-[13px] text-blue-100 mt-1 leading-snug">{t("hp.helpSub2", "Our Support Team is Here!")}</p>
              </div>
              <div className="relative px-5 pb-5 pt-2">
                {hotline ? <a href={`tel:${hotline}`} className="h-12 rounded-full bg-white/15 border border-white/30 flex items-center justify-center gap-2 font-extrabold text-[17px] backdrop-blur"><Phone size={18} />{hotline}</a> : <p className="text-sm text-blue-100">{t("hp.helpSub", "Our support team is here for you.")}</p>}
                <p className="mt-2 text-center text-[12.5px] font-semibold text-blue-100">24/7 {t("hp.support", "Support")}</p>
              </div>
            </div>
            <Link href="/doctors" className="relative block overflow-hidden rounded-[24px] bg-gradient-to-br from-sky-50 to-blue-100 border border-white shadow-[0_8px_30px_rgba(30,64,175,0.1)] p-5 min-h-[150px]">
              <div className="absolute bottom-0 end-0 h-[140px] w-[120px]"><Art src="/images/hosp/online.webp" className="h-full w-full object-contain object-bottom" fallback={<Video size={64} className="absolute bottom-6 end-5 text-blue-200" />} /></div>
              <p className="relative text-[19px] font-black leading-tight text-slate-900 pe-[110px]">{t("hp.promoA", "Consult Doctors Online")}</p>
              <p className="relative mt-1 text-[12.5px] text-slate-600 pe-[110px] leading-snug">{t("hp.promoB", "Video consultation with top doctors from anywhere")}</p>
              <span className="relative mt-3 inline-flex h-10 px-5 rounded-full bg-blue-600 text-white text-[13.5px] font-bold items-center gap-1.5 shadow-md shadow-blue-600/25">{t("hp.learn", "Find a Doctor")}<ChevronRight size={15} className="rtl:rotate-180" /></span>
            </Link>
            <div className={`${panel} p-5 relative overflow-hidden`}>
              <p className="font-extrabold text-slate-900 mb-3">{t("hp.why", "Why Choose Tshastho?")}</p>
              {[t("hp.why1", "Verified & approved hospitals"), t("hp.why2", "Branches, departments & doctors together"), t("hp.why3", "Book the doctor you choose"), t("hp.why4", "Secure & private")].map((x) => <p key={x} className="flex items-start gap-2 text-sm text-slate-700 mb-2 pe-14"><Check size={17} className="text-emerald-600 mt-0.5 shrink-0" />{x}</p>)}
              <HeartPulse size={56} className="absolute bottom-4 end-4 text-blue-500/80" />
            </div>
          </aside>
        </div>

        <div className="mt-10"><TrustStrip hotline={hotline} /></div>
      </main>
    </div>

    {/* ================= PHONE ================= */}
    <div className="min-[960px]:hidden min-h-screen overflow-x-hidden pb-4" style={bg}>
      <MobileTopBar />
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-800 to-blue-600">
        <div className="absolute inset-y-0 end-0 w-[72%]"><Art src="/images/hosp/hero.webp" className="h-full w-full object-cover object-[78%_center]" fallback={<div className="h-full w-full opacity-80"><BuildingArt wide className="h-full w-full" /></div>} /></div>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-950 via-blue-900/85 to-blue-900/5 rtl:bg-gradient-to-l" />
        <div className="relative z-10 px-4 pt-5 pb-[52px]">
          <h1 className="max-w-[70%] text-[26px] leading-[1.1] font-black text-white">{t("hp.heroA", "Find the Best")} <span className="text-emerald-400">{t("hp.heroHosp", "Hospitals")}</span> {t("hp.heroNear", "Near You")}</h1>
          <p className="mt-2 max-w-[58%] text-[13px] leading-snug font-medium text-blue-100">{t("hp.heroSubM", "Trusted Healthcare Facilities for a Healthier Tomorrow")}</p>
        </div>
      </section>

      <form id="hf-m" ref={mForm} method="GET" className="relative -mt-9 mx-3 rounded-[24px] bg-white border border-white shadow-[0_10px_34px_rgba(30,64,175,0.18)] p-3 space-y-2.5">
        {p.sort !== "popular" && <input type="hidden" name="sort" value={p.sort} />}
        <label className="relative block"><Search size={20} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
          <input name="q" defaultValue={p.q} placeholder={t("hp.phM2", "Search for hospital name...")} enterKeyHint="search" className={field + " ps-11 pe-12 rounded-full"} />
          {canVoice && <button type="button" onClick={voice} aria-label={t("hp.voice", "Search by voice")} className={`absolute end-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full flex items-center justify-center ${listening ? "bg-red-500 text-white animate-pulse" : "text-blue-600"}`}><Mic size={20} /></button>}</label>
        <div className="flex items-center gap-2">
          <label className="relative block flex-1 min-w-0"><span className="flex items-center gap-2.5 h-12 px-3.5 rounded-full border border-slate-200 bg-white text-[14.5px] text-slate-800"><MapPin size={18} className="text-blue-700 shrink-0" /><span className="flex-1 truncate font-bold">{p.city ? `${p.city}, Bangladesh` : t("hp.allCities", "All cities")}</span><ChevronDown size={17} className="text-slate-700" /></span>
            <select name="city" defaultValue={p.city} className={sel}><option value="">{t("hp.allCities", "All cities")}</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("hp.filters", "Filter Hospitals")} className="relative h-12 px-4 shrink-0 rounded-full border border-slate-200 bg-white text-slate-900 text-[14.5px] font-bold flex items-center gap-2 active:scale-95">
            <SlidersHorizontal size={19} className="text-blue-700" />{t("hp.filterShort", "Filter")}{nFilters > 0 && <span className="min-w-[19px] h-[19px] px-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center">{nFilters}</span>}</button>
        </div>
        <div className={open ? "space-y-3 pt-1" : "hidden"}>
          {areas.length > 0 && <label className="relative block"><span className="flex items-center gap-2.5 h-12 px-3.5 rounded-2xl border border-slate-200 bg-white text-[15px] text-slate-800"><MapPin size={18} className="text-slate-400 shrink-0" /><span className="flex-1 truncate font-semibold">{p.area || t("hp.allAreas", "All Areas")}</span><ChevronDown size={17} className="text-slate-500" /></span>
            <select name="area" defaultValue={p.area} className={sel}><option value="">{t("hp.allAreas", "All Areas")}</option>{areas.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>}
          {p.typeOptions.length > 0 && <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("hp.type", "Hospital Type")}</p><div className="flex flex-wrap gap-2">{p.typeOptions.map((x) => <label key={x} className={chip(p.types.includes(x))}><input type="checkbox" name="type" value={x} defaultChecked={p.types.includes(x)} className="sr-only" />{typeLabel(x)}</label>)}</div></div>}
          {hasReviews && <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("hp.rating", "Rating")}</p><div className="flex flex-wrap gap-2">{ratings.map(([l, v]) => <label key={v} className={chip(p.minRating === v)}><input type="radio" name="rating" value={v || ""} defaultChecked={p.minRating === v} className="sr-only" />{l}</label>)}</div></div>}
          <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("hp.availability", "Availability")}</p><div className="flex flex-wrap gap-2">
            <label className={chip(p.emergency)}><input type="checkbox" name="emergency" value="1" defaultChecked={p.emergency} className="sr-only" />{t("hp.emergency", "Emergency")}</label>
            <label className={chip(p.is24x7)}><input type="checkbox" name="is24x7" value="1" defaultChecked={p.is24x7} className="sr-only" />{t("hp.open247", "Open 24/7")}</label></div></div>
          {p.deptOptions.length > 0 && <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("hp.depts2", "Departments")}</p><div className="flex flex-wrap gap-2">{p.deptOptions.slice(0, 14).map((x) => <label key={x} className={chip(p.depts.includes(x))}><input type="checkbox" name="dept" value={x} defaultChecked={p.depts.includes(x)} className="sr-only" />{x}</label>)}</div></div>}
          {p.filterServices.length > 0 && <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("hp.facilities", "Facilities")}</p><div className="flex flex-wrap gap-2">{p.filterServices.map((x) => <label key={x} className={chip(p.services.includes(x))}><input type="checkbox" name="service" value={x} defaultChecked={p.services.includes(x)} className="sr-only" />{x}</label>)}</div></div>}
          <div className="flex gap-2 pt-1">
            <button type="submit" className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[15px] flex items-center justify-center gap-2"><Search size={18} />{t("hp.applyShort", "Apply Filters")}</button>
            {nFilters + (p.q ? 1 : 0) > 0 && <Link href="/hospitals" className="h-12 px-4 rounded-2xl border border-slate-200 text-slate-700 font-bold flex items-center text-sm">{t("hp.clearShort", "Clear All")}</Link>}
          </div>
        </div>
      </form>

      <div className="mx-3 mt-3 grid grid-cols-4 gap-2">
        {([
          [t("hp.catAll", "All"), href(1, { emergency: null, is24x7: null, rating: null }), !p.emergency && !p.is24x7 && !p.minRating, LayoutGrid, !p.emergency && !p.is24x7 && !p.minRating && nFilters === 0 ? `(${p.total})` : ""],
          [t("hp.topRated", "Top Rated"), href(1, { rating: p.minRating >= 4.5 ? null : "4.5" }), p.minRating >= 4.5, Star, ""],
          [t("hp.emergency", "Emergency"), href(1, { emergency: p.emergency ? null : "1" }), p.emergency, Siren, ""],
          [t("hp.open247", "Open 24/7"), href(1, { is24x7: p.is24x7 ? null : "1" }), p.is24x7, Clock, ""],
        ] as [string, string, boolean, LucideIcon, string][]).filter((_, i) => i !== 1 || hasReviews).map(([l, h, on, I, c], i) => (
          <Link key={i} href={h} aria-current={on ? "true" : undefined} className={`h-[70px] rounded-2xl flex flex-col items-center justify-center gap-1 text-center border transition active:scale-95 ${on ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/30" : "bg-white border-white text-slate-800 shadow-[0_4px_16px_rgba(30,64,175,0.10)]"}`}>
            <I size={22} className={on ? "text-white" : i === 1 ? "text-amber-500 fill-amber-400" : i === 2 ? "text-red-500" : "text-blue-600"} />
            <span className="text-[12px] font-bold leading-none whitespace-nowrap">{l}{c && <span className="font-semibold opacity-90"> {c}</span>}</span>
          </Link>))}
      </div>

      <div className="mx-3 mt-3 flex items-center justify-between gap-3">
        <h2 className="text-[14.5px] font-extrabold text-slate-900">{p.total} {p.total === 1 ? t("hp.hospital", "Hospital") : t("hp.hospitals", "Hospitals")} <span className="font-semibold text-slate-600">{t("hp.found", "found")}</span></h2>
        <label className="relative shrink-0"><span className="h-9 ps-3.5 pe-2.5 rounded-full bg-white border border-slate-200 text-[12.5px] font-bold text-slate-800 flex items-center gap-1.5">{sortLabel[p.sort] || sortLabel.popular}<ChevronDown size={15} className="text-slate-500" /></span>
          <select aria-label={t("hp.sortBy", "Sort by")} value={p.sort in sortLabel ? p.sort : "popular"} onChange={(e) => { window.location.href = href(1, { sort: e.target.value === "popular" ? null : e.target.value }); }} className={sel}>{Object.entries(sortLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>

      <div className="mx-3 mt-2.5 space-y-3">{p.items.length === 0 ? empty : p.items.map((h) => <MCard key={h.id} h={h} saved={saved.has(h.id)} onSave={() => saved.toggle(h.id)} />)}</div>
      <div className="mx-3 mt-5"><Pagination page={p.page} pages={p.pages} href={(n) => href(n)} /></div>

      <Link href="/doctors" className="mx-3 mt-4 relative overflow-hidden rounded-[20px] bg-gradient-to-r from-sky-100 via-blue-100 to-sky-50 border border-blue-100 p-3.5 pe-[96px] flex items-center gap-3 min-h-[84px] shadow-sm active:scale-[0.99]">
        <span className="h-11 w-11 shrink-0 rounded-full bg-white text-blue-600 flex items-center justify-center shadow-sm"><Video size={22} /></span>
        <span className="min-w-0 leading-tight"><b className="block text-[14.5px] text-slate-900">{t("hp.promoT", "Consult Doctors Online")}</b><span className="text-[12px] text-slate-600">{t("hp.promoS", "Video consultation with verified doctors")}</span></span>
        <ChevronRight size={20} className="text-blue-700 shrink-0 rtl:rotate-180" />
        <span className="absolute bottom-0 end-1 h-[80px] w-[84px] pointer-events-none"><Art src="/images/hosp/online.webp" className="h-full w-full object-contain object-bottom" fallback={<span />} /></span>
      </Link>

      <section className={`${panel} mx-3 mt-4 p-4 flex items-center gap-3`}>
        <span className="h-12 w-12 shrink-0 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center overflow-hidden"><Art src="/images/hosp/support.webp" className="h-full w-full object-cover object-top" fallback={<Headset size={24} />} /></span>
        <div className="min-w-0 flex-1"><p className="font-extrabold text-slate-900 text-[15px] leading-tight">{t("hp.help", "Need Help?")}</p><p className="text-[13px] text-slate-600 mt-0.5">{t("hp.helpSub2", "Our Support Team is Here!")}</p></div>
        {hotline && <a href={`tel:${hotline}`} className="shrink-0 h-11 px-4 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold text-[13px] flex items-center gap-1.5 shadow-md shadow-emerald-600/25"><Phone size={15} />{hotline}</a>}
      </section>
      <div className="mx-3 mt-4 mb-4"><TrustStrip hotline={hotline} /></div>
      <PatientBottomNav active={null} />
      {!user && <div className="h-[16px]" aria-hidden />}
    </div>
  </>);
}
