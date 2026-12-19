"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, ChevronDown, ChevronLeft, ChevronRight, ShieldCheck, BadgeCheck, Star, Clock, Phone, SlidersHorizontal, LayoutGrid, Trophy, Flame, Headset, Zap, FileText, CalendarCheck, Check, Mic, LocateFixed, Globe, Loader2, Award, FlaskConical, ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import MobileTopBar from "@/components/doctors/MobileTopBar";
import PatientBottomNav from "@/components/doctors/PatientBottomNav";
import { Art } from "@/components/doctors/art";
import type { DiagCard } from "@/lib/diagnostic-view";
import type { DiagListProps } from "./DiagnosticsList";
import { CenterArt } from "./art";

const bg = { background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" };
const panel = "rounded-[24px] bg-white border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const kfmt = (n: number) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toString().replace(/\.0$/, "")}k+` : String(n));
const sel = "absolute inset-0 w-full h-full opacity-0 cursor-pointer";

function MCard({ c }: { c: DiagCard }) {
  const { t } = useLanguage();
  const cats = c.cats.slice(0, 3);
  const more = Math.max(0, c.cats.length - 3);
  return (
    <article className={`${panel} p-2.5`}>
      <div className="flex gap-3">
        <Link href={`/diagnostics/${c.id}`} className="relative h-[118px] w-[118px] shrink-0 rounded-2xl overflow-hidden bg-sky-100" aria-label={c.name}>
          {c.cover ? <img src={c.cover} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /> : <Art src="/images/diag/card.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<CenterArt className="absolute inset-0 h-full w-full" />} />}
          <span className="absolute top-1.5 start-1.5 inline-flex items-center gap-1 h-6 ps-1 pe-2 rounded-full bg-emerald-600 text-white text-[10.5px] font-extrabold shadow"><Check size={12} strokeWidth={3.5} />{t("dg.verified", "Verified")}</span>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <h2 className="flex-1 min-w-0 text-[16px] leading-tight font-black text-blue-950"><Link href={`/diagnostics/${c.id}`}><span className="line-clamp-2">{c.name}</span></Link></h2>
            <BadgeCheck size={17} className="text-blue-600 shrink-0 mt-0.5" />
            {c.distanceKm != null && <span className="shrink-0 h-7 px-2.5 rounded-full bg-sky-50 border border-blue-100 text-blue-700 text-[11.5px] font-extrabold flex items-center gap-1"><LocateFixed size={12} />{c.distanceKm} km</span>}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[12.5px] flex-wrap">
            {c.reviews > 0 ? <><Star size={14} className="text-amber-400 fill-amber-400" /><b className="text-slate-900 text-[14px]">{c.rating.toFixed(1)}</b><span className="text-slate-600">({kfmt(c.reviews)} {t("hp.reviews", "reviews")})</span></> : <span className="text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}
            {c.badge && <span className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full bg-emerald-100 text-emerald-700 text-[10.5px] font-extrabold">{c.badge === "Top Rated" ? <Trophy size={11} /> : c.badge === "Popular" ? <Flame size={11} /> : <ShieldCheck size={11} />}{c.badge}</span>}
            {c.international && <span className="inline-flex items-center gap-1 h-[22px] px-2 rounded-full bg-indigo-100 text-indigo-700 text-[10.5px] font-extrabold"><Globe size={11} />{t("dg.intl", "International")}</span>}
          </p>
          <p className="mt-1 flex items-start gap-1.5 text-[12.5px] text-slate-700 leading-snug"><MapPin size={13} className="text-blue-600 shrink-0 mt-0.5" /><span className="line-clamp-2">{c.address || c.city}</span></p>
        </div>
      </div>
      {(cats.length > 0 || c.certs.length > 0) && <div className="mt-2 flex gap-1.5 overflow-hidden">
        {cats.map((n) => <span key={n} className="shrink-0 max-w-[96px] truncate h-6 px-2.5 rounded-full bg-blue-50 border border-blue-100 text-blue-800 text-[11px] font-semibold flex items-center">{n}</span>)}
        {more > 0 && <span className="shrink-0 h-6 px-2.5 rounded-full bg-blue-50 border border-blue-100 text-blue-800 text-[11px] font-semibold flex items-center">+{more}</span>}
        {cats.length === 0 && c.certs.slice(0, 2).map((n) => <span key={n} className="shrink-0 h-6 px-2.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold flex items-center gap-1"><Award size={11} />{n}</span>)}
      </div>}
      <p className="mt-2 flex items-center gap-3 text-[12px] text-slate-600 flex-wrap">
        <span className={`inline-flex items-center gap-1 font-bold ${c.isOpen ? "text-emerald-700" : "text-rose-600"}`}><Clock size={13} />{c.isOpen ? t("dg.openNow", "Open Now") : t("dg.closed", "Closed")}</span>
        {c.fromPrice != null && <span>{t("dg.from", "Tests from")} <b className="text-slate-900">৳{Math.round(c.fromPrice).toLocaleString("en-US")}</b></span>}
        {c.homeCollection && <span className="text-teal-700 font-semibold">{t("dg.home", "Home Collection")}</span>}
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <Link href={`/diagnostics/${c.id}`} className="h-11 rounded-full border-[1.5px] border-blue-600 text-blue-700 font-extrabold text-[14px] flex items-center justify-center gap-1.5 active:scale-95">{t("dg.view", "View Details")}<ArrowRight size={15} /></Link>
        <Link href={`/diagnostics/${c.id}#tests`} className="h-11 rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[14px] flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/25 active:scale-95"><CalendarCheck size={16} />{t("dg.book", "Book Test")}</Link>
      </div>
    </article>
  );
}

function MPager({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  const { t } = useLanguage();
  if (pages <= 1) return null;
  const nums = Array.from(new Set([1, page - 1, page, page + 1, pages])).filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="flex items-center justify-center gap-1.5 flex-wrap" aria-label="Pages">
      {page > 1 && <Link href={href(page - 1)} className="h-11 px-3.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 flex items-center gap-1"><ChevronLeft size={16} />{t("hp.prev", "Prev")}</Link>}
      {nums.map((n, i) => (<span key={n} className="flex items-center gap-1.5">{i > 0 && n - nums[i - 1] > 1 && <span className="text-slate-400">…</span>}
        <Link href={href(n)} aria-current={n === page ? "page" : undefined} className={`h-11 min-w-[44px] px-3 rounded-full text-sm font-bold flex items-center justify-center ${n === page ? "bg-blue-600 text-white shadow-md shadow-blue-600/30" : "bg-white border border-slate-200 text-slate-700"}`}>{n}</Link></span>))}
      {page < pages && <Link href={href(page + 1)} className="h-11 px-3.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 flex items-center gap-1">{t("hp.next", "Next")}<ChevronRight size={16} /></Link>}
    </nav>
  );
}

export default function MobileList(p: DiagListProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const form = useRef<HTMLFormElement | null>(null);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locErr, setLocErr] = useState("");
  const [canVoice, setCanVoice] = useState(false);
  const [listening, setListening] = useState(false);
  useEffect(() => { const w = window as any; setCanVoice(!!(w.SpeechRecognition || w.webkitSpeechRecognition)); }, []);
  const voice = () => {
    const w = window as any; const SR = w.SpeechRecognition || w.webkitSpeechRecognition; if (!SR) return;
    try {
      const r = new SR(); r.lang = document.documentElement.lang === "bn" ? "bn-BD" : "en-US"; r.interimResults = false;
      r.onstart = () => setListening(true); r.onend = () => setListening(false); r.onerror = () => setListening(false);
      r.onresult = (e: any) => { const v = e.results?.[0]?.[0]?.transcript; const el = form.current?.querySelector<HTMLInputElement>("input[name=q]"); if (v && el) { el.value = v; form.current?.requestSubmit(); } };
      r.start();
    } catch { setListening(false); }
  };
  const href = (page: number, over: Record<string, string | null> = {}) => {
    const base: Record<string, string> = { q: p.q, city: p.city, rating: p.minRating ? String(p.minRating) : "", price: p.maxPrice ? String(p.maxPrice) : "", pmin: p.minPrice ? String(p.minPrice) : "", home: p.home ? "1" : "", open: p.open ? "1" : "", flag: p.flag, near: p.near, sort: p.sort === "popular" || (p.near && p.sort === "nearest") ? "" : p.sort };
    const u = new URLSearchParams();
    Object.entries({ ...base, ...over }).forEach(([k, v]) => { if (v) u.set(k, v); });
    p.cats.forEach((c) => u.append("cat", c));
    if (page > 1) u.set("page", String(page));
    const s = u.toString();
    return "/diagnostics" + (s ? "?" + s : "");
  };
  const nFilters = (p.minRating ? 1 : 0) + (p.maxPrice ? 1 : 0) + (p.home ? 1 : 0) + (p.open ? 1 : 0) + (p.flag ? 1 : 0) + (p.cats.length > 1 ? p.cats.length - 1 : 0);
  const findNear = () => {
    setLocErr("");
    if (p.near) return router.push(href(1, { near: null, sort: null }));
    if (!navigator.geolocation) return setLocErr(t("dg.noGeo", "This browser cannot share location"));
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => { router.push(href(1, { near: `${pos.coords.latitude.toFixed(4)},${pos.coords.longitude.toFixed(4)}`, sort: null })); setLocating(false); },
      () => { setLocating(false); setLocErr(t("dg.geoDenied", "Location permission is needed for Near Me")); },
      { timeout: 10000, maximumAge: 300000 });
  };
  const chip = (on: boolean) => `h-10 px-4 rounded-full text-[13px] font-bold border whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer select-none transition ${on ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-slate-200 text-slate-700"} has-[:checked]:bg-blue-600 has-[:checked]:border-blue-600 has-[:checked]:text-white`;
  const sortLabel: Record<string, string> = { popular: t("dg.sPop", "Most Popular"), rating: t("dg.sRate", "Top Rated"), tests: t("dg.sTests", "Most Tests"), price: t("dg.sPrice", "Lowest Price"), name: t("dg.sName", "Name (A–Z)"), ...(p.near ? { nearest: t("dg.sNear", "Nearest First") } : {}) };
  const ceil = p.opts.priceMax;
  const prices = [500, 1000, 2500, 5000].filter((x) => x < ceil);
  const ratings: [string, number][] = [[t("dg.any", "Any"), 0], ["4.5+", 4.5], ["4.0+", 4], ["3.5+", 3.5]];
  const quick: [string, string, boolean, React.ReactNode][] = [
    [t("dg.all", "All"), href(1, { flag: null, near: null, sort: null }), !p.flag && !p.near, <LayoutGrid key="a" size={16} />],
    [t("dg.top", "Top Rated"), href(1, { flag: p.flag === "top" ? null : "top" }), p.flag === "top", <Star key="b" size={16} className="fill-current" />],
    [t("dg.h24", "24/7"), href(1, { flag: p.flag === "24x7" ? null : "24x7" }), p.flag === "24x7", <Clock key="c" size={16} />],
    [t("dg.intl", "International"), href(1, { flag: p.flag === "intl" ? null : "intl" }), p.flag === "intl", <Globe key="d" size={16} />],
  ];

  return (
    <div className="min-h-screen overflow-x-hidden pb-4" style={bg}>
      <MobileTopBar />
      <section className="relative overflow-hidden bg-gradient-to-br from-sky-100 via-blue-50 to-sky-100">
        <div className="absolute inset-y-0 end-0 w-[62%]" style={{ WebkitMaskImage: "linear-gradient(to right,transparent,#000 35%)", maskImage: "linear-gradient(to right,transparent,#000 35%)" }}><Art src="/images/diag/hero.webp" className="h-full w-full object-cover object-[70%_center]" fallback={<span />} /></div>
        <div className="relative z-10 px-4 pt-5 pb-[58px]">
          <h1 className="max-w-[75%] text-[25px] leading-[1.1] font-black text-blue-950">{t("dg.heroA", "Find the Best")}<br /><span className="text-emerald-600">{t("dg.heroB", "Diagnostic Centers")}</span></h1>
          <p className="mt-2 max-w-[55%] text-[13px] leading-snug font-semibold text-slate-800">{t("dg.heroSub", "Book tests online. Get reports digitally.")}</p>
        </div>
      </section>
      <div className="relative z-10 -mt-[42px] mx-3 grid grid-cols-3 gap-2">
        {([[ShieldCheck, t("dg.p1a", "Verified"), t("dg.p1b", "Centers")], [CalendarCheck, t("dg.p2a", "Online"), t("dg.p2b", "Booking")], [FileText, t("dg.p3a", "Digital"), t("dg.p3b", "Reports")]] as [typeof Zap, string, string][]).map(([I, a, b]) => (
          <span key={a} className="h-[54px] rounded-2xl bg-white/95 border border-white shadow-[0_6px_18px_rgba(30,64,175,0.14)] flex items-center justify-center gap-2 px-2"><I size={24} className="text-blue-700 shrink-0" /><span className="leading-tight text-[12px] text-slate-700"><b className="block text-slate-900">{a}</b>{b}</span></span>))}
      </div>

      <form ref={form} method="GET" className="mx-3 mt-3 rounded-[24px] bg-white border border-white shadow-[0_10px_34px_rgba(30,64,175,0.14)] p-3 space-y-2.5">
        {p.sort !== "popular" && <input type="hidden" name="sort" value={p.sort} />}
        {p.near && <input type="hidden" name="near" value={p.near} />}
        {p.flag && <input type="hidden" name="flag" value={p.flag} />}
        <label className="relative block"><Search size={20} className="absolute start-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
          <input name="q" defaultValue={p.q} placeholder={t("dg.phM", "Search diagnostic center, test or location...")} enterKeyHint="search" className="w-full h-12 rounded-full border border-slate-200 bg-white ps-11 pe-12 text-[14.5px] text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500" />
          {canVoice && <button type="button" onClick={voice} aria-label={t("hp.voice", "Search by voice")} className={`absolute end-1.5 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full flex items-center justify-center ${listening ? "bg-red-500 text-white animate-pulse" : "text-blue-600"}`}><Mic size={20} /></button>}</label>
        <div className="flex items-center gap-2">
          <Link href={href(1, { flag: null, near: null, sort: null, city: null, rating: null, price: null, pmin: null, home: null, open: null, q: null })} className="h-11 px-4 shrink-0 rounded-full bg-blue-600 text-white text-[13px] font-bold flex items-center gap-1 shadow-md shadow-blue-600/30">{t("dg.all", "All")}</Link>
          <label className="relative block flex-1 min-w-0"><span className="flex items-center gap-1 h-11 px-2.5 rounded-full border border-slate-200 bg-white text-[12.5px] font-bold text-slate-800"><span className="flex-1 truncate">{p.city || t("dg.byLoc", "By Location")}</span><ChevronDown size={15} className="text-slate-600 shrink-0" /></span>
            <select name="city" defaultValue={p.city} onChange={() => form.current?.requestSubmit()} aria-label={t("dg.byLoc", "By Location")} className={sel}><option value="">{t("dg.allCities", "All Bangladesh")}</option>{p.opts.cities.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label className="relative block flex-1 min-w-0"><span className="flex items-center gap-1 h-11 px-2.5 rounded-full border border-slate-200 bg-white text-[12.5px] font-bold text-slate-800"><span className="flex-1 truncate">{p.cats[0] || t("dg.byTest", "By Test")}</span><ChevronDown size={15} className="text-slate-600 shrink-0" /></span>
            <select name="cat" defaultValue={p.cats[0] || ""} onChange={() => form.current?.requestSubmit()} aria-label={t("dg.byTest", "By Test")} className={sel}><option value="">{t("dg.allCats", "All Categories")}</option>{p.opts.cats.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("dg.filter", "Filter")} className="relative h-11 px-3 shrink-0 rounded-full border border-slate-200 bg-white text-slate-900 text-[12.5px] font-bold flex items-center gap-1 active:scale-95">
            <SlidersHorizontal size={15} className="text-blue-700" />{t("dg.filter", "Filter")}{nFilters > 0 && <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center">{nFilters}</span>}</button>
        </div>
        <div className={open ? "space-y-3 pt-1" : "hidden"}>
          <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("dg.rating", "Rating")}</p><div className="flex flex-wrap gap-2">{ratings.map(([l, v]) => <label key={v} className={chip(p.minRating === v)}><input type="radio" name="rating" value={v || ""} defaultChecked={p.minRating === v} className="sr-only" />{l}</label>)}</div></div>
          {prices.length > 0 && <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("dg.price", "Price Range")} <span className="font-medium text-slate-500">({t("dg.priceHintM", "tests start up to")})</span></p><div className="flex flex-wrap gap-2">{[[t("dg.any", "Any"), 0] as [string, number], ...prices.map((x) => [`৳${x.toLocaleString("en-US")}`, x] as [string, number])].map(([l, v]) => <label key={v} className={chip((p.maxPrice || 0) === v)}><input type="radio" name="price" value={v || ""} defaultChecked={(p.maxPrice || 0) === v} className="sr-only" />{l}</label>)}</div></div>}
          <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("dg.svc", "Services")}</p><div className="flex flex-wrap gap-2">
            <label className={chip(p.home)}><input type="checkbox" name="home" value="1" defaultChecked={p.home} className="sr-only" />{t("dg.home", "Home Collection")}</label>
            <label className={chip(p.open)}><input type="checkbox" name="open" value="1" defaultChecked={p.open} className="sr-only" />{t("dg.openNow", "Open Now")}</label></div></div>
          {p.opts.cats.length > 1 && <div><p className="text-[12.5px] font-extrabold text-slate-800 mb-1.5">{t("dg.testCat", "Test Category")}</p><div className="flex flex-wrap gap-2">{p.opts.cats.slice(0, 12).map((x) => <label key={x} className={chip(p.cats.includes(x))}><input type="checkbox" name="cat" value={x} defaultChecked={p.cats.includes(x)} className="sr-only" />{x}</label>)}</div></div>}
          <div className="flex gap-2 pt-1">
            <button type="submit" className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[15px] flex items-center justify-center gap-2"><Search size={18} />{t("dg.apply", "Apply Filters")}</button>
            <Link href="/diagnostics" className="h-12 px-4 rounded-2xl border border-slate-200 text-slate-700 font-bold flex items-center text-sm">{t("dg.clear", "Clear All")}</Link>
          </div>
        </div>
      </form>

      <div className="mt-3 px-3 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {quick.map(([l, h, on, I], i) => <Link key={i} href={h} aria-current={on ? "true" : undefined} className={`shrink-0 h-10 px-4 rounded-full text-[13px] font-bold border flex items-center gap-1.5 ${on ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-white text-slate-800 shadow-sm"}`}><span className={on ? "" : "text-blue-600"}>{I}</span>{l}</Link>)}
        <button type="button" onClick={findNear} disabled={locating} className={`shrink-0 h-10 px-4 rounded-full text-[13px] font-bold border flex items-center gap-1.5 disabled:opacity-70 ${p.near ? "bg-blue-600 border-blue-600 text-white" : "bg-white border-white text-slate-800 shadow-sm"}`}>{locating ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} className={p.near ? "" : "text-blue-600"} />}{t("dg.near", "Near Me")}</button>
      </div>
      {locErr && <p role="alert" className="mx-3 mt-2 text-[13px] font-semibold text-rose-600">{locErr}</p>}

      <div className="mx-3 mt-3 flex items-center justify-between gap-3">
        <h2 className="text-[14.5px] font-extrabold text-slate-900">{p.total} {t("dg.centers", "centers")} <span className="font-semibold text-slate-600">{t("hp.found", "found")}</span></h2>
        <label className="relative shrink-0"><span className="h-9 ps-3.5 pe-2.5 rounded-full bg-white border border-slate-200 text-[12.5px] font-bold text-slate-800 flex items-center gap-1.5">{sortLabel[p.sort] || sortLabel.popular}<ChevronDown size={15} className="text-slate-500" /></span>
          <select aria-label={t("dg.sortBy", "Sort By")} value={p.sort in sortLabel ? p.sort : "popular"} onChange={(e) => { window.location.href = href(1, { sort: e.target.value === "popular" ? null : e.target.value }); }} className={sel}>{Object.entries(sortLabel).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      </div>

      <div className="mx-3 mt-2.5 space-y-3">
        {p.items.length === 0 ? <div className={`${panel} p-8 text-center`}><FlaskConical size={40} className="mx-auto text-blue-300" /><p className="mt-3 font-extrabold text-slate-900">{t("dg.none", "No diagnostic center found")}</p><Link href="/diagnostics" className="mt-3 inline-flex h-10 px-5 rounded-full bg-blue-600 text-white font-bold items-center text-sm">{t("dg.clear", "Clear All")}</Link></div> : p.items.map((c) => <MCard key={c.id} c={c} />)}
      </div>
      <div className="mx-3 mt-5"><MPager page={p.page} pages={p.pages} href={(n) => href(n)} /></div>

      <section className="mx-3 mt-5 relative overflow-hidden rounded-[22px] bg-gradient-to-r from-blue-800 to-teal-500 text-white p-4 flex items-center gap-3">
        <ShieldCheck size={44} className="shrink-0 text-emerald-300" />
        <div className="leading-tight"><b className="block text-[16px]">{t("dg.r1a", "Trusted & Verified Diagnostic Centers")}</b><span className="text-[12.5px] text-blue-100">{t("dg.r1b", "Only centers approved by Tshastho are listed.")}</span></div>
      </section>
      {p.hotline && <section className={`${panel} mx-3 mt-3 p-4 flex items-center gap-3`}>
        <span className="h-12 w-12 shrink-0 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center overflow-hidden"><Art src="/images/hosp/support.webp" className="h-full w-full object-cover object-top" fallback={<Headset size={24} />} /></span>
        <div className="min-w-0 flex-1"><p className="font-extrabold text-slate-900 text-[15px] leading-tight">{t("dg.help", "Need Help?")}</p><p className="text-[13px] text-slate-600 mt-0.5">{t("dg.helpSub", "Our support team is here to help you")}</p></div>
        <a href={`tel:${p.hotline}`} className="shrink-0 h-11 px-4 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold text-[13px] flex items-center gap-1.5 shadow-md shadow-emerald-600/25"><Phone size={15} />{t("dg.contact", "Contact Us")}</a>
      </section>}
      <div className="h-[84px]" aria-hidden />
      <PatientBottomNav active={null} />
    </div>
  );
}
