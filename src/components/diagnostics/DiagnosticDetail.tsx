"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Home as HomeIcon, ChevronRight, ChevronDown, MapPin, Phone, Clock, Star, BadgeCheck, ShieldCheck, Check, Plus, X, Search, Camera, FlaskConical, Users, FileText, CalendarCheck, Building2, Mail, Globe, Trophy, Flame, Lock, Info, MessageSquare, Image as ImageIcon, HelpCircle, Navigation, Droplet, Microscope, ScanLine, Activity, Package, Dna, TestTube, Zap, Loader2, ChevronLeft, Send, Play, Award, Copy, ExternalLink, Share2, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Art } from "@/components/doctors/art";
import type { DiagDetail } from "@/lib/diagnostic-view";
import PatientBottomNav from "@/components/doctors/PatientBottomNav";
import DiagNav from "./DiagNav";
import DesktopScale from "./DesktopScale";
import { LabArt, CenterArt } from "./art";
import { hours, mapsUrl } from "./DiagnosticsList";

const kfmt = (n: number) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toString().replace(/\.0$/, "")}k+` : n.toLocaleString("en"));
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const dhakaToday = (add = 0) => new Date(Date.now() + 6 * 3600000 + add * 86400000).toISOString().slice(0, 10);
const panel = "rounded-[22px] bg-white border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const FIELD = "w-full h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-[14px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500";
const SLOTS: [string, string][] = [["", "Any time"], ["MORNING", "Morning (8 AM – 12 PM)"], ["NOON", "Noon (12 – 4 PM)"], ["EVENING", "Evening (4 – 9 PM)"]];

const CAT: [RegExp, LucideIcon][] = [
  [/blood|hemat|cbc|serum|sugar|lipid/i, Droplet], [/mri/i, ScanLine], [/\bct\b|scan/i, ScanLine], [/ultra|sono|usg|echo/i, Activity], [/x-?ray|radiol|imaging/i, ScanLine],
  [/patholog|histo|cyto|biopsy/i, Microscope], [/hormon|thyroid|endocrin/i, FlaskConical], [/cancer|marker|onco/i, ShieldCheck], [/gene|dna|molec/i, Dna], [/micro|culture|urine|stool/i, TestTube],
];
const catIcon = (n: string): LucideIcon => CAT.find(([r]) => r.test(n))?.[1] || FlaskConical;
const TINT = ["text-rose-500", "text-blue-600", "text-indigo-600", "text-teal-600", "text-purple-600", "text-orange-500", "text-cyan-600", "text-pink-500", "text-emerald-600"];

function Section({ id, icon, title, right, children, className = "" }: { id: string; icon: ReactNode; title: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`${panel} p-5 scroll-mt-[150px] ${className}`}>
      <div className="flex items-center justify-between gap-3 mb-3.5"><h2 className="flex items-center gap-2.5 text-[20px] font-black text-blue-950"><span className="text-blue-600">{icon}</span>{title}</h2>{right}</div>
      {children}
    </section>
  );
}
function MS({ id, icon, title, right, children }: { id: string; icon: ReactNode; title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section id={"m-" + id} className={`${panel} p-4 scroll-mt-[128px]`}>
      <div className="flex items-center justify-between gap-2 mb-3"><h2 className="flex items-center gap-2 text-[17px] font-black text-blue-950"><span className="text-blue-600 shrink-0">{icon}</span>{title}</h2>{right}</div>
      {children}
    </section>
  );
}
const Stars = ({ v, size = 18 }: { v: number; size?: number }) => <span className="inline-flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= Math.round(v) ? "text-amber-400 fill-amber-400" : "text-slate-300 fill-slate-100"} />)}</span>;

export default function DiagnosticDetail({ d }: { d: DiagDetail }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const [hotline, setHotline] = useState("");
  useEffect(() => { fetch("/api/settings/public").then((r) => r.json()).then((j) => { if (j?.hotlineNumber) setHotline(String(j.hotlineNumber)); }).catch(() => {}); }, []);
  useEffect(() => { try { const k = "tsh_dv_" + d.id; if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch {} fetch(`/api/diagnostics/${d.id}/view`, { method: "POST" }).catch(() => {}); }, [d.id]);

  /* ----- selection / booking state ----- */
  const [selT, setSelT] = useState<string[]>([]);
  const [selP, setSelP] = useState<string[]>([]);
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(18);
  const [date, setDate] = useState(dhakaToday());
  const [slot, setSlot] = useState("");
  const [modal, setModal] = useState(false);
  const [f, setF] = useState({ name: "", phone: "", age: "", gender: "", branchId: "", home: false, address: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [done, setDone] = useState<{ bookingNo: string; total: number } | null>(null);
  useEffect(() => { if (user) setF((x) => ({ ...x, name: x.name || user.name || "", phone: x.phone || (user as any).phone || "" })); }, [user]);

  const pkgOf = useMemo(() => new Map(d.packages.map((p) => [p.id, p])), [d.packages]);
  const testByName = useMemo(() => new Map(d.tests.map((x) => [x.name, x])), [d.tests]);
  const covered = useMemo(() => { const s = new Set<string>(); selP.forEach((id) => pkgOf.get(id)?.items.forEach((n) => { const x = testByName.get(n); if (x) s.add(x.id); })); return s; }, [selP, pkgOf, testByName]);
  const lines = useMemo(() => [
    ...selP.map((id) => pkgOf.get(id)).filter((p): p is NonNullable<typeof p> => !!p).map((p) => ({ key: "p" + p.id, id: p.id, kind: "p" as const, name: p.name, price: p.price })),
    ...d.tests.filter((x) => selT.includes(x.id) && !covered.has(x.id)).map((x) => ({ key: "t" + x.id, id: x.id, kind: "t" as const, name: x.name, price: x.price })),
  ], [selP, selT, covered, pkgOf, d.tests]);
  const total = lines.reduce((a, l) => a + l.price, 0);
  const tog = (arr: string[], set: (v: string[]) => void, x: string) => set(arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x]);
  const catTests = d.tests.filter((x) => !cat || x.cat === cat);
  const list = useMemo(() => { const s = q.trim().toLowerCase(); return d.tests.filter((x) => (!cat || x.cat === cat) && (!s || x.name.toLowerCase().includes(s) || x.code.toLowerCase().includes(s))); }, [d.tests, cat, q]);

  function openBook() {
    if (!lines.length) { setMsg(t("dd.pick", "Select at least one test or package")); jump("tests"); return; }
    setMsg(""); setModal(true);
  }
  async function submit() {
    setMsg("");
    if (f.name.trim().length < 2) return setMsg(t("dd.eName", "Enter patient name"));
    if (!/^(\+?88)?01[3-9]\d{8}$/.test(f.phone.replace(/[\s-]/g, ""))) return setMsg(t("dd.ePhone", "Enter a valid mobile number (01XXXXXXXXX)"));
    if (f.home && !f.address.trim()) return setMsg(t("dd.eAddr", "Enter your address for home collection"));
    setBusy(true);
    const body: Record<string, unknown> = { name: f.name, phone: f.phone, preferredDate: date, testIds: selT, packageIds: selP, homeCollection: f.home };
    if (f.age) body.age = Number(f.age);
    if (f.gender) body.gender = f.gender;
    if (slot) body.preferredSlot = slot;
    if (f.branchId) body.branchId = f.branchId;
    if (f.address.trim()) body.address = f.address;
    if (f.note.trim()) body.note = f.note;
    try {
      const r = await fetch(`/api/diagnostics/${d.id}/bookings`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg(j.message || t("dd.eFail", "Booking could not be sent")); else setDone(j.booking);
    } catch { setMsg("Network error"); } finally { setBusy(false); }
  }

  /* ----- tabs / scroll spy ----- */
  const tabs = useMemo(() => [
    ["overview", t("dd.tOverview", "Overview"), Info], ["services", t("dd.tServices", "Services"), FlaskConical],
    ...(d.team.length ? [["team", t("dd.tTeam", "Our Doctors"), Users]] : []), ["facilities", t("dd.tFac", "Facilities"), Building2], ["tests", t("dd.tTests", "Tests"), Package], ["reviews", t("dd.tRev", "Patient Reviews"), MessageSquare],
    ...(d.gallery.length ? [["gallery", t("dd.tGal", "Photo Gallery"), ImageIcon]] : []), ["contact", t("dd.tLoc", "Location & Contact"), MapPin], ...(d.faqs.length ? [["faq", "FAQ", HelpCircle]] : []),
  ] as [string, string, LucideIcon][], [d.team.length, d.gallery.length, d.faqs.length, t]);
  const pid = (id: string) => (typeof window !== "undefined" && window.innerWidth < 900 ? "m-" + id : id);
  const [tab, setTab] = useState("overview");
  useEffect(() => {
    const on = () => { let cur = tabs[0][0]; for (const [id] of tabs) { const el = document.getElementById(pid(id)); if (el && el.getBoundingClientRect().top <= (window.innerWidth < 900 ? 130 : 190)) cur = id; } setTab(cur); };
    on(); window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on); return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); };
  }, [tabs]);
  const jump = (id: string) => { document.getElementById(pid(id))?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  /* ----- gallery lightbox ----- */
  const [lb, setLb] = useState<number | null>(null);
  useEffect(() => { if (lb == null) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setLb(null); if (e.key === "ArrowRight") setLb((i) => (i == null ? i : (i + 1) % d.gallery.length)); if (e.key === "ArrowLeft") setLb((i) => (i == null ? i : (i - 1 + d.gallery.length) % d.gallery.length)); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [lb, d.gallery.length]);

  /* ----- reviews ----- */
  const [rv, setRv] = useState(5); const [rc, setRc] = useState(""); const [rb, setRb] = useState(false); const [rm, setRm] = useState("");
  const [latest, setLatest] = useState(d.latest);
  async function sendReview() {
    setRb(true); setRm("");
    try {
      const r = await fetch(`/api/diagnostics/${d.id}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating: rv, comment: rc }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setRm(j.error || "Failed"); else { setRm(t("dd.thanks", "Thank you for your review!")); setRc(""); const l = await fetch(`/api/diagnostics/${d.id}/reviews`).then((x) => x.json()).catch(() => null); if (l?.reviews) setLatest(l.reviews); router.refresh(); }
    } catch { setRm("Network error"); } finally { setRb(false); }
  }

  const hrs = hours(d);
  const phone = d.helpline || d.phone || hotline;
  const top = d.badge;
  const about = d.about || (d.testTotal ? `${d.name} offers ${d.testTotal} diagnostic tests${d.cats.length ? ` across ${d.cats.length} categories` : ""} in ${d.city}. Book online, choose your date and get your report digitally.` : `${d.name} is a verified diagnostic center in ${d.city}.`);
  const [more, setMore] = useState(false);
  const [allTeam, setAllTeam] = useState(false);
  const addr = [d.address, d.area, d.city].filter(Boolean).flatMap((x) => String(x).split(",").map((y) => y.trim()).filter(Boolean)).filter((x, i, a) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i).join(", "); // dedupe repeated segments (Dhaka, Dhaka -> Dhaka)
  const hasPin = d.lat != null && d.lng != null;
  const mapQ = hasPin ? `${d.lat},${d.lng}` : `${d.name} ${addr}`;
  const embed = (z: number) => `https://maps.google.com/maps?q=${encodeURIComponent(mapQ)}&z=${z}&output=embed`;
  const viewUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQ)}`;
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQ)}`;
  const [copied, setCopied] = useState(false);
  const copyAddr = () => { try { navigator.clipboard.writeText(`${d.name}, ${addr}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }); } catch {} };
  const stats = ([
    d.testTotal > 0 ? [CheckStat, d.testTotal.toLocaleString("en"), t("dd.sTests", "Tests Available")] : null,
    d.team.length > 0 ? [Users, String(d.team.length), t("dd.sExperts", "Expert Pathologists")] : null,
    d.patients > 0 ? [Users, d.patients.toLocaleString("en"), t("dd.sPatients", "Patients Served")] : d.reviews > 0 ? [Star, d.reviews.toLocaleString("en"), t("dd.sRev", "Patient Reviews")] : null,
    d.established ? [Trophy, String(d.established), t("dd.sSince", "Established")] : null,
  ].filter(Boolean) as [LucideIcon, string, string][]).slice(0, 3);
  const marks = [[ShieldCheck, t("dd.m1a", "Verified"), t("dd.m1b", "by Tshastho")], [CalendarCheck, t("dd.m2a", "Online"), t("dd.m2b", "Booking")], [FileText, t("dd.m3a", "Digital"), t("dd.m3b", "Reports")], d.homeCollection ? [HomeIcon, t("dd.m4a", "Home"), t("dd.m4b", "Collection")] : [Zap, t("dd.m4a2", "Clear"), t("dd.m4b2", "Prices")]] as [LucideIcon, string, string][];
  const chips = d.highlights.length ? d.highlights : [d.homeCollection ? t("dd.cHome", "Home Collection") : "", d.open24 ? t("dd.c24", "24/7 Service") : "", d.testTotal ? `${d.testTotal} ${t("dg.testsShort", "tests")}` : "", d.cats.length ? `${d.cats.length} ${t("dd.cCats", "Categories")}` : ""].filter(Boolean);

  const hasNav = user?.role === "CUSTOMER";
  const mTiles: [LucideIcon, string, string, string?][] = [
    ...stats.map(([I, v, l]) => [I, v, l] as [LucideIcon, string, string, string?]),
    ...(hrs ? [[Clock, d.isOpen ? t("dg.openNow", "Open Now") : t("dg.closed", "Closed"), hrs, d.isOpen ? "text-emerald-600" : "text-rose-500"] as [LucideIcon, string, string, string?]] : []),
  ].slice(0, 4);
  const share = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try { if (navigator.share) { await navigator.share({ title: d.name, url }); return; } await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };

  return (
    <>
    <div className="hidden min-[900px]:block">
    <DesktopScale>
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" }}>
      <DiagNav />

      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden bg-gradient-to-r from-sky-100 via-blue-50 to-sky-100">
        <div className="absolute inset-y-0 start-0 w-[33%] hidden @min-[1100px]:block" style={{ WebkitMaskImage: "linear-gradient(to left,transparent,#000 30%)", maskImage: "linear-gradient(to left,transparent,#000 30%)" }}>
          {d.cover ? <img src={d.cover} alt="" className="h-full w-full object-cover" /> : <Art src="/images/diag/building.webp" className="h-full w-full object-cover" fallback={<CenterArt className="h-full w-full" />} />}
        </div>
        <div className="absolute inset-y-0 end-0 w-[42%] hidden @min-[1100px]:block" style={{ WebkitMaskImage: "linear-gradient(to right,transparent,#000 38%)", maskImage: "linear-gradient(to right,transparent,#000 38%)" }}>
          <Art src="/images/diag/banner.webp" className="h-full w-full object-cover object-right" fallback={<LabArt className="h-full w-full" />} />
        </div>
        <div className="absolute end-8 top-5 hidden @min-[1100px]:block z-[5] text-end -rotate-6 pointer-events-none"><p className="font-serif italic text-[34px] leading-[1.05] text-blue-700 [text-shadow:0_0_14px_#fff,0_0_6px_#fff]">{t("dd.slogan1", "Your Health")}<br />{t("dd.slogan2", "Our Priority")}</p></div>
        <div className="relative z-10 max-w-[1680px] mx-auto px-6 @min-[1280px]:px-8 py-9"><div className="@min-[1100px]:ml-[31%] @min-[1100px]:mr-[42%]">
          <span className="inline-flex items-center gap-1.5 h-8 ps-2 pe-4 rounded-full bg-emerald-600 text-white text-[13px] font-extrabold"><Check size={16} strokeWidth={3.5} />{t("dd.verifiedCenter", "Verified Center")}</span>
          <h1 className="mt-3 text-[34px] @min-[1280px]:text-[42px] leading-[1.05] font-black text-blue-950">{d.name}</h1>
          <p className="mt-2 text-[19px] font-semibold text-slate-800">{d.tagline || t("dd.subline", "Book tests online. Get reports digitally.")}</p>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">{marks.map(([I, a, b]) => <span key={a + b} className="flex items-center gap-2.5"><I size={30} className="text-blue-700" /><span className="leading-tight text-[13px] text-slate-700"><b className="block text-slate-900">{a}</b>{b}</span></span>)}</div>
        </div></div>
      </section>

      <div className="max-w-[1680px] mx-auto px-6 @min-[1280px]:px-8">
        <nav aria-label="Breadcrumb" className="mt-3 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-white/90 border border-slate-100 text-[13.5px] text-slate-600"><Link href="/" className="flex items-center gap-1.5 text-blue-700 font-semibold"><HomeIcon size={15} />{t("nav.home", "Home")}</Link><ChevronRight size={14} /><Link href="/diagnostics" className="text-blue-700 font-semibold">{t("w.Diagnostics", "Diagnostics")}</Link><ChevronRight size={14} /><span className="font-bold text-slate-800">{t("dd.crumb", "Diagnostic Center Details")}</span></nav>

        <div className="mt-4 grid gap-6 grid-cols-1 @min-[1100px]:grid-cols-[minmax(0,1fr)_330px] items-start">
          <div className="min-w-0 space-y-5">
            {/* summary */}
            <section className={`${panel} p-4 grid gap-5 grid-cols-1 @min-[800px]:grid-cols-[300px_minmax(0,1fr)] @min-[1300px]:grid-cols-[300px_minmax(0,1fr)_230px]`}>
              <div className="relative h-[210px] rounded-2xl overflow-hidden bg-gradient-to-b from-sky-200 to-sky-50">
                {d.cover ? <img src={d.cover} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Art src="/images/diag/building.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<CenterArt className="absolute inset-0 h-full w-full" />} />}
                {d.gallery.length > 0 && <button type="button" onClick={() => setLb(0)} className="absolute bottom-3 start-1/2 -translate-x-1/2 h-9 px-4 rounded-full bg-black/55 text-white text-[13px] font-bold flex items-center gap-2 backdrop-blur"><Camera size={16} />{t("dd.viewGal", "View Gallery")}</button>}
              </div>
              <div className="min-w-0 py-1">
                <h2 className="flex items-center gap-2 text-[27px] leading-tight font-black text-blue-950"><span>{d.name}</span><BadgeCheck size={24} className="text-blue-600 shrink-0" /></h2>
                <p className="mt-2 flex flex-wrap items-center gap-2.5 text-[14.5px] text-slate-700"><MapPin size={17} className="text-blue-600 shrink-0" /><span>{addr}</span>
                  <a href={dirUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-sky-50 border border-blue-100 text-blue-700 text-[12.5px] font-bold"><Navigation size={13} />{t("dd.dir", "Get Direction")}</a></p>
                <p className="mt-2 flex items-center flex-wrap gap-2.5">
                  {d.reviews > 0 ? <><Stars v={d.rating} /><b className="text-[22px] text-slate-900">{d.rating.toFixed(1)}</b><span className="text-[14px] text-slate-600">({kfmt(d.reviews)} {t("hp.reviews", "reviews")})</span></> : <span className="text-[14px] text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}
                  {top && <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-emerald-100 text-emerald-700 text-[12.5px] font-extrabold">{top === "Top Rated" ? <Trophy size={13} /> : top === "Popular" ? <Flame size={13} /> : <ShieldCheck size={13} />}{top}</span>}
                </p>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-slate-700 line-clamp-3">{about}</p>
                {(d.certs.length > 0 || d.international) && <div className="mt-3 flex flex-wrap gap-2">{d.international && <span className="h-8 px-3.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[12.5px] font-bold flex items-center gap-1.5"><Globe size={14} />{t("dd.intl", "International Standard")}</span>}{d.certs.map((c) => <span key={c} className="h-8 px-3.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[12.5px] font-bold flex items-center gap-1.5"><Award size={14} />{c}</span>)}</div>}
                {chips.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{chips.map((c) => <span key={c} className="h-8 px-3.5 rounded-full bg-white border border-blue-100 shadow-sm text-blue-800 text-[12.5px] font-bold flex items-center gap-1.5"><Check size={13} className="text-blue-600" />{c}</span>)}</div>}
              </div>
              {stats.length > 0 && <div className="@min-[1300px]:border-s border-slate-200 @min-[1300px]:ps-5 grid grid-cols-3 gap-3 @min-[1300px]:flex @min-[1300px]:flex-col @min-[1300px]:justify-center @min-[1300px]:gap-4">
                {stats.map(([I, v, l]) => <div key={l} className="flex flex-col text-center @min-[1300px]:flex-row @min-[1300px]:text-start items-center gap-2 @min-[1300px]:gap-3"><span className="h-12 w-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0"><I size={24} /></span><span className="leading-tight"><span className="block text-[13.5px] text-slate-700">{l}</span><b className="text-[22px] text-slate-900">{v}</b></span></div>)}
              </div>}
            </section>

            {/* tabs */}
            <div className="sticky top-[76px] z-40 -mx-1 px-1 py-1.5">
              <div role="tablist" className="rounded-full bg-white/95 backdrop-blur border border-blue-100 shadow-[0_8px_24px_rgba(30,64,175,0.10)] p-1.5 flex justify-between gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {tabs.map(([id, l, I]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => jump(id)} className={`shrink-0 h-11 px-3.5 rounded-full flex items-center gap-1.5 text-[14px] font-bold transition ${tab === id ? "bg-gradient-to-r from-blue-700 to-blue-500 text-white shadow-md shadow-blue-600/30" : "text-slate-700 hover:bg-blue-50"}`}><I size={16} className={tab === id ? "" : "text-blue-600"} />{l}</button>)}
              </div>
            </div>

            <div className="grid gap-5 grid-cols-1 @min-[1300px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <Section id="overview" icon={<Building2 size={22} />} title={t("dd.about", "About Our Diagnostic Center")}>
                <p className={`text-[14.5px] leading-relaxed text-slate-700 whitespace-pre-line ${more ? "" : "line-clamp-6"}`}>{about}</p>
                {about.length > 260 && <button type="button" onClick={() => setMore(!more)} className="mt-3 h-10 px-5 rounded-full border border-blue-200 text-blue-700 text-[14px] font-bold inline-flex items-center gap-2">{more ? t("dd.less", "Show less") : t("dd.readMore", "Read More")}<ChevronRight size={15} className={more ? "-rotate-90" : ""} /></button>}
                {d.tourVideoUrl && <a href={d.tourVideoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 h-11 rounded-2xl bg-blue-50 text-blue-700 font-bold text-[14px] flex items-center justify-center gap-2"><Play size={16} className="fill-blue-600" />{t("dd.tour", "Watch Center Tour")}</a>}
              </Section>
              <Section id="services" icon={<FlaskConical size={22} />} title={t("dd.services", "Our Diagnostic Services")} right={d.cats.length > 9 ? <button onClick={() => jump("tests")} className="text-[13.5px] font-bold text-blue-700 flex items-center gap-1">{t("dd.viewAllSvc", "View All Services")}<ChevronRight size={14} /></button> : undefined}>
                {d.cats.length === 0 ? <p className="text-sm text-slate-500">{t("dd.noSvc", "No tests listed yet.")}</p> : (
                  <div className="grid grid-cols-3 @min-[700px]:grid-cols-5 gap-2.5">
                    {d.cats.slice(0, d.cats.length > 10 ? 9 : 10).map((c, i) => { const I = catIcon(c.name); return (
                      <button key={c.name} type="button" onClick={() => { setCat(c.name); jump("tests"); }} className="rounded-xl border border-blue-100 bg-gradient-to-b from-white to-sky-50 min-h-[88px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1.5 hover:shadow-md hover:border-blue-300 transition">
                        <I size={28} className={TINT[i % TINT.length]} /><span className="text-[13px] font-semibold text-slate-800 leading-tight text-center line-clamp-2">{c.name}</span><span className="text-[11px] text-slate-500">{c.count} {t("dg.testsShort", "tests")}</span></button>); })}
                    {d.cats.length > 10 && <button type="button" onClick={() => jump("tests")} className="rounded-xl border border-blue-100 bg-gradient-to-b from-white to-sky-50 min-h-[88px] flex flex-col items-center justify-center gap-1.5"><span className="text-blue-600 text-2xl font-black leading-none">+{d.cats.length - 9}</span><span className="text-[13px] font-semibold text-slate-800">{t("dd.moreTests", "More Tests")}</span></button>}
                  </div>)}
              </Section>
            </div>

            <div className="grid gap-5 grid-cols-1 @min-[1300px]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,4fr)]">
              {d.team.length > 0 && <Section id="team" icon={<FlaskConical size={22} />} title={t("dd.team", "Our Expert Team")} right={d.team.length > 4 ? <button type="button" onClick={() => setAllTeam(!allTeam)} className="text-[12.5px] font-bold text-blue-700 flex items-center gap-1">{allTeam ? t("dd.less", "Show less") : t("dd.allDocs", "View All Doctors")}<ChevronRight size={13} /></button> : undefined}>
                <div className="grid grid-cols-2 gap-3">{d.team.slice(0, allTeam ? 12 : 4).map((m) => <div key={m.id} className="text-center"><span className="mx-auto h-16 w-16 rounded-full bg-gradient-to-b from-sky-100 to-blue-200 text-blue-700 font-black text-2xl flex items-center justify-center overflow-hidden">{m.photo ? <img src={m.photo} alt={m.name} className="h-full w-full object-cover" loading="lazy" /> : m.name.replace(/^(dr\.?|prof\.?)\s*/i, "").charAt(0).toUpperCase()}</span><b className="mt-1.5 block text-[13.5px] text-slate-900 leading-tight">{m.name}</b><span className="block text-[12px] text-slate-500 leading-tight">{m.designation || m.degree}</span></div>)}</div>
              </Section>}
              <Section id="facilities" icon={<Building2 size={22} />} title={t("dd.fac", "Our Facilities")} right={d.gallery.length > 0 ? <button type="button" onClick={() => jump("gallery")} className="text-[12.5px] font-bold text-blue-700 flex items-center gap-1">{t("dd.viewAll", "View All")}<ChevronRight size={13} /></button> : undefined} className={d.team.length ? "" : "@min-[1300px]:col-span-2"}>
                {d.gallery.length >= 2 ? <div className="grid grid-cols-2 gap-2">{d.gallery.slice(0, 4).map((g, i) => <button key={g.url + i} type="button" onClick={() => setLb(i)} className="relative h-[92px] rounded-xl overflow-hidden"><img src={g.url} alt="" className="h-full w-full object-cover" loading="lazy" />{g.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent text-white text-[11.5px] font-bold px-2 pb-1 pt-4 text-start">{g.caption}</span>}</button>)}</div> : (
                  <ul className="grid grid-cols-1 @min-[700px]:grid-cols-2 @min-[1300px]:grid-cols-1 gap-2.5">{[
                    d.homeCollection ? [HomeIcon, t("dd.f1", "Home sample collection")] : null, [CalendarCheck, t("dd.f2", "Online test booking")], [FileText, t("dd.f3", "Digital reports in patient portal")],
                    d.branches.length > 1 ? [Building2, `${d.branches.length} ${t("dd.f4", "branches")}`] : null, hrs ? [Clock, `${t("dd.f5", "Open")} ${hrs}`] : null,
                    ...d.certs.slice(0, 3).map((c) => [Award, c]),
                  ].filter(Boolean).map((r) => { const [I, l] = r as [LucideIcon, string]; return <li key={l} className="flex items-center gap-3 rounded-xl bg-sky-50/70 border border-blue-100 px-3.5 py-3 text-[14px] font-semibold text-slate-800"><I size={20} className="text-blue-600 shrink-0" />{l}</li>; })}</ul>)}
              </Section>
              <section className={`${panel} p-5 scroll-mt-[150px]`}>
                <div className="flex items-center justify-between mb-3"><h2 className="text-[18px] font-black text-blue-950">{t("dd.findUs", "Find Us on Map")}</h2><a href={viewUrl} target="_blank" rel="noopener noreferrer" className="text-[12.5px] font-bold text-blue-700">{t("dd.bigMap", "View Larger Map")} →</a></div>
                <div className="relative h-[170px] rounded-xl overflow-hidden bg-sky-50 border border-blue-100"><iframe title="Map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={embed(15)} className="absolute inset-0 h-full w-full border-0" /><a href={dirUrl} target="_blank" rel="noopener noreferrer" aria-label="Directions" className="absolute bottom-2 end-2 h-8 px-3 rounded-full bg-white shadow text-blue-700 text-[12px] font-bold flex items-center gap-1.5"><Navigation size={13} />{t("dd.dir", "Get Direction")}</a></div>
              </section>
            </div>

            {/* tests & packages */}
            <Section id="tests" icon={<Package size={22} />} title={t("dd.testsTitle", "Tests & Packages")} right={<span className="text-[13px] text-slate-500">{d.testTotal} {t("dg.testsShort", "tests")}</span>}>
              {d.packages.length > 0 && <div className="mb-5">
                <h3 className="text-[15px] font-extrabold text-slate-900 mb-2.5">{t("dd.packages", "Health Packages")}</h3>
                <div className="grid gap-3 grid-cols-1 @min-[800px]:grid-cols-2 @min-[1500px]:grid-cols-3">
                  {d.packages.map((p) => { const on = selP.includes(p.id); return (
                    <div key={p.id} className={`rounded-2xl border p-4 flex flex-col ${on ? "border-blue-500 bg-blue-50/60 shadow-md" : "border-slate-200 bg-white"}`}>
                      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><b className="block text-[15.5px] text-slate-900">{p.name}</b>{p.description && <span className="block text-[12.5px] text-slate-500 line-clamp-2">{p.description}</span>}</div>
                        <div className="text-end shrink-0"><b className="block text-[19px] text-blue-700">{money(p.price)}</b>{p.worth > p.price && <span className="text-[11.5px] text-slate-400 line-through">{money(p.worth)}</span>}</div></div>
                      <p className="mt-2 text-[12.5px] text-slate-600 line-clamp-2">{p.items.join(", ")}</p>
                      <button type="button" onClick={() => tog(selP, setSelP, p.id)} className={`mt-3 h-10 rounded-full text-[13.5px] font-bold flex items-center justify-center gap-1.5 ${on ? "bg-emerald-100 text-emerald-700" : "bg-gradient-to-r from-blue-700 to-blue-500 text-white"}`}>{on ? <><Check size={15} />{t("dd.selected", "Selected")}</> : <><Plus size={15} />{t("dd.selPkg", "Select package")}</>}</button>
                    </div>); })}
                </div></div>}
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="flex items-center gap-2 h-11 px-4 rounded-full border border-slate-200 bg-white flex-1 min-w-[220px]"><Search size={17} className="text-slate-400" /><input value={q} onChange={(e) => { setQ(e.target.value); setShown(18); }} placeholder={t("dd.findTest", "Search test name or code...")} className="w-full bg-transparent text-[14px] outline-none" /></label>
                <div className="flex gap-1.5 flex-wrap">{[["", t("dd.allCats", "All")] as [string, string], ...d.cats.slice(0, 8).map((c) => [c.name, c.name] as [string, string])].map(([v, l]) => <button key={v || "all"} type="button" onClick={() => { setCat(v); setShown(18); }} className={`h-10 px-4 rounded-full text-[13px] font-bold border ${cat === v ? "bg-blue-700 border-blue-700 text-white" : "bg-white border-slate-200 text-slate-700"}`}>{l}</button>)}</div>
              </div>
              <div className="mt-3 rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                {list.slice(0, shown).map((x) => { const on = selT.includes(x.id); const inPkg = covered.has(x.id); return (
                  <button key={x.id} type="button" onClick={() => tog(selT, setSelT, x.id)} className="w-full flex items-center justify-between gap-3 px-4 py-3 text-start hover:bg-sky-50/60">
                    <span className="min-w-0"><b className="block text-[14.5px] text-slate-900 truncate">{x.name}</b><span className="text-[12px] text-slate-500">{[x.cat, x.sample, x.fasting ? t("dd.fasting", "Fasting required") : "", x.hours ? `${t("dd.report", "Report")} ${x.hours}h` : "", inPkg ? t("dd.inPkg", "In selected package") : ""].filter(Boolean).join(" · ")}</span></span>
                    <span className="flex items-center gap-3 shrink-0"><b className="text-[15px] text-blue-700">{money(x.price)}</b><span className={`h-8 w-8 rounded-full flex items-center justify-center ${on || inPkg ? "bg-emerald-500 text-white" : "bg-blue-50 text-blue-600"}`}>{on || inPkg ? <Check size={16} /> : <Plus size={16} />}</span></span>
                  </button>); })}
                {list.length === 0 && <div className="p-6 text-center text-sm text-slate-500">{t("dd.noTest", "No test found")}</div>}
              </div>
              {list.length > shown && <button type="button" onClick={() => setShown(shown + 30)} className="mt-3 mx-auto h-11 px-6 rounded-full border border-blue-200 text-blue-700 font-bold text-[14px] flex items-center gap-2">{t("dd.showMore", "Show more tests")} ({list.length - shown})<ChevronDown size={16} /></button>}
              {d.testTotal > d.tests.length && <p className="mt-3 text-center text-[12.5px] text-slate-500">{t("dd.partial", "Showing the first")} {d.tests.length} {t("dd.partial2", "tests. Call the center for the full list.")}</p>}
            </Section>

            {/* reviews */}
            <Section id="reviews" icon={<MessageSquare size={22} />} title={t("dd.reviews", "Patient Reviews")}>
              <div className="grid gap-6 grid-cols-1 @min-[900px]:grid-cols-[220px_minmax(0,1fr)]">
                <div className="rounded-2xl bg-sky-50/70 border border-blue-100 p-5 text-center"><b className="text-[44px] leading-none text-slate-900">{d.reviews > 0 ? d.rating.toFixed(1) : "–"}</b><div className="mt-2 flex justify-center"><Stars v={d.rating} /></div><p className="mt-1 text-[13px] text-slate-600">{d.reviews.toLocaleString("en")} {t("hp.reviews", "reviews")}</p>
                  <div className="mt-3 space-y-1.5">{[5, 4, 3, 2, 1].map((n) => { const c = d.dist[n - 1]; const pct = d.reviews ? Math.round((c / d.reviews) * 100) : 0; return <div key={n} className="flex items-center gap-2 text-[12px]"><span className="w-3 text-slate-600">{n}</span><span className="h-2 flex-1 rounded-full bg-white overflow-hidden"><span className="block h-full bg-amber-400" style={{ width: pct + "%" }} /></span><span className="w-6 text-end text-slate-500">{c}</span></div>; })}</div></div>
                <div className="min-w-0 space-y-3">
                  {latest.length === 0 && <p className="text-sm text-slate-500">{t("dd.noRev", "No reviews yet. Be the first to review this center.")}</p>}
                  {latest.map((r) => <div key={r.id} className="rounded-2xl border border-slate-100 p-4"><div className="flex items-center gap-3"><span className="h-10 w-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden">{r.avatar ? <img src={r.avatar} alt="" className="h-full w-full object-cover" /> : r.name.charAt(0).toUpperCase()}</span><div className="min-w-0"><b className="block text-[14px] text-slate-900 truncate">{r.name}</b><span className="text-[12px] text-slate-500">{new Date(r.createdAt).toLocaleDateString("en-GB")}</span></div><span className="ms-auto"><Stars v={r.rating} size={15} /></span></div>{r.comment && <p className="mt-2 text-[14px] text-slate-700 whitespace-pre-line">{r.comment}</p>}</div>)}
                  <div className="rounded-2xl border border-blue-100 bg-sky-50/50 p-4">
                    {user?.role === "CUSTOMER" ? (<>
                      <b className="text-[14.5px] text-slate-900">{t("dd.write", "Write a review")}</b>
                      <div className="mt-2 flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setRv(n)} aria-label={`${n} star`}><Star size={26} className={n <= rv ? "text-amber-400 fill-amber-400" : "text-slate-300"} /></button>)}</div>
                      <textarea value={rc} onChange={(e) => setRc(e.target.value)} rows={3} maxLength={600} placeholder={t("dd.rvPh", "Share your experience (optional)")} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <div className="mt-2 flex items-center gap-3"><button type="button" onClick={sendReview} disabled={rb} className="h-10 px-5 rounded-full bg-blue-600 text-white font-bold text-[14px] inline-flex items-center gap-2 disabled:opacity-60">{rb ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}{t("dd.submit", "Submit review")}</button>{rm && <span className="text-[13px] text-slate-600">{rm}</span>}</div>
                    </>) : <p className="text-[14px] text-slate-600">{user ? t("dd.onlyPt", "Only patient accounts can write reviews.") : <><Link href="/login" className="font-bold text-blue-700 underline">{t("nav.login", "Login")}</Link> {t("dd.toReview", "to write a review.")}</>}</p>}
                  </div>
                </div>
              </div>
            </Section>

            {d.gallery.length > 0 && <Section id="gallery" icon={<ImageIcon size={22} />} title={t("dd.gallery", "Photo Gallery")}>
              <div className="grid grid-cols-2 @min-[700px]:grid-cols-4 gap-3">{d.gallery.map((g, i) => <button key={g.url + i} type="button" onClick={() => setLb(i)} className="relative h-[130px] rounded-2xl overflow-hidden group"><img src={g.url} alt={g.caption} className="h-full w-full object-cover group-hover:scale-105 transition" loading="lazy" />{g.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent text-white text-[12px] font-bold px-2.5 pb-1.5 pt-5 text-start">{g.caption}</span>}</button>)}</div>
            </Section>}

            <Section id="contact" icon={<MapPin size={22} />} title={t("dd.contact", "Location & Contact")}>
              <div className="grid gap-5 grid-cols-1 @min-[900px]:grid-cols-2">
                <ul className="space-y-3 text-[14.5px] text-slate-700">
                  <li className="flex gap-3"><MapPin size={19} className="text-blue-600 shrink-0 mt-0.5" /><span>{addr}</span></li>
                  {phone && <li className="flex gap-3"><Phone size={19} className="text-blue-600 shrink-0" /><a href={`tel:${phone}`} className="font-semibold">{phone}</a></li>}
                  {d.email && <li className="flex gap-3"><Mail size={19} className="text-blue-600 shrink-0" /><a href={`mailto:${d.email}`}>{d.email}</a></li>}
                  {d.website && <li className="flex gap-3"><Globe size={19} className="text-blue-600 shrink-0" /><a href={/^https?:/i.test(d.website) ? d.website : "https://" + d.website} target="_blank" rel="noopener noreferrer" className="truncate">{d.website}</a></li>}
                  {hrs && <li className="flex gap-3"><Clock size={19} className="text-blue-600 shrink-0" /><span>{hrs} · <b className={d.isOpen ? "text-emerald-700" : "text-rose-600"}>{d.isOpen ? t("dg.openNow", "Open Now") : t("dg.closed", "Closed")}</b></span></li>}
                </ul>
                <div className="@min-[900px]:col-span-2">
                  <div className="relative h-[280px] rounded-2xl overflow-hidden border border-blue-100 bg-sky-50"><iframe title="Location map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={embed(16)} className="absolute inset-0 h-full w-full border-0" /></div>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <a href={dirUrl} target="_blank" rel="noopener noreferrer" className="h-11 px-5 rounded-full bg-blue-600 text-white font-bold text-[14px] flex items-center gap-2"><Navigation size={16} />{t("dd.dir", "Get Direction")}</a>
                    <a href={viewUrl} target="_blank" rel="noopener noreferrer" className="h-11 px-5 rounded-full border border-blue-200 text-blue-700 font-bold text-[14px] flex items-center gap-2"><ExternalLink size={16} />{t("dd.openMaps", "Open in Google Maps")}</a>
                    <button type="button" onClick={copyAddr} className="h-11 px-5 rounded-full border border-slate-200 text-slate-700 font-bold text-[14px] flex items-center gap-2">{copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}{copied ? t("dd.copied", "Copied") : t("dd.copyAddr", "Copy address")}</button>
                  </div>
                  {!hasPin && <p className="mt-2 text-[12px] text-slate-500">{t("dd.approxMap", "Map is placed by the address text; the center has not set an exact pin yet.")}</p>}
                </div>
                {d.branches.length > 0 && <div><b className="text-[14.5px] text-slate-900">{t("dd.branches", "Branches")}</b><div className="mt-2 space-y-2">{d.branches.map((b) => <div key={b.id} className="rounded-xl border border-slate-100 bg-sky-50/40 px-3.5 py-2.5 text-[13.5px]"><b className="text-slate-900">{b.name}{b.isMain ? ` · ${t("dd.main", "Main")}` : ""}</b><span className="block text-slate-600">{[b.address, b.city].filter(Boolean).filter((x, i, a) => a.findIndex((y) => String(y).toLowerCase() === String(x).toLowerCase()) === i).join(", ")}</span>{b.phone && <a href={`tel:${b.phone}`} className="text-blue-700 font-semibold me-3">{b.phone}</a>}<a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([b.name, b.address, b.city].filter(Boolean).join(" "))}`} target="_blank" rel="noopener noreferrer" className="text-blue-700 font-semibold">{t("dd.dir", "Get Direction")}</a></div>)}</div></div>}
              </div>
            </Section>

            {d.faqs.length > 0 && <Section id="faq" icon={<HelpCircle size={22} />} title="FAQ">
              <div className="space-y-2.5">{d.faqs.map((x, i) => <details key={i} className="group rounded-2xl border border-slate-100 bg-white open:bg-sky-50/50"><summary className="cursor-pointer list-none px-4 py-3.5 flex items-center justify-between gap-3 text-[14.5px] font-bold text-slate-900">{x.q}<ChevronDown size={18} className="text-blue-600 transition group-open:rotate-180 shrink-0" /></summary><p className="px-4 pb-4 text-[14px] text-slate-700 whitespace-pre-line">{x.a}</p></details>)}</div>
            </Section>}

            {d.similar.length > 0 && <section>
              <h2 className="text-[19px] font-black text-blue-950 mb-3">{t("dd.more", "More centers in")} {d.city}</h2>
              <div className="grid gap-3 grid-cols-1 @min-[800px]:grid-cols-3">{d.similar.map((c) => <Link key={c.id} href={`/diagnostics/${c.id}`} className={`${panel} p-4 hover:shadow-lg transition`}><b className="flex items-center gap-1.5 text-[15.5px] text-blue-950"><span className="truncate">{c.name}</span><BadgeCheck size={16} className="text-blue-600 shrink-0" /></b><span className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-600"><Star size={14} className="text-amber-400 fill-amber-400" />{c.reviews > 0 ? `${c.rating.toFixed(1)} (${c.reviews})` : t("hp.noReviews", "No reviews yet")}</span><span className="mt-1 block text-[12.5px] text-slate-500 truncate">{c.address}</span></Link>)}</div>
            </section>}
          </div>

          {/* ---------- booking rail ---------- */}
          <aside className="@min-[1100px]:sticky @min-[1100px]:top-[92px] space-y-4">
            <section id="book" className="rounded-[26px] overflow-hidden shadow-[0_16px_40px_rgba(30,64,175,0.25)] scroll-mt-[100px]">
              <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white px-5 py-4 flex items-center gap-3"><span className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center"><CalendarCheck size={24} /></span><div className="leading-tight"><b className="block text-[19px]">{t("dd.bookTitle", "Book a Test Online")}</b><span className="text-[13px] text-blue-100">{t("dd.bookSub", "Select your test and book now")}</span></div></div>
              <div className="bg-white p-4 space-y-2.5">
                {d.cats.length > 0 && <label className="relative flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><FlaskConical size={18} className="text-blue-700" /><span className="flex-1 truncate text-[14px] text-slate-800">{cat || t("dd.selCat", "Select Test Category")}</span><ChevronDown size={16} />
                  <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("dd.selCat", "Select Test Category")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"><option value="">{t("dd.allCats", "All")}</option>{d.cats.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</select></label>}
                <label className="relative flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><TestTube size={18} className="text-blue-700" /><span className="flex-1 truncate text-[14px] text-slate-800">{lines.length ? `${lines.length} ${t("dd.selN", "selected")}` : t("dd.selTest", "Select Test")}</span><ChevronDown size={16} />
                  <select value="" onChange={(e) => { const v = e.target.value; if (v && !selT.includes(v)) setSelT([...selT, v]); }} aria-label={t("dd.selTest", "Select Test")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"><option value="">{t("dd.addTest", "Add a test")}</option>{catTests.slice(0, 300).map((x) => <option key={x.id} value={x.id}>{x.name} — {money(x.price)}</option>)}</select></label>
                {lines.length > 0 && <div className="rounded-xl bg-sky-50/70 border border-blue-100 p-2.5 space-y-1.5">
                  {lines.map((l) => <div key={l.key} className="flex items-center gap-2 text-[13px]"><span className="flex-1 truncate text-slate-800">{l.name}</span><b className="text-slate-900">{money(l.price)}</b><button type="button" onClick={() => (l.kind === "p" ? tog(selP, setSelP, l.id) : tog(selT, setSelT, l.id))} aria-label="Remove" className="h-6 w-6 rounded-full bg-white text-slate-500 flex items-center justify-center"><X size={13} /></button></div>)}
                  <div className="flex justify-between border-t border-blue-100 pt-1.5 text-[14px] font-extrabold"><span>{t("dd.total", "Total")}</span><span className="text-blue-700">{money(total)}</span></div></div>}
                <label className="flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><CalendarCheck size={18} className="text-blue-700" /><input type="date" value={date} min={dhakaToday()} max={dhakaToday(30)} onChange={(e) => setDate(e.target.value)} aria-label={t("dd.selDate", "Select Date")} className="flex-1 bg-transparent text-[14px] text-slate-800 outline-none [color-scheme:light]" /></label>
                <label className="relative flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><Clock size={18} className="text-blue-700" /><span className="flex-1 truncate text-[14px] text-slate-800">{SLOTS.find(([v]) => v === slot)?.[1] === "Any time" ? t("dd.selTime", "Select Time") : SLOTS.find(([v]) => v === slot)?.[1]}</span><ChevronDown size={16} />
                  <select value={slot} onChange={(e) => setSlot(e.target.value)} aria-label={t("dd.selTime", "Select Time")} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer">{SLOTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                {msg && !modal && <p role="alert" className="text-[13px] font-semibold text-rose-600">{msg}</p>}
                <button type="button" onClick={openBook} className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25">{t("dd.bookBtn", "Book Appointment")}<ChevronRight size={18} /></button>
                {phone && <><p className="text-center text-[12.5px] text-slate-500">{t("dd.or", "or")}</p>
                  <a href={`tel:${phone}`} className="w-full min-h-12 rounded-xl border-[1.5px] border-blue-600 text-blue-700 font-bold text-[14.5px] flex flex-col items-center justify-center py-1.5 leading-tight"><span className="flex items-center gap-2"><Phone size={16} className="fill-blue-600" />{t("dd.callNow", "Call Now")}</span><span className="font-extrabold">{phone}</span></a></>}
                <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-slate-600 font-semibold"><ShieldCheck size={15} className="text-emerald-600" />{t("dd.secure", "100% Secure & Confidential")}</p>
              </div>
            </section>

            <section className={`${panel} p-5 relative overflow-hidden`}>
              <h3 className="text-[19px] font-black text-blue-950">{t("dd.why", "Why Book Here?")}</h3>
              <ul className="mt-3 space-y-2.5 max-w-[220px]">{[t("dd.w1", "Approved by Tshastho"), t("dd.w2", "Transparent test prices"), t("dd.w3", "Pick your date and time"), t("dd.w4", "Digital reports"), ...(d.homeCollection ? [t("dd.w5", "Home sample collection")] : [])].map((x) => <li key={x} className="flex items-center gap-2.5 text-[13.5px] text-slate-700"><span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><Check size={13} strokeWidth={3.5} /></span>{x}</li>)}</ul>
              <ShieldCheck size={92} className="absolute bottom-3 end-3 text-emerald-500/90" strokeWidth={1.4} />
            </section>
          </aside>
        </div>

        <section className="mt-8 mb-10 rounded-[26px] bg-white/85 border border-white shadow-sm px-6 py-5 grid grid-cols-2 @min-[1000px]:grid-cols-4 gap-5 @min-[1000px]:divide-x divide-slate-200">
          {([[ShieldCheck, t("dd.b1a", "100% Verified"), t("dd.b1b", "Diagnostic Center")], [Package, `${d.testTotal.toLocaleString("en")} ${t("dd.b2a", "Tests")}`, d.packages.length ? `& ${d.packages.length} ${t("dd.b2b", "Packages")}` : t("dd.b2c", "available to book")], [FileText, t("dd.b3a", "Digital Reports"), t("dd.b3b", "In your patient portal")], [Phone, t("dd.b4a", "Customer Support"), phone || t("dd.b4b", "Always with you")]] as [LucideIcon, string, string][]).map(([I, a, b]) => <div key={a} className="flex items-center gap-3.5 px-4"><I size={34} className="text-blue-700 shrink-0" /><span className="leading-tight min-w-0"><b className="block text-[15px] text-slate-900">{a}</b><span className="text-[13px] text-slate-600 truncate block">{b}</span></span></div>)}
        </section>
      </div>

    </div>
    </DesktopScale>
    </div>
      <div className="min-[900px]:hidden min-h-screen overflow-x-hidden" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)", paddingBottom: hasNav ? 150 : 92 }}>
        <header className="sticky top-0 z-50 h-14 bg-white/95 backdrop-blur border-b border-slate-100 flex items-center gap-2 px-3">
          <button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/diagnostics"); }} aria-label={t("common.back", "Back")} className="h-10 w-10 rounded-full bg-sky-50 text-blue-700 flex items-center justify-center active:scale-95"><ChevronLeft size={22} /></button>
          <h1 className="flex-1 min-w-0 text-center text-[16px] font-extrabold text-blue-950 truncate">{t("dd.mTitle", "Diagnostic Details")}</h1>
          <button type="button" onClick={share} aria-label={t("dd.share", "Share")} className="h-10 w-10 rounded-full bg-sky-50 text-blue-700 flex items-center justify-center active:scale-95">{copied ? <Check size={19} className="text-emerald-600" /> : <Share2 size={19} />}</button>
        </header>

        <div className="relative h-[216px] bg-gradient-to-b from-sky-200 to-sky-50 overflow-hidden">
          {d.cover ? <img src={d.cover} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Art src="/images/diag/building.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<CenterArt className="absolute inset-0 h-full w-full" />} />}
          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />
          <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 h-8 ps-2 pe-3.5 rounded-full bg-emerald-600 text-white text-[12.5px] font-extrabold shadow"><Check size={15} strokeWidth={3.5} />{t("dd.verifiedCenter", "Verified Center")}</span>
          {d.gallery.length > 0 && <button type="button" onClick={() => setLb(0)} className="absolute bottom-6 start-3 h-9 px-3.5 rounded-full bg-black/55 text-white text-[12.5px] font-bold flex items-center gap-2 backdrop-blur"><Camera size={15} />{d.gallery.length} {t("dd.photos", "Photos")}</button>}
          {d.gallery.length > 0 && <button type="button" onClick={() => setLb(0)} className="absolute bottom-6 end-3 h-9 px-3.5 rounded-full bg-white/90 text-blue-700 text-[12.5px] font-extrabold flex items-center gap-1.5">{t("dd.viewGal", "View Gallery")}<ChevronRight size={14} /></button>}
        </div>

        <section className={`${panel} relative -mt-4 mx-3 p-4`}>
          <h2 className="flex items-start gap-2 text-[22px] leading-tight font-black text-blue-950"><span className="min-w-0 break-words">{d.name}</span><BadgeCheck size={22} className="text-blue-600 shrink-0 mt-0.5" /></h2>
          <p className="mt-2 flex items-center flex-wrap gap-x-2 gap-y-1.5">
            {d.reviews > 0 ? <><Stars v={d.rating} size={16} /><b className="text-[17px] text-slate-900">{d.rating.toFixed(1)}</b><span className="text-[13px] text-slate-600">({kfmt(d.reviews)} {t("hp.reviews", "reviews")})</span></> : <span className="text-[13px] text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}
            {top && <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-emerald-100 text-emerald-700 text-[11.5px] font-extrabold">{top === "Top Rated" ? <Trophy size={12} /> : top === "Popular" ? <Flame size={12} /> : <ShieldCheck size={12} />}{top}</span>}
          </p>
          <p className="mt-2 flex items-start gap-2 text-[13.5px] text-slate-700 leading-snug"><MapPin size={16} className="text-blue-600 shrink-0 mt-0.5" /><span>{addr}</span></p>
          <a href={dirUrl} target="_blank" rel="noopener noreferrer" className="mt-2.5 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-sky-50 border border-blue-100 text-blue-700 text-[12.5px] font-bold"><Navigation size={14} />{t("dd.dir", "Get Direction")}</a>
          {mTiles.length > 0 && <div className={`mt-3.5 grid gap-2 ${mTiles.length >= 4 ? "grid-cols-4" : mTiles.length === 3 ? "grid-cols-3" : mTiles.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
            {mTiles.map(([I, v, l, c]) => <div key={l} className="rounded-2xl bg-sky-50/80 border border-blue-100 px-1 py-2.5 flex flex-col items-center text-center"><I size={21} className={c || "text-blue-600"} /><b className="mt-1 text-[14px] leading-none text-slate-900">{v}</b><span className="mt-1 text-[10.5px] leading-tight text-slate-600">{l}</span></div>)}
          </div>}
          {(d.certs.length > 0 || d.international) && <div className="mt-3 flex flex-wrap gap-1.5">{d.international && <span className="h-7 px-3 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11.5px] font-bold flex items-center gap-1"><Globe size={13} />{t("dd.intl", "International Standard")}</span>}{d.certs.map((c) => <span key={c} className="h-7 px-3 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11.5px] font-bold flex items-center gap-1"><Award size={13} />{c}</span>)}</div>}
        </section>

        <div className="sticky top-14 z-40 mt-3 px-3 py-1.5 bg-gradient-to-b from-[#e6f0ff] to-transparent">
          <div role="tablist" className="rounded-full bg-white/95 backdrop-blur border border-blue-100 shadow-[0_6px_18px_rgba(30,64,175,0.10)] p-1 flex gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map(([id, l, I]) => <button key={id} id={"mt-" + id} role="tab" aria-selected={tab === id} onClick={() => jump(id)} className={`shrink-0 h-10 px-3.5 rounded-full flex items-center gap-1.5 text-[13px] font-bold ${tab === id ? "bg-gradient-to-r from-blue-700 to-blue-500 text-white shadow-md shadow-blue-600/30" : "text-slate-700"}`}><I size={15} className={tab === id ? "" : "text-blue-600"} />{l}</button>)}
          </div>
        </div>

        <div className="px-3 mt-1 space-y-3.5">
          <MS id="overview" icon={<Building2 size={20} />} title={t("dd.about", "About Our Diagnostic Center")}>
            <p className={`text-[14px] leading-relaxed text-slate-700 whitespace-pre-line ${more ? "" : "line-clamp-4"}`}>{about}</p>
            {about.length > 150 && <button type="button" onClick={() => setMore(!more)} className="mt-2 h-9 px-4 rounded-full border border-blue-200 text-blue-700 text-[13px] font-bold inline-flex items-center gap-1.5">{more ? t("dd.less", "Show less") : t("dd.readMore", "Read More")}<ChevronDown size={15} className={more ? "rotate-180" : ""} /></button>}
            {chips.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{chips.map((c) => <span key={c} className="h-7 px-3 rounded-full bg-white border border-blue-100 shadow-sm text-blue-800 text-[11.5px] font-bold flex items-center gap-1"><Check size={12} className="text-blue-600" />{c}</span>)}</div>}
            {d.tourVideoUrl && <a href={d.tourVideoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 h-11 rounded-2xl bg-blue-50 text-blue-700 font-bold text-[14px] flex items-center justify-center gap-2"><Play size={16} className="fill-blue-600" />{t("dd.tour", "Watch Center Tour")}</a>}
          </MS>

          <section id="m-book" className="rounded-[24px] overflow-hidden shadow-[0_14px_36px_rgba(30,64,175,0.25)] scroll-mt-[130px]">
            <div className="relative overflow-hidden bg-gradient-to-r from-blue-800 to-blue-600 text-white px-4 py-4">
              <div className="absolute inset-y-0 end-0 w-[45%] opacity-60" style={{ WebkitMaskImage: "linear-gradient(to right,transparent,#000 50%)", maskImage: "linear-gradient(to right,transparent,#000 50%)" }}><Art src="/images/diag/banner.webp" className="h-full w-full object-cover object-right" fallback={<span />} /></div>
              <div className="relative flex items-center gap-3"><span className="h-11 w-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0"><CalendarCheck size={24} /></span><div className="leading-tight"><b className="block text-[18px]">{t("dd.bookTitle", "Book a Test Online")}</b><span className="text-[12.5px] text-blue-100">{t("dd.bookSub", "Select your test and book now")}</span></div></div>
            </div>
            <div className="bg-white p-3.5 space-y-2.5">
              {d.cats.length > 0 && <label className="relative flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><FlaskConical size={18} className="text-blue-700" /><span className="flex-1 truncate text-[14px] text-slate-800">{cat || t("dd.selCat", "Select Test Category")}</span><ChevronDown size={16} />
                <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={t("dd.selCat", "Select Test Category")} className="absolute inset-0 w-full h-full opacity-0"><option value="">{t("dd.allCats", "All")}</option>{d.cats.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}</select></label>}
              <label className="relative flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><TestTube size={18} className="text-blue-700" /><span className="flex-1 truncate text-[14px] text-slate-800">{lines.length ? `${lines.length} ${t("dd.selN", "selected")}` : t("dd.selTest", "Select Test")}</span><ChevronDown size={16} />
                <select value="" onChange={(e) => { const v = e.target.value; if (v && !selT.includes(v)) setSelT([...selT, v]); }} aria-label={t("dd.selTest", "Select Test")} className="absolute inset-0 w-full h-full opacity-0"><option value="">{t("dd.addTest", "Add a test")}</option>{catTests.slice(0, 300).map((x) => <option key={x.id} value={x.id}>{x.name} — {money(x.price)}</option>)}</select></label>
              {lines.length > 0 && <div className="rounded-xl bg-sky-50/70 border border-blue-100 p-2.5 space-y-1.5">
                {lines.map((l) => <div key={l.key} className="flex items-center gap-2 text-[13px]"><span className="flex-1 truncate text-slate-800">{l.name}</span><b className="text-slate-900">{money(l.price)}</b><button type="button" onClick={() => (l.kind === "p" ? tog(selP, setSelP, l.id) : tog(selT, setSelT, l.id))} aria-label="Remove" className="h-7 w-7 rounded-full bg-white text-slate-500 flex items-center justify-center"><X size={14} /></button></div>)}
                <div className="flex justify-between border-t border-blue-100 pt-1.5 text-[14px] font-extrabold"><span>{t("dd.total", "Total")}</span><span className="text-blue-700">{money(total)}</span></div></div>}
              <label className="flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><CalendarCheck size={18} className="text-blue-700" /><input type="date" value={date} min={dhakaToday()} max={dhakaToday(30)} onChange={(e) => setDate(e.target.value)} aria-label={t("dd.selDate", "Select Date")} className="flex-1 min-w-0 bg-transparent text-[14px] text-slate-800 outline-none [color-scheme:light]" /></label>
              <label className="relative flex items-center gap-3 h-12 px-3.5 rounded-xl border border-slate-200 bg-white"><Clock size={18} className="text-blue-700" /><span className="flex-1 truncate text-[14px] text-slate-800">{slot ? SLOTS.find(([v]) => v === slot)?.[1] : t("dd.selTime", "Select Time")}</span><ChevronDown size={16} />
                <select value={slot} onChange={(e) => setSlot(e.target.value)} aria-label={t("dd.selTime", "Select Time")} className="absolute inset-0 w-full h-full opacity-0">{SLOTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              {msg && !modal && <p role="alert" className="text-[13px] font-semibold text-rose-600">{msg}</p>}
              <button type="button" onClick={openBook} className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 active:scale-[.98]">{t("dd.bookBtn", "Book Appointment")}<ChevronRight size={18} /></button>
              <p className="flex items-center justify-center gap-1.5 text-[12px] text-slate-600 font-semibold"><ShieldCheck size={14} className="text-emerald-600" />{t("dd.secure", "100% Secure & Confidential")}</p>
            </div>
          </section>

          <MS id="services" icon={<FlaskConical size={20} />} title={t("dd.services", "Our Diagnostic Services")}>
            {d.cats.length === 0 ? <p className="text-sm text-slate-500">{t("dd.noSvc", "No tests listed yet.")}</p> : (
              <div className="grid grid-cols-3 gap-2">
                {d.cats.slice(0, d.cats.length > 6 ? 5 : 6).map((c, i) => { const I = catIcon(c.name); return (
                  <button key={c.name} type="button" onClick={() => { setCat(c.name); setQ(""); jump("tests"); }} className="rounded-xl border border-blue-100 bg-gradient-to-b from-white to-sky-50 min-h-[88px] px-1 py-2.5 flex flex-col items-center justify-center gap-1 active:scale-95">
                    <I size={26} className={TINT[i % TINT.length]} /><span className="text-[12px] font-semibold text-slate-800 leading-tight text-center line-clamp-2">{c.name}</span><span className="text-[10.5px] text-slate-500">{c.count} {t("dg.testsShort", "tests")}</span></button>); })}
                {d.cats.length > 6 && <button type="button" onClick={() => { setCat(""); jump("tests"); }} className="rounded-xl border border-blue-100 bg-gradient-to-b from-white to-sky-50 min-h-[88px] flex flex-col items-center justify-center gap-1"><span className="text-blue-600 text-xl font-black leading-none">+{d.cats.length - 5}</span><span className="text-[12px] font-semibold text-slate-800">{t("dd.moreTests", "More Tests")}</span></button>}
              </div>)}
          </MS>

          <MS id="tests" icon={<Package size={20} />} title={t("dd.testsTitle", "Tests & Packages")} right={<span className="text-[12px] text-slate-500">{d.testTotal} {t("dg.testsShort", "tests")}</span>}>
            {d.packages.length > 0 && <div className="mb-4">
              <h3 className="text-[14px] font-extrabold text-slate-900 mb-2">{t("dd.packages", "Health Packages")}</h3>
              <div className="flex gap-3 overflow-x-auto snap-x -mx-1 px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {d.packages.map((p) => { const on = selP.includes(p.id); return (
                  <div key={p.id} className={`snap-start shrink-0 w-[250px] rounded-2xl border p-3.5 flex flex-col ${on ? "border-blue-500 bg-blue-50/60 shadow-md" : "border-slate-200 bg-white"}`}>
                    <div className="flex items-start justify-between gap-2"><b className="text-[14.5px] text-slate-900 leading-tight">{p.name}</b><div className="text-end shrink-0"><b className="block text-[16px] text-blue-700">{money(p.price)}</b>{p.worth > p.price && <span className="text-[11px] text-slate-400 line-through">{money(p.worth)}</span>}</div></div>
                    <p className="mt-1.5 text-[12px] text-slate-600 line-clamp-2 flex-1">{p.items.join(", ")}</p>
                    <button type="button" onClick={() => tog(selP, setSelP, p.id)} className={`mt-2.5 h-10 rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 ${on ? "bg-emerald-100 text-emerald-700" : "bg-gradient-to-r from-blue-700 to-blue-500 text-white"}`}>{on ? <><Check size={15} />{t("dd.selected", "Selected")}</> : <><Plus size={15} />{t("dd.selPkg", "Select package")}</>}</button>
                  </div>); })}
              </div></div>}
            <label className="flex items-center gap-2 h-11 px-4 rounded-full border border-slate-200 bg-white"><Search size={17} className="text-slate-400" /><input value={q} onChange={(e) => { setQ(e.target.value); setShown(18); }} placeholder={t("dd.findTest", "Search test name or code...")} className="w-full bg-transparent text-[14px] outline-none" /></label>
            <div className="mt-2.5 flex gap-1.5 overflow-x-auto -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{[["", t("dd.allCats", "All")] as [string, string], ...d.cats.slice(0, 10).map((c) => [c.name, c.name] as [string, string])].map(([v, l]) => <button key={v || "all"} type="button" onClick={() => { setCat(v); setShown(18); }} className={`shrink-0 h-9 px-3.5 rounded-full text-[12.5px] font-bold border ${cat === v ? "bg-blue-700 border-blue-700 text-white" : "bg-white border-slate-200 text-slate-700"}`}>{l}</button>)}</div>
            <div className="mt-3 rounded-2xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
              {list.slice(0, shown).map((x) => { const on = selT.includes(x.id); const inPkg = covered.has(x.id); return (
                <button key={x.id} type="button" onClick={() => tog(selT, setSelT, x.id)} className="w-full flex items-center justify-between gap-2.5 px-3.5 py-3 text-start active:bg-sky-50">
                  <span className="min-w-0"><b className="block text-[14px] text-slate-900 leading-tight">{x.name}</b><span className="text-[11.5px] text-slate-500 leading-tight block mt-0.5">{[x.cat, x.sample, x.fasting ? t("dd.fasting", "Fasting required") : "", x.hours ? `${t("dd.report", "Report")} ${x.hours}h` : "", inPkg ? t("dd.inPkg", "In selected package") : ""].filter(Boolean).join(" · ")}</span></span>
                  <span className="flex items-center gap-2.5 shrink-0"><b className="text-[14px] text-blue-700">{money(x.price)}</b><span className={`h-8 w-8 rounded-full flex items-center justify-center ${on || inPkg ? "bg-emerald-500 text-white" : "bg-blue-50 text-blue-600"}`}>{on || inPkg ? <Check size={16} /> : <Plus size={16} />}</span></span>
                </button>); })}
              {list.length === 0 && <div className="p-6 text-center text-sm text-slate-500">{t("dd.noTest", "No test found")}</div>}
            </div>
            {list.length > shown && <button type="button" onClick={() => setShown(shown + 30)} className="mt-3 mx-auto h-11 px-6 rounded-full border border-blue-200 text-blue-700 font-bold text-[13.5px] flex items-center gap-2">{t("dd.showMore", "Show more tests")} ({list.length - shown})<ChevronDown size={16} /></button>}
            {d.testTotal > d.tests.length && <p className="mt-3 text-center text-[12px] text-slate-500">{t("dd.partial", "Showing the first")} {d.tests.length} {t("dd.partial2", "tests. Call the center for the full list.")}</p>}
          </MS>

          {d.team.length > 0 && <MS id="team" icon={<Users size={20} />} title={t("dd.team", "Our Expert Team")} right={d.team.length > 4 ? <button type="button" onClick={() => setAllTeam(!allTeam)} className="text-[12px] font-bold text-blue-700 flex items-center gap-0.5">{allTeam ? t("dd.less", "Show less") : t("dd.allDocs", "View All Doctors")}<ChevronRight size={13} /></button> : undefined}>
            <div className={allTeam ? "grid grid-cols-3 gap-3" : "flex gap-3 overflow-x-auto -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}>{d.team.slice(0, allTeam ? 24 : 8).map((m) => <div key={m.id} className={`text-center ${allTeam ? "" : "shrink-0 w-[92px]"}`}><span className="mx-auto h-[68px] w-[68px] rounded-full bg-gradient-to-b from-sky-100 to-blue-200 text-blue-700 font-black text-2xl flex items-center justify-center overflow-hidden border-2 border-white shadow">{m.photo ? <img src={m.photo} alt={m.name} className="h-full w-full object-cover" loading="lazy" /> : m.name.replace(/^(dr\.?|prof\.?)\s*/i, "").charAt(0).toUpperCase()}</span><b className="mt-1.5 block text-[12.5px] text-slate-900 leading-tight">{m.name}</b><span className="block text-[11px] text-slate-500 leading-tight">{m.designation || m.degree}</span></div>)}</div>
          </MS>}

          <MS id="facilities" icon={<Building2 size={20} />} title={t("dd.fac", "Our Facilities")} right={d.gallery.length > 0 ? <button type="button" onClick={() => jump("gallery")} className="text-[12px] font-bold text-blue-700 flex items-center gap-0.5">{t("dd.viewAll", "View All")}<ChevronRight size={13} /></button> : undefined}>
            {d.gallery.length >= 2 ? <div className="grid grid-cols-2 gap-2">{d.gallery.slice(0, 4).map((g, i) => <button key={g.url + i} type="button" onClick={() => setLb(i)} className="relative h-[96px] rounded-xl overflow-hidden"><img src={g.url} alt="" className="h-full w-full object-cover" loading="lazy" />{g.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent text-white text-[11px] font-bold px-2 pb-1 pt-4 text-start">{g.caption}</span>}</button>)}</div> : (
              <ul className="space-y-2">{[
                d.homeCollection ? [HomeIcon, t("dd.f1", "Home sample collection")] : null, [CalendarCheck, t("dd.f2", "Online test booking")], [FileText, t("dd.f3", "Digital reports in patient portal")],
                d.branches.length > 1 ? [Building2, `${d.branches.length} ${t("dd.f4", "branches")}`] : null, hrs ? [Clock, `${t("dd.f5", "Open")} ${hrs}`] : null,
                ...d.certs.slice(0, 3).map((c) => [Award, c]),
              ].filter(Boolean).map((r) => { const [I, l] = r as [LucideIcon, string]; return <li key={l} className="flex items-center gap-3 rounded-xl bg-sky-50/70 border border-blue-100 px-3.5 py-2.5 text-[13.5px] font-semibold text-slate-800"><I size={19} className="text-blue-600 shrink-0" />{l}</li>; })}</ul>)}
          </MS>

          <MS id="reviews" icon={<MessageSquare size={20} />} title={t("dd.reviews", "Patient Reviews")}>
            <div className="rounded-2xl bg-sky-50/70 border border-blue-100 p-4 flex items-center gap-4">
              <div className="text-center shrink-0"><b className="text-[38px] leading-none text-slate-900">{d.reviews > 0 ? d.rating.toFixed(1) : "–"}</b><div className="mt-1.5 flex justify-center"><Stars v={d.rating} size={14} /></div><p className="mt-1 text-[11.5px] text-slate-600">{d.reviews.toLocaleString("en")} {t("hp.reviews", "reviews")}</p></div>
              <div className="flex-1 space-y-1">{[5, 4, 3, 2, 1].map((n) => { const c = d.dist[n - 1]; const pct = d.reviews ? Math.round((c / d.reviews) * 100) : 0; return <div key={n} className="flex items-center gap-2 text-[11px]"><span className="w-2.5 text-slate-600">{n}</span><span className="h-1.5 flex-1 rounded-full bg-white overflow-hidden"><span className="block h-full bg-amber-400" style={{ width: pct + "%" }} /></span><span className="w-6 text-end text-slate-500">{c}</span></div>; })}</div>
            </div>
            <div className="mt-3 space-y-2.5">
              {latest.length === 0 && <p className="text-sm text-slate-500">{t("dd.noRev", "No reviews yet. Be the first to review this center.")}</p>}
              {latest.slice(0, 3).map((r) => <div key={r.id} className="rounded-2xl border border-slate-100 p-3.5"><div className="flex items-center gap-2.5"><span className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden shrink-0">{r.avatar ? <img src={r.avatar} alt="" className="h-full w-full object-cover" /> : r.name.charAt(0).toUpperCase()}</span><div className="min-w-0"><b className="block text-[13.5px] text-slate-900 truncate">{r.name}</b><span className="text-[11.5px] text-slate-500">{new Date(r.createdAt).toLocaleDateString("en-GB")}</span></div><span className="ms-auto shrink-0"><Stars v={r.rating} size={13} /></span></div>{r.comment && <p className="mt-2 text-[13.5px] text-slate-700 whitespace-pre-line">{r.comment}</p>}</div>)}
              <div className="rounded-2xl border border-blue-100 bg-sky-50/50 p-3.5">
                {user?.role === "CUSTOMER" ? (<>
                  <b className="text-[14px] text-slate-900">{t("dd.write", "Write a review")}</b>
                  <div className="mt-2 flex gap-1.5">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setRv(n)} aria-label={`${n} star`}><Star size={28} className={n <= rv ? "text-amber-400 fill-amber-400" : "text-slate-300"} /></button>)}</div>
                  <textarea value={rc} onChange={(e) => setRc(e.target.value)} rows={3} maxLength={600} placeholder={t("dd.rvPh", "Share your experience (optional)")} className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  <div className="mt-2 flex items-center gap-3 flex-wrap"><button type="button" onClick={sendReview} disabled={rb} className="h-11 px-5 rounded-full bg-blue-600 text-white font-bold text-[14px] inline-flex items-center gap-2 disabled:opacity-60">{rb ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}{t("dd.submit", "Submit review")}</button>{rm && <span className="text-[13px] text-slate-600">{rm}</span>}</div>
                </>) : <p className="text-[13.5px] text-slate-600">{user ? t("dd.onlyPt", "Only patient accounts can write reviews.") : <><Link href="/login" className="font-bold text-blue-700 underline">{t("nav.login", "Login")}</Link> {t("dd.toReview", "to write a review.")}</>}</p>}
              </div>
            </div>
          </MS>

          {d.gallery.length > 0 && <MS id="gallery" icon={<ImageIcon size={20} />} title={t("dd.gallery", "Photo Gallery")}>
            <div className="grid grid-cols-3 gap-2">{d.gallery.map((g, i) => <button key={g.url + i} type="button" onClick={() => setLb(i)} className="relative h-[92px] rounded-xl overflow-hidden"><img src={g.url} alt={g.caption} className="h-full w-full object-cover" loading="lazy" /></button>)}</div>
          </MS>}

          <MS id="contact" icon={<MapPin size={20} />} title={t("dd.contact", "Location & Contact")}>
            <ul className="space-y-2.5 text-[14px] text-slate-700">
              <li className="flex gap-3"><MapPin size={18} className="text-blue-600 shrink-0 mt-0.5" /><span>{addr}</span></li>
              {phone && <li className="flex gap-3"><Phone size={18} className="text-blue-600 shrink-0" /><a href={`tel:${phone}`} className="font-semibold">{phone}</a></li>}
              {d.email && <li className="flex gap-3"><Mail size={18} className="text-blue-600 shrink-0" /><a href={`mailto:${d.email}`} className="break-all">{d.email}</a></li>}
              {d.website && <li className="flex gap-3"><Globe size={18} className="text-blue-600 shrink-0" /><a href={/^https?:/i.test(d.website) ? d.website : "https://" + d.website} target="_blank" rel="noopener noreferrer" className="truncate">{d.website}</a></li>}
              {hrs && <li className="flex gap-3"><Clock size={18} className="text-blue-600 shrink-0" /><span>{hrs} · <b className={d.isOpen ? "text-emerald-700" : "text-rose-600"}>{d.isOpen ? t("dg.openNow", "Open Now") : t("dg.closed", "Closed")}</b></span></li>}
            </ul>
            <div className="mt-3 relative h-[200px] rounded-2xl overflow-hidden border border-blue-100 bg-sky-50"><iframe title="Location map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={embed(16)} className="absolute inset-0 h-full w-full border-0" /></div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a href={dirUrl} target="_blank" rel="noopener noreferrer" className="h-11 rounded-full bg-blue-600 text-white font-bold text-[13.5px] flex items-center justify-center gap-1.5"><Navigation size={15} />{t("dd.dir", "Get Direction")}</a>
              <button type="button" onClick={copyAddr} className="h-11 rounded-full border border-slate-200 text-slate-700 font-bold text-[13.5px] flex items-center justify-center gap-1.5">{copied ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} />}{copied ? t("dd.copied", "Copied") : t("dd.copyAddr", "Copy address")}</button>
            </div>
            {!hasPin && <p className="mt-2 text-[11.5px] text-slate-500">{t("dd.approxMap", "Map is placed by the address text; the center has not set an exact pin yet.")}</p>}
            {d.branches.length > 0 && <div className="mt-4"><b className="text-[14px] text-slate-900">{t("dd.branches", "Branches")}</b><div className="mt-2 space-y-2">{d.branches.map((b) => <div key={b.id} className="rounded-xl border border-slate-100 bg-sky-50/40 px-3.5 py-2.5 text-[13px]"><b className="text-slate-900">{b.name}{b.isMain ? ` · ${t("dd.main", "Main")}` : ""}</b><span className="block text-slate-600">{[b.address, b.city].filter(Boolean).filter((x, i, a) => a.findIndex((y) => String(y).toLowerCase() === String(x).toLowerCase()) === i).join(", ")}</span>{b.phone && <a href={`tel:${b.phone}`} className="text-blue-700 font-semibold me-3">{b.phone}</a>}<a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([b.name, b.address, b.city].filter(Boolean).join(" "))}`} target="_blank" rel="noopener noreferrer" className="text-blue-700 font-semibold">{t("dd.dir", "Get Direction")}</a></div>)}</div></div>}
          </MS>

          {d.faqs.length > 0 && <MS id="faq" icon={<HelpCircle size={20} />} title="FAQ">
            <div className="space-y-2">{d.faqs.map((x, i) => <details key={i} className="group rounded-2xl border border-slate-100 bg-white open:bg-sky-50/50"><summary className="cursor-pointer list-none px-3.5 py-3 flex items-center justify-between gap-3 text-[14px] font-bold text-slate-900">{x.q}<ChevronDown size={18} className="text-blue-600 transition group-open:rotate-180 shrink-0" /></summary><p className="px-3.5 pb-3.5 text-[13.5px] text-slate-700 whitespace-pre-line">{x.a}</p></details>)}</div>
          </MS>}

          {d.similar.length > 0 && <section>
            <h2 className="text-[17px] font-black text-blue-950 mb-2.5">{t("dd.more", "More centers in")} {d.city}</h2>
            <div className="space-y-2.5">{d.similar.map((c) => <Link key={c.id} href={`/diagnostics/${c.id}`} className={`${panel} p-3.5 block`}><b className="flex items-center gap-1.5 text-[15px] text-blue-950"><span className="truncate">{c.name}</span><BadgeCheck size={16} className="text-blue-600 shrink-0" /></b><span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-slate-600"><Star size={13} className="text-amber-400 fill-amber-400" />{c.reviews > 0 ? `${c.rating.toFixed(1)} (${c.reviews})` : t("hp.noReviews", "No reviews yet")}</span><span className="mt-0.5 block text-[12px] text-slate-500 truncate">{c.address}</span></Link>)}</div>
          </section>}
        </div>

        <div className={`fixed inset-x-0 z-[60] bg-white/95 backdrop-blur border-t border-slate-200 px-3 py-2.5 flex items-center gap-2.5 ${hasNav ? "bottom-[66px]" : "bottom-0"}`}>
          {(phone) && <a href={`tel:${phone}`} className="shrink-0 h-12 px-3.5 rounded-full border-[1.5px] border-blue-600 text-blue-700 flex items-center gap-2 font-extrabold text-[13px] leading-tight" aria-label={t("dd.callNow", "Call Now")}><Phone size={17} className="fill-blue-600" /><span className="text-start"><span className="block text-[10.5px] font-semibold text-slate-500">{d.open24 ? t("dd.c24", "24/7 Service") : t("dd.support", "Support")}</span>{t("dd.callNow", "Call Now")}</span></a>}
          <button type="button" onClick={() => (lines.length ? openBook() : jump("book"))} className="flex-1 min-w-0 h-12 rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[14.5px] flex items-center justify-center gap-2 shadow-md shadow-emerald-600/25 active:scale-[.98]"><CalendarCheck size={18} />{lines.length ? `${t("dd.bookBtn", "Book Appointment")} · ${money(total)}` : t("dd.bookBtn", "Book Appointment")}</button>
        </div>
        {hasNav && <PatientBottomNav active={null} />}
      </div>

      {/* ---------- booking modal ---------- */}
      {(modal || done) && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm" onClick={() => { if (!busy) { setModal(false); if (done) setDone(null); } }}>
          <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-[560px] max-h-[92vh] overflow-y-auto rounded-[26px] bg-white shadow-2xl">
            {done ? (
              <div className="p-8 text-center">
                <span className="mx-auto h-16 w-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center"><Check size={34} /></span>
                <h3 className="mt-3 text-[22px] font-black text-slate-900">{t("dd.sent", "Booking request sent")}</h3>
                <p className="mt-2 text-[32px] font-black text-blue-700">{done.bookingNo}</p>
                <p className="mt-2 text-sm text-slate-600">{t("dd.total", "Total")} {money(done.total)}. {d.name} {t("dd.willCall", "will call you to confirm. Keep this booking number.")}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-3"><Link href={`/diagnostics/${d.id}/portal`} className="h-11 px-5 rounded-full bg-blue-600 text-white font-bold flex items-center">{t("dd.portal", "Patient Portal")}</Link><button type="button" onClick={() => { setDone(null); setModal(false); setSelT([]); setSelP([]); }} className="h-11 px-5 rounded-full border border-slate-200 font-bold text-slate-700">{t("dd.close", "Close")}</button></div>
              </div>
            ) : (
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between"><h3 className="text-[20px] font-black text-blue-950">{t("dd.confirmTitle", "Confirm your booking")}</h3><button type="button" onClick={() => setModal(false)} aria-label="Close" className="h-9 w-9 rounded-full bg-slate-100 flex items-center justify-center"><X size={18} /></button></div>
                <div className="rounded-2xl bg-sky-50/70 border border-blue-100 p-3 text-[13.5px]">{lines.map((l) => <div key={l.key} className="flex justify-between gap-3"><span className="truncate">{l.name}</span><b>{money(l.price)}</b></div>)}<div className="mt-1.5 pt-1.5 border-t border-blue-100 flex justify-between font-extrabold"><span>{t("dd.total", "Total")}</span><span className="text-blue-700">{money(total)}</span></div><p className="mt-1.5 text-[12.5px] text-slate-500">{new Date(date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}{slot ? " · " + SLOTS.find(([v]) => v === slot)?.[1] : ""}</p></div>
                <input className={FIELD} placeholder={t("dd.fName", "Patient name *")} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                <input className={FIELD} inputMode="tel" placeholder={t("dd.fPhone", "Mobile number * (01XXXXXXXXX)")} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
                <div className="grid grid-cols-2 gap-2.5"><input className={FIELD} type="number" min={0} max={130} placeholder={t("dd.fAge", "Age")} value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} /><select className={FIELD} value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })}><option value="">{t("dd.fGender", "Gender")}</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></div>
                {d.branches.length > 1 && <select className={FIELD} value={f.branchId} onChange={(e) => setF({ ...f, branchId: e.target.value })}><option value="">{t("dd.fBranch", "Branch (any)")}</option>{d.branches.map((b) => <option key={b.id} value={b.id}>{b.name}{b.city ? " - " + b.city : ""}</option>)}</select>}
                {d.homeCollection && <label className="flex items-center gap-2.5 text-[14px] text-slate-800"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={f.home} onChange={(e) => setF({ ...f, home: e.target.checked })} />{t("dd.fHome", "I want home collection")}</label>}
                {f.home && <textarea className="w-full rounded-xl border border-slate-200 p-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500" rows={2} placeholder={t("dd.fAddr", "Full address *")} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />}
                <textarea className="w-full rounded-xl border border-slate-200 p-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-blue-500" rows={2} placeholder={t("dd.fNote", "Note (optional)")} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
                {msg && <p role="alert" className="text-[13.5px] font-semibold text-rose-600">{msg}</p>}
                <button type="button" disabled={busy} onClick={submit} className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16px] flex items-center justify-center gap-2 disabled:opacity-60">{busy ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}{t("dd.confirm", "Confirm Appointment")}</button>
                <p className="text-center text-[12px] text-slate-500">{t("dd.payNote", "Payment is made at the center. The center will call to confirm.")}</p>
              </div>)}
          </div>
        </div>
      )}

      {lb != null && d.gallery[lb] && (
        <div className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-4" onClick={() => setLb(null)} role="dialog" aria-modal="true">
          <button type="button" onClick={() => setLb(null)} aria-label="Close" className="absolute top-4 end-4 h-11 w-11 rounded-full bg-white/15 text-white flex items-center justify-center"><X size={22} /></button>
          {d.gallery.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); setLb((lb - 1 + d.gallery.length) % d.gallery.length); }} aria-label="Previous" className="absolute start-4 h-11 w-11 rounded-full bg-white/15 text-white flex items-center justify-center"><ChevronLeft size={24} /></button>}
          <img src={d.gallery[lb].url} alt={d.gallery[lb].caption} onClick={(e) => e.stopPropagation()} className="max-h-[86vh] max-w-[92vw] rounded-xl object-contain" />
          {d.gallery.length > 1 && <button type="button" onClick={(e) => { e.stopPropagation(); setLb((lb + 1) % d.gallery.length); }} aria-label="Next" className="absolute end-4 h-11 w-11 rounded-full bg-white/15 text-white flex items-center justify-center"><ChevronRight size={24} /></button>}
          <span className="absolute bottom-5 text-white text-sm font-semibold">{lb + 1} / {d.gallery.length}{d.gallery[lb].caption ? " · " + d.gallery[lb].caption : ""}</span>
        </div>
      )}
    </>
  );
}
function CheckStat(props: { size?: number }) { return <ShieldCheck {...props} />; }
