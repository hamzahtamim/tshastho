"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Share2, ArrowLeft, MapPin, Phone, Mail, Globe, ShieldCheck, BadgeCheck, Heart, BedDouble, Stethoscope, LayoutGrid, Siren, Clock, Headset, Building2, Check, Star, ChevronDown, ChevronRight, ChevronLeft, ArrowRight, Navigation, Info, Image as ImageIcon, Users, Trophy, Eye, Play, X, HelpCircle, MessageSquare, CalendarDays, Calendar, Lock, Pencil } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import MobileTopBar from "@/components/doctors/MobileTopBar";
import PatientBottomNav from "@/components/doctors/PatientBottomNav";
import { useAuth } from "@/hooks/useAuth";
import { Art } from "@/components/doctors/art";
import ClaimHospital from "./ClaimHospital";
import { Cover, Stars, TrustStrip, deptIcon, svcIcon, typeLabel, useSavedHospitals } from "./shared";

export type HBranch = {
  id: string; name: string; address: string; area: string | null; city: string | null; district: string | null;
  latitude: number | null; longitude: number | null; phone: string | null; emergencyPhone: string | null;
  is24x7: boolean; hasEmergency: boolean; bedCount: number | null; openTime: string | null; closeTime: string | null;
  departments: { id: string; name: string }[]; services: { id: string; category: string; name: string }[];
};
export type HDoctor = {
  id: string; doctorId: string; name: string; avatar: string | null; designation: string | null; department: string | null;
  specialty: string; experience: number; fee: number; rating: number; reviews: number; branchName: string;
};
export type HospitalDetailData = {
  id: string; slug: string; name: string; nameBn: string | null; logo: string | null; cover: string | null; about: string | null;
  type: string; website: string | null; phone: string | null; email: string | null; verified: boolean;
  branches: HBranch[]; doctors: HDoctor[]; gallery: string[];
  isListing?: boolean; rating: number; reviews: number; views: number; established: number | null; tourVideoUrl: string | null;
  faqs: { q: string; a: string }[]; dist: number[];
  latest: { id: string; rating: number; comment: string | null; createdAt: string; name: string; avatar: string | null }[];
};

const bg = { background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" };
const panel = "rounded-[24px] bg-white border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const drName = (n: string) => (/^(dr\.?|prof\.?|professor)\s/i.test(n) ? n : `Dr. ${n}`);
const mapHref = (b: HBranch) => (b.latitude != null && b.longitude != null ? `https://www.google.com/maps?q=${b.latitude},${b.longitude}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.name, b.address, b.area, b.city].filter(Boolean).join(", "))}`);

function useModel(d: HospitalDetailData) {
  return useMemo(() => {
    const main = d.branches[0];
    const beds = d.branches.reduce((s, b) => s + (b.bedCount || 0), 0);
    const seen = new Set<string>();
    const depts: string[] = [];
    d.branches.forEach((b) => b.departments.forEach((x) => { const k = x.name.trim().toLowerCase(); if (!seen.has(k)) { seen.add(k); depts.push(x.name.trim()); } }));
    const seenS = new Set<string>();
    const services: string[] = [];
    d.branches.forEach((b) => b.services.forEach((x) => { const k = x.name.trim().toLowerCase(); if (!seenS.has(k)) { seenS.add(k); services.push(x.name.trim()); } }));
    return {
      main, beds, depts, services,
      is247: d.branches.some((b) => b.is24x7), emergency: d.branches.some((b) => b.hasEmergency),
      emergencyPhone: d.branches.find((b) => b.emergencyPhone)?.emergencyPhone || "",
      phone: main?.phone || d.phone || "",
      place: main ? [main.area, main.city].filter(Boolean).join(", ") : "",
      full: main ? Array.from(new Map([main.address, main.area, main.city, main.district].filter((x): x is string => !!x && !!x.trim()).map((x) => [x.trim().toLowerCase(), x.trim()])).values()).join(", ") : "",
    };
  }, [d]);
}
type M = ReturnType<typeof useModel>;

/* ---------- blocks ---------- */
function SectionTitle({ icon, children, right }: { icon: ReactNode; children: ReactNode; right?: ReactNode }) {
  return <div className="flex items-center justify-between gap-3 mb-3.5"><h2 className="flex items-center gap-2.5 text-[19px] max-[420px]:text-[17px] font-black text-slate-900 min-w-0"><span className="h-8 w-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">{icon}</span><span className="leading-tight">{children}</span></h2>{right}</div>;
}

/* ---------- small helpers ---------- */
function HScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const e = ref.current; if (!e) return;
    const check = () => setMore(e.scrollWidth - e.clientWidth - Math.abs(e.scrollLeft) > 8);
    check(); e.addEventListener("scroll", check, { passive: true }); window.addEventListener("resize", check);
    return () => { e.removeEventListener("scroll", check); window.removeEventListener("resize", check); };
  });
  return (
    <div className="relative">
      <div ref={ref} className="flex gap-3 overflow-x-auto snap-x pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{children}</div>
      {more && <button type="button" aria-label="Next" onClick={() => ref.current?.scrollBy({ left: 240, behavior: "smooth" })} className="absolute end-0 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white shadow-lg border border-slate-100 flex items-center justify-center text-blue-600"><ChevronRight size={18} className="rtl:rotate-180" /></button>}
    </div>
  );
}

function rel(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  const f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (s < 3600) return f.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return f.format(-Math.round(s / 3600), "hour");
  if (s < 86400 * 30) return f.format(-Math.round(s / 86400), "day");
  if (s < 86400 * 365) return f.format(-Math.round(s / 86400 / 30), "month");
  return f.format(-Math.round(s / 86400 / 365), "year");
}
const Avatar = ({ src, name, cls }: { src: string | null; name: string; cls: string }) => src
  ? <img src={src} alt="" className={`${cls} rounded-full object-cover shrink-0`} />
  : <span className={`${cls} rounded-full bg-blue-100 text-blue-700 font-black flex items-center justify-center shrink-0`}>{(name || "P").charAt(0).toUpperCase()}</span>;

/* ---------- photo viewer ---------- */
function Lightbox({ images, index, onClose, onIndex }: { images: string[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); if (e.key === "ArrowRight") onIndex((index + 1) % images.length); if (e.key === "ArrowLeft") onIndex((index - 1 + images.length) % images.length); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [index, images.length]); // eslint-disable-line
  const btn = "absolute z-10 h-11 w-11 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/30";
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4" onClick={onClose}>
      <button type="button" aria-label="Close" onClick={onClose} className={`${btn} top-4 end-4`}><X size={22} /></button>
      {images.length > 1 && <button type="button" aria-label="Previous" onClick={(e) => { e.stopPropagation(); onIndex((index - 1 + images.length) % images.length); }} className={`${btn} start-3 top-1/2 -translate-y-1/2`}><ChevronLeft size={24} className="rtl:rotate-180" /></button>}
      <img src={images[index]} alt="" className="max-h-full max-w-full object-contain rounded-xl" onClick={(e) => e.stopPropagation()} />
      {images.length > 1 && <button type="button" aria-label="Next" onClick={(e) => { e.stopPropagation(); onIndex((index + 1) % images.length); }} className={`${btn} end-3 top-1/2 -translate-y-1/2`}><ChevronRight size={24} className="rtl:rotate-180" /></button>}
      <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/80 text-sm font-semibold">{index + 1} / {images.length}</span>
    </div>
  );
}

/* ---------- blocks ---------- */
function About({ d, m, px, onPhoto }: { d: HospitalDetailData; m: M; px: string; onPhoto: (i: number) => void }) {
  const { t } = useLanguage();
  const [more, setMore] = useState(false);
  const long = (d.about || "").length > 240;
  const checks: string[] = [];
  if (d.verified) checks.push(d.doctors.length||m.phone||d.about ? t("hd.c.verified", "Verified by Tshastho") : t("hd.c.approvedListing", "Approved listing — profile details are still being completed"));
  if (m.emergency && m.is247) checks.push(t("hd.c.er247", "24/7 Emergency Services"));
  else if (m.emergency) checks.push(t("hd.c.er", "Emergency Services"));
  if (m.beds > 0) checks.push(`${m.beds} ${t("hp.beds", "beds")}`);
  if (d.doctors.length > 0) checks.push(`${d.doctors.length} ${t("hd.c.docs", "doctors on Tshastho")}`);
  if (m.depts.length > 0) checks.push(`${m.depts.length} ${t("hp.depts", "departments")}`);
  if (d.branches.length > 1) checks.push(`${d.branches.length} ${t("hd.c.branches", "branches")}`);
  const hasMedia = !!d.tourVideoUrl || d.gallery.length > 0;
  const poster = d.gallery[0] || d.cover;
  const thumbStart = d.tourVideoUrl ? 0 : 1;
  const thumbs = d.gallery.slice(thumbStart, thumbStart + 4);
  const rest = d.gallery.length - (thumbStart + 4);
  return (
    <section id={px + "overview"} className={`${panel} p-5 scroll-mt-36`}>
      <div className={hasMedia ? "grid gap-5 min-[960px]:grid-cols-[minmax(0,1fr)_minmax(0,320px)]" : ""}>
        <div className="min-w-0">
          <SectionTitle icon={<Info size={18} />}>{t("hd.about", "About This Hospital")}</SectionTitle>
          {d.about ? (<>
            <p className={`text-[14.5px] leading-relaxed text-slate-700 whitespace-pre-line ${more || !long ? "" : "line-clamp-4"}`}>{d.about}</p>
            {long && <button type="button" onClick={() => setMore(!more)} className="mt-1.5 text-[14px] font-bold text-blue-600 inline-flex items-center gap-1">{more ? t("dd.less", "Show less") : t("dd.readMore", "Read More")}<ChevronDown size={15} className={more ? "rotate-180" : ""} /></button>}
          </>) : <p className="text-sm text-slate-500">{t("hd.noAbout", "This hospital has not added a description yet.")}</p>}
          {checks.length > 0 && <ul className="mt-4 rounded-2xl bg-sky-50/70 border border-blue-50 p-3.5 grid grid-cols-1 min-[420px]:grid-cols-2 gap-x-4 gap-y-2.5">{checks.map((c) => <li key={c} className="flex items-center gap-2.5 text-[14px] font-semibold text-slate-800"><span className="h-6 w-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><Check size={14} strokeWidth={3} /></span>{c}</li>)}</ul>}
        </div>
        {hasMedia && (
          <div className="min-w-0">
            {d.tourVideoUrl ? (
              <a href={d.tourVideoUrl} target="_blank" rel="noopener noreferrer" className="relative block aspect-[16/10] rounded-2xl overflow-hidden bg-slate-200 group">
                {poster ? <img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /> : <Cover className="absolute inset-0" />}
                <span className="absolute inset-0 bg-black/25 group-hover:bg-black/35 transition" />
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-white"><span className="h-14 w-14 rounded-full bg-blue-600/90 flex items-center justify-center shadow-lg ring-4 ring-white/40"><Play size={26} className="fill-white ms-0.5" /></span><span className="text-[13px] font-bold px-3 py-1 rounded-full bg-black/45">{t("hd.tour", "Watch Hospital Tour")}</span></span>
              </a>
            ) : (
              <button type="button" onClick={() => onPhoto(0)} className="relative block w-full aspect-[16/10] rounded-2xl overflow-hidden bg-slate-200"><img src={d.gallery[0]} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" /></button>
            )}
            {thumbs.length > 0 && (
              <div className="mt-2 grid grid-cols-4 gap-2">
                {thumbs.map((u, i) => (
                  <button key={u + i} type="button" onClick={() => onPhoto(thumbStart + i)} aria-label={`Photo ${thumbStart + i + 1}`} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100">
                    <img src={u} alt="" className="h-full w-full object-cover" loading="lazy" />
                    {i === thumbs.length - 1 && rest > 0 && <span className="absolute inset-0 bg-black/55 text-white text-[14px] font-black flex items-center justify-center">+{rest}</span>}
                  </button>))}
              </div>)}
          </div>)}
      </div>
    </section>
  );
}

function Gallery({ d, px, onPhoto }: { d: HospitalDetailData; px: string; onPhoto: (i: number) => void }) {
  const { t } = useLanguage();
  if (d.gallery.length === 0) return null;
  const shown = d.gallery.slice(0, 6);
  const rest = d.gallery.length - shown.length;
  return (
    <section id={px + "gallery"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<ImageIcon size={18} />} right={<button type="button" onClick={() => onPhoto(0)} className="shrink-0 text-[13px] font-bold text-blue-600 flex items-center gap-1">{t("hd.allPhotos", "View All")}<ArrowRight size={14} className="rtl:rotate-180" /></button>}>{t("hd.gallery", "Photo Gallery")}</SectionTitle>
      <div className="grid grid-cols-3 gap-2.5">
        {shown.map((u, i) => (
          <button key={u + i} type="button" onClick={() => onPhoto(i)} aria-label={`Photo ${i + 1}`} className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100">
            <img src={u} alt="" loading="lazy" className="h-full w-full object-cover hover:scale-105 transition duration-500" />
            {i === shown.length - 1 && rest > 0 && <span className="absolute inset-0 bg-black/55 text-white text-[15px] font-black flex items-center justify-center">+{rest} {t("hd.more", "More")}</span>}
          </button>))}
      </div>
    </section>
  );
}

function Reviews({ d, px }: { d: HospitalDetailData; px: string }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const router = useRouter();
  const [list, setList] = useState(d.latest);
  const [i, setI] = useState(0);
  const [all, setAll] = useState(false);
  const [write, setWrite] = useState(false);
  const [rate, setRate] = useState(5);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { setList(d.latest); setI(0); }, [d.latest]);
  const total = d.dist.reduce((a, b) => a + b, 0) || 1;
  const cur = list[Math.min(i, list.length - 1)];

  async function viewAll() {
    const next = !all; setAll(next);
    if (next) { try { const r = await fetch(`/api/hospitals/${d.id}/reviews?limit=50`); const j = await r.json(); if (Array.isArray(j.reviews)) setList(j.reviews); } catch {} }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      const r = await fetch(`/api/hospitals/${d.id}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating: rate, comment: text }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) setMsg({ ok: false, text: typeof j.error === "string" ? j.error : t("hd.revFail", "Could not submit your review.") });
      else { setMsg({ ok: true, text: t("hd.revThanks", "Thank you! Your review has been added.") }); setWrite(false); setText(""); router.refresh(); }
    } catch { setMsg({ ok: false, text: t("hd.revFail", "Could not submit your review.") }); }
    setBusy(false);
  }
  return (
    <section id={px + "reviews"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<MessageSquare size={18} />} right={d.reviews > 1 && <button type="button" onClick={viewAll} className="shrink-0 text-[13px] font-bold text-blue-600 flex items-center gap-1">{all ? t("dd.less", "Show less") : t("hd.allReviews", "View All")}<ArrowRight size={14} className="rtl:rotate-180" /></button>}>{t("hd.reviews", "Patient Reviews")}</SectionTitle>
      <div className="grid gap-4 min-[960px]:grid-cols-[190px_minmax(0,1fr)]">
        <div className="rounded-2xl bg-sky-50/70 border border-blue-50 p-4 text-center min-[960px]:text-start">
          {d.reviews > 0 ? (<>
            <p className="text-[44px] leading-none font-black text-slate-900">{d.rating.toFixed(1)}</p>
            <div className="mt-1.5 flex min-[960px]:justify-start justify-center"><Stars value={d.rating} size={17} /></div>
            <p className="mt-1 text-[13px] text-slate-600">({d.reviews} {d.reviews === 1 ? t("hp.review", "Review") : t("hp.reviews", "Reviews")})</p>
            <div className="mt-3 space-y-1">{d.dist.map((c, k) => <div key={k} className="flex items-center gap-2 text-[11.5px] text-slate-600"><span className="w-3 font-bold">{5 - k}</span><span className="flex-1 h-1.5 rounded-full bg-white overflow-hidden"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(c / total) * 100}%` }} /></span><span className="w-5 text-end">{c}</span></div>)}</div>
          </>) : (<><p className="text-[15px] font-extrabold text-slate-800">{t("hp.noReviews", "No reviews yet")}</p></>)}
        </div>
        <div className="min-w-0">
          {list.length === 0 ? <p className="text-sm text-slate-500 py-6 text-center">{t("hd.noRev", "Be the first to review this hospital.")}</p>
            : all ? (<div className="space-y-3 max-h-[420px] overflow-y-auto pe-1">{list.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-100 bg-white p-3.5 flex gap-3"><Avatar src={r.avatar} name={r.name} cls="h-10 w-10" /><div className="min-w-0"><p className="text-[14px] font-extrabold text-slate-900">{r.name} <span className="font-medium text-slate-500 text-[12px]">· {rel(r.createdAt)}</span></p><Stars value={r.rating} size={14} />{r.comment && <p className="mt-1 text-[13.5px] text-slate-700 whitespace-pre-line break-words">{r.comment}</p>}</div></div>))}</div>)
            : (<div className="relative rounded-2xl border border-slate-100 bg-white p-4 min-h-[132px]">
              <div className="flex items-center gap-3"><Avatar src={cur.avatar} name={cur.name} cls="h-12 w-12 text-lg" /><div className="min-w-0"><p className="text-[15px] font-extrabold text-slate-900 truncate">{cur.name}</p><p className="text-[12px] text-slate-500">{rel(cur.createdAt)}</p></div></div>
              <div className="mt-2"><Stars value={cur.rating} size={16} /></div>
              {cur.comment && <p className="mt-1.5 text-[13.5px] text-slate-700 leading-relaxed line-clamp-4 break-words">“{cur.comment}”</p>}
              {list.length > 1 && <div className="mt-3 flex items-center justify-between">
                <button type="button" aria-label="Previous review" onClick={() => setI((i - 1 + list.length) % list.length)} className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center text-blue-600"><ChevronLeft size={16} className="rtl:rotate-180" /></button>
                <span className="flex gap-1.5">{list.slice(0, 8).map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-4 bg-blue-600" : "w-1.5 bg-slate-300"}`} />)}</span>
                <button type="button" aria-label="Next review" onClick={() => setI((i + 1) % list.length)} className="h-8 w-8 rounded-full border border-slate-200 flex items-center justify-center text-blue-600"><ChevronRight size={16} className="rtl:rotate-180" /></button></div>}
            </div>)}
        </div>
      </div>

      <div className="mt-4">
        {msg && <p className={`mb-2 rounded-xl px-3 py-2 text-[13px] font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        {!user ? <Link href="/login" className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-blue-200 bg-blue-50 text-blue-700 text-[14px] font-bold"><Pencil size={15} />{t("hd.loginReview", "Log in to write a review")}</Link>
          : user.role !== "CUSTOMER" ? null
          : !write ? <button type="button" onClick={() => { setWrite(true); setMsg(null); }} className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-blue-200 bg-blue-50 text-blue-700 text-[14px] font-bold"><Pencil size={15} />{t("hd.writeReview", "Write a Review")}</button>
          : (<form onSubmit={submit} className="rounded-2xl border border-blue-100 bg-sky-50/50 p-4 space-y-3">
            <div className="flex items-center gap-1" role="radiogroup" aria-label={t("hd.yourRating", "Your rating")}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rate === n} aria-label={`${n}`} onClick={() => setRate(n)} className="p-0.5"><Star size={30} className={n <= rate ? "text-amber-400 fill-amber-400" : "text-slate-300"} /></button>)}</div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={3} placeholder={t("hd.revPh", "Share your experience (optional)")} className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-[14.5px] focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <div className="flex gap-2"><button type="submit" disabled={busy} className="h-11 px-6 rounded-full bg-blue-600 text-white text-[14px] font-bold disabled:opacity-60">{busy ? "…" : t("hd.submitReview", "Submit Review")}</button><button type="button" onClick={() => setWrite(false)} className="h-11 px-5 rounded-full border border-slate-200 text-slate-700 text-[14px] font-bold">{t("hd.cancel", "Cancel")}</button></div>
          </form>)}
      </div>
    </section>
  );
}

function Faqs({ d, m, px }: { d: HospitalDetailData; m: M; px: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(0);
  const items: { q: string; a: string }[] = [...d.faqs];
  if (d.doctors.length > 0) items.push({ q: t("hd.fq1", "How do I book an appointment?"), a: t("hd.fa1", "Choose a department and a doctor in the Book Appointment card, pick a date and time, then confirm on the doctor's page.") }); else items.push({ q: t("hd.fq1b", "Can I book online?"), a: t("hd.fa1b", "No doctors are listed for online booking yet. Please contact the hospital directly.") });
  if (m.emergency) items.push({ q: t("hd.fq2", "Is emergency care available?"), a: `${m.is247 ? t("hd.fa2a", "Yes, emergency services are available 24/7.") : t("hd.fa2b", "Yes, emergency services are available.")}${m.emergencyPhone ? ` ${t("hd.fa2c", "Emergency helpline")}: ${m.emergencyPhone}.` : ""}` });
  if (m.full) items.push({ q: t("hd.fq3", "Where is the hospital located?"), a: `${m.full}${d.branches.length > 1 ? ` ${t("hd.fa3", "It also has")} ${d.branches.length - 1} ${t("hd.fa3b", "more branch(es), listed under Branches.")}` : ""}` });
  if (m.depts.length > 0) items.push({ q: t("hd.fq4", "Which departments are available?"), a: m.depts.join(", ") + "." });
  if (m.phone || d.email) items.push({ q: t("hd.fq5", "How can I contact the hospital?"), a: [m.phone && `${t("hd.fa5a", "Phone")}: ${m.phone}`, d.email && `${t("hd.fa5b", "Email")}: ${d.email}`].filter(Boolean).join(" · ") + "." });
  return (
    <section id={px + "faqs"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<HelpCircle size={18} />}>{t("hd.faqs", "Frequently Asked Questions")}</SectionTitle>
      <div className="space-y-2.5">
        {items.map((x, k) => (
          <div key={x.q + k} className="rounded-2xl border border-slate-100 bg-slate-50/60 overflow-hidden">
            <button type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? -1 : k)} className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-start text-[14.5px] font-bold text-slate-900"><span>{x.q}</span><ChevronDown size={18} className={`shrink-0 text-blue-600 transition ${open === k ? "rotate-180" : ""}`} /></button>
            {open === k && <p className="px-4 pb-4 text-[14px] leading-relaxed text-slate-700 whitespace-pre-line break-words">{x.a}</p>}
          </div>))}
      </div>
    </section>
  );
}

/** Steps: department -> doctor -> date -> time, then the doctor's page keeps your choice and confirms. */
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function BookingCard({ d, m, px }: { d: HospitalDetailData; m: M; px: string }) {
  const { t } = useLanguage();
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() + i); return { v: localDay(x), label: `${i === 0 ? t("hd.today", "Today") + " · " : ""}${x.toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" })}` }; }), []); // eslint-disable-line
  const [dept, setDept] = useState("");
  const [doc, setDoc] = useState("");
  const [date, setDate] = useState(days[0].v);
  const [slots, setSlots] = useState<{ startTime: string; scheduleId?: string | number; chamberName?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(""); // "HH:MM|scheduleId"
  const req = useRef(0);
  const list = dept ? d.doctors.filter((x) => (x.department || "").toLowerCase() === dept.toLowerCase()) : d.doctors;
  const chosen = d.doctors.find((x) => x.doctorId === doc);

  useEffect(() => {
    setTime(""); setSlots([]);
    if (!doc) return;
    const id = ++req.current; setLoading(true);
    fetch(`/api/doctors/${doc}/slots?date=${date}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { slots: [] }))
      .then((j) => { if (id === req.current) setSlots((j.slots || []).filter((s: { isAvailable?: boolean }) => s.isAvailable)); })
      .catch(() => { if (id === req.current) setSlots([]); })
      .finally(() => { if (id === req.current) setLoading(false); });
  }, [doc, date]);

  const selBox = "relative block";
  const face = "flex items-center gap-2.5 h-12 px-3.5 rounded-2xl border border-slate-200 bg-white text-[14.5px] font-semibold text-slate-800";
  const ov = "absolute inset-0 h-full w-full opacity-0 text-base disabled:cursor-not-allowed";
  if (d.doctors.length === 0) return (
    <section id={px + "book"} className="rounded-[26px] bg-gradient-to-br from-blue-700 to-blue-500 text-white p-5 scroll-mt-36 shadow-[0_14px_40px_rgba(30,64,175,0.25)]">
      <p className="text-[20px] font-black">{t("hd.book", "Book Appointment")}</p>
      <p className="text-sm text-blue-100 mt-1">{t("hd.noDocs", "No doctors are listed for this hospital yet.")}</p>
      {m.phone && <a href={`tel:${m.phone}`} className="mt-4 h-12 rounded-2xl bg-white text-blue-700 font-extrabold flex items-center justify-center gap-2"><Phone size={18} />{m.phone}</a>}
    </section>
  );
  const Step = ({ n, title, last, children }: { n: number; title: string; last?: boolean; children: ReactNode }) => (
    <div className="flex gap-3">
      <div className="flex flex-col items-center"><span className="h-8 w-8 rounded-full bg-blue-600 text-white text-sm font-black flex items-center justify-center shadow-md shadow-blue-600/30 shrink-0">{n}</span>{!last && <span className="flex-1 w-px bg-blue-200 my-1" />}</div>
      <div className={`flex-1 min-w-0 ${last ? "" : "pb-3.5"}`}><p className="text-[15px] font-extrabold text-slate-900 mb-1.5 leading-8">{title}</p>{children}</div>
    </div>
  );
  const [st, sid] = time.split("|");
  const href = chosen ? `/doctors/${chosen.doctorId}?date=${date}${st ? `&time=${encodeURIComponent(st)}${sid ? `&sid=${encodeURIComponent(sid)}` : ""}` : ""}#slots` : "";
  return (
    <section id={px + "book"} className="rounded-[26px] overflow-hidden shadow-[0_14px_40px_rgba(30,64,175,0.22)] border border-blue-100 bg-white scroll-mt-36">
      <div className="relative px-5 pt-4 pb-12 text-white bg-gradient-to-r from-blue-700 via-blue-600 to-emerald-500 overflow-hidden">
        <Stethoscope size={110} className="absolute -end-4 -top-2 text-white/15 -rotate-12" />
        <div className="relative flex items-center gap-3"><span className="h-11 w-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0"><CalendarDays size={24} /></span><div><p className="text-[21px] font-black leading-tight">{t("hd.book", "Book Appointment")}</p><p className="text-[12.5px] text-white/85">{t("hd.bookSub", "Get appointment with top doctors")}</p></div></div>
      </div>
      <div className="relative -mt-8 mx-3 mb-3 rounded-[22px] bg-white border border-blue-100 shadow-lg p-4">
        <Step n={1} title={t("hd.step1", "Select Department")}>
          <label className={selBox}><span className={face}>{(() => { const I = dept ? deptIcon(dept) : LayoutGrid; return <I size={18} className="text-blue-600 shrink-0" />; })()}<span className="flex-1 truncate">{dept || t("hd.anyDept", "All departments")}</span><ChevronDown size={17} className="text-slate-500" /></span>
            <select aria-label={t("hd.step1", "Select Department")} value={dept} onChange={(e) => { setDept(e.target.value); setDoc(""); }} className={ov}>
              <option value="">{t("hd.anyDept", "All departments")}</option>{m.depts.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
        </Step>
        <Step n={2} title={t("hd.step2", "Select Doctor")}>
          <label className={selBox}><span className={face}>{chosen?.avatar ? <img src={chosen.avatar} alt="" className="h-7 w-7 rounded-full object-cover shrink-0" /> : <Stethoscope size={18} className="text-blue-600 shrink-0" />}<span className="flex-1 truncate">{chosen ? drName(chosen.name) : t("hd.chooseDoc", "Choose doctor")}</span><ChevronDown size={17} className="text-slate-500" /></span>
            <select aria-label={t("hd.step2", "Select Doctor")} value={doc} onChange={(e) => setDoc(e.target.value)} className={ov}>
              <option value="">{list.length ? t("hd.chooseDoc", "Choose doctor") : t("hd.noneInDept", "No doctors in this department")}</option>{list.map((x) => <option key={x.id} value={x.doctorId}>{drName(x.name)}{x.designation || x.specialty ? ` — ${x.designation || x.specialty}` : ""}</option>)}</select></label>
        </Step>
        <Step n={3} title={t("hd.step3", "Select Date")}>
          <label className={selBox}><span className={face}><Calendar size={18} className="text-blue-600 shrink-0" /><span className="flex-1 truncate">{days.find((x) => x.v === date)?.label}</span><ChevronDown size={17} className="text-slate-500" /></span>
            <select aria-label={t("hd.step3", "Select Date")} value={date} onChange={(e) => setDate(e.target.value)} className={ov}>{days.map((x) => <option key={x.v} value={x.v}>{x.label}</option>)}</select></label>
        </Step>
        <Step n={4} title={t("hd.step4", "Select Time")} last>
          <label className={selBox}><span className={`${face} ${chosen ? "" : "opacity-60"}`}><Clock size={18} className="text-blue-600 shrink-0" /><span className="flex-1 truncate">{!chosen ? t("hd.pickDocFirst", "Choose a doctor first") : loading ? "…" : st ? st : slots.length ? t("hd.chooseTime", "Choose time") : t("hd.noSlots", "No slots on this day")}</span><ChevronDown size={17} className="text-slate-500" /></span>
            <select aria-label={t("hd.step4", "Select Time")} disabled={!chosen || loading || slots.length === 0} value={time} onChange={(e) => setTime(e.target.value)} className={ov}>
              <option value="">{t("hd.chooseTime", "Choose time")}</option>{slots.map((s, k) => <option key={k} value={`${s.startTime}|${s.scheduleId ?? ""}`}>{s.startTime}{s.chamberName ? ` · ${s.chamberName}` : ""}</option>)}</select></label>
        </Step>
        {chosen ? <Link href={href} className="mt-4 h-[52px] rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[15.5px] flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25">{t("hd.confirm", "Confirm Appointment")}<ArrowRight size={18} className="rtl:rotate-180" /></Link>
          : <span aria-disabled className="mt-4 h-[52px] rounded-2xl bg-slate-100 text-slate-400 font-extrabold text-[15.5px] flex items-center justify-center gap-2">{t("hd.confirm", "Confirm Appointment")}<ArrowRight size={18} className="rtl:rotate-180" /></span>}
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[12.5px] text-slate-600"><Lock size={14} className="text-emerald-600" />{t("hd.secure", "100% Secure & Trusted")}</p>
      </div>
    </section>
  );
}

function Highlights({ d, m }: { d: HospitalDetailData; m: M }) {
  const { t } = useLanguage();
  const rows: string[] = [];
  if (d.established) rows.push(`${t("hd.since", "Since")} ${d.established}`);
  if (m.beds > 0) rows.push(`${m.beds} ${t("hp.beds", "beds")}`);
  if (d.doctors.length > 0) rows.push(`${d.doctors.length} ${t("hd.c.docs", "doctors on Tshastho")}`);
  if (m.depts.length > 0) rows.push(`${m.depts.length} ${t("hp.depts", "departments")}`);
  if (m.services.length > 0) rows.push(`${m.services.length} ${t("hd.svcCount", "services")}`);
  if (d.branches.length > 1) rows.push(`${d.branches.length} ${t("hd.c.branches", "branches")}`);
  if (rows.length === 0) return null;
  return (
    <section className={`${panel} p-5 relative overflow-hidden`}>
      <SectionTitle icon={<Trophy size={18} />}>{t("hd.highlights", "Hospital Highlights")}</SectionTitle>
      <ul className="space-y-2.5 pe-[120px] min-h-[110px]">{rows.map((r) => <li key={r} className="flex items-center gap-2.5 text-[14.5px] font-semibold text-slate-800"><span className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><Check size={12} strokeWidth={3.5} /></span>{r}</li>)}</ul>
      <div className="absolute bottom-0 end-0 h-[150px] w-[140px] pointer-events-none"><Art src="/images/hosp/ward.webp" className="h-full w-full object-contain object-bottom" fallback={<Building2 size={64} className="absolute bottom-5 end-5 text-blue-100" />} /></div>
    </section>
  );
}

function Departments({ m, px, active, onPick }: { m: M; px: string; active: string; onPick: (n: string) => void }) {
  const { t } = useLanguage();
  if (m.depts.length === 0) return null;
  return (
    <section id={px + "departments"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<LayoutGrid size={18} />}>{t("hd.depts", "Our Departments")}</SectionTitle>
      <HScroll>
        {m.depts.map((n) => { const I = deptIcon(n); const on = active === n; return (
          <button key={n} type="button" onClick={() => onPick(on ? "" : n)} aria-pressed={on} className={`snap-start shrink-0 w-[96px] rounded-2xl border px-2 py-3 flex flex-col items-center gap-2 text-center transition active:scale-95 ${on ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/30" : "bg-gradient-to-b from-white to-sky-50 border-blue-50 text-slate-800 shadow-sm hover:border-blue-200"}`}>
            <span className={`h-12 w-12 rounded-full flex items-center justify-center shadow-inner ${on ? "bg-white/20 text-white" : "bg-gradient-to-b from-sky-100 to-blue-200 text-blue-600"}`}><I size={24} /></span>
            <span className="text-[12.5px] font-bold leading-tight line-clamp-2">{n}</span></button>); })}
      </HScroll>
      {active && <p className="mt-2 text-[12.5px] text-slate-500">{t("hd.deptHint", "Showing doctors of")} <b className="text-slate-700">{active}</b></p>}
    </section>
  );
}

function DoctorsBlock({ d, px, dept, setDept, hospitalName }: { d: HospitalDetailData; px: string; dept: string; setDept: (s: string) => void; hospitalName: string }) {
  const { t } = useLanguage();
  if (d.doctors.length === 0) return null;
  const list = dept ? d.doctors.filter((x) => (x.department || "").toLowerCase() === dept.toLowerCase()) : d.doctors;
  return (
    <section id={px + "doctors"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<Users size={18} />} right={<Link href={`/doctors?hospital=${encodeURIComponent(hospitalName)}`} className="shrink-0 text-[13px] font-bold text-blue-600 flex items-center gap-1">{t("hd.allDocs", "View All")}<ArrowRight size={14} className="rtl:rotate-180" /></Link>}>{t("hd.docs", "Our Expert Doctors")}</SectionTitle>
      {list.length === 0 ? <p className="text-sm text-slate-500 py-4">{t("hd.noDeptDocs", "No doctors listed for this department yet.")} <button type="button" onClick={() => setDept("")} className="text-blue-600 font-bold">{t("hd.showAll", "Show all")}</button></p> : (
        <div className="flex gap-3 overflow-x-auto snap-x pb-1 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[960px]:grid min-[960px]:grid-cols-4 min-[960px]:overflow-visible">
          {list.map((x) => (
            <Link key={x.id} href={`/doctors/${x.doctorId}`} className="snap-start shrink-0 w-[168px] min-[960px]:w-auto rounded-2xl bg-white border border-slate-100 shadow-[0_4px_18px_rgba(30,64,175,0.08)] overflow-hidden flex flex-col hover:shadow-[0_10px_28px_rgba(30,64,175,0.16)] transition">
              <div className="h-[124px] bg-gradient-to-b from-sky-100 to-white flex items-center justify-center overflow-hidden">
                {x.avatar ? <img src={x.avatar} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="h-16 w-16 rounded-full bg-blue-100 text-blue-600 text-2xl font-black flex items-center justify-center">{x.name.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="p-3 flex-1 flex flex-col">
                <p className="text-[14px] font-extrabold text-slate-900 leading-tight line-clamp-2">{drName(x.name)}</p>
                <p className="text-[12.5px] text-slate-500 mt-0.5 line-clamp-1">{x.designation || x.specialty}</p>
                {x.department && <p className="text-[11.5px] text-blue-600 font-semibold mt-0.5 line-clamp-1">{x.department}</p>}
                <div className="mt-1.5 flex items-center gap-2 text-[12.5px] text-slate-700 font-bold">
                  {x.reviews > 0 && <span className="inline-flex items-center gap-1"><Star size={13} className="text-amber-500 fill-amber-500" />{x.rating.toFixed(1)}</span>}
                  {x.fee > 0 && <span className="text-emerald-700">৳{x.fee.toFixed(0)}</span>}
                </div>
                <span className="mt-2.5 h-9 rounded-xl bg-blue-50 text-blue-700 text-[12.5px] font-bold flex items-center justify-center gap-1">{t("hd.bookDoc", "Book")}<ChevronRight size={14} className="rtl:rotate-180" /></span>
              </div>
            </Link>))}
        </div>)}
    </section>
  );
}

function Facilities({ m, px }: { m: M; px: string }) {
  const { t } = useLanguage();
  const [all, setAll] = useState(false);
  if (m.services.length === 0) return null;
  const list = all ? m.services : m.services.slice(0, 12);
  return (
    <section id={px + "facilities"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<Building2 size={18} />}>{t("hd.fac", "Our Facilities")}</SectionTitle>
      <div className="grid grid-cols-3 gap-2.5">
        {list.map((n) => { const I = svcIcon(n); return (
          <div key={n} className="rounded-2xl bg-gradient-to-b from-white to-sky-50 border border-blue-50 shadow-sm px-1.5 py-3 flex flex-col items-center gap-2 text-center">
            <span className="h-11 w-11 rounded-full bg-gradient-to-b from-sky-100 to-blue-200 text-blue-600 flex items-center justify-center"><I size={22} /></span>
            <span className="text-[12px] font-bold text-slate-800 leading-tight line-clamp-2">{n}</span></div>); })}
      </div>
      {m.services.length > 12 && <button type="button" onClick={() => setAll(!all)} className="mt-3 w-full h-10 rounded-full border border-blue-200 text-blue-700 text-[13.5px] font-bold">{all ? t("dd.less", "Show less") : `${t("hd.viewAll", "View All")} (${m.services.length})`}</button>}
    </section>
  );
}

function Locations({ d, px }: { d: HospitalDetailData; px: string }) {
  const { t } = useLanguage();
  return (
    <section id={px + "locations"} className={`${panel} p-5 scroll-mt-36`}>
      <SectionTitle icon={<MapPin size={18} />}>{d.branches.length > 1 ? `${t("hd.branches", "Branches")} (${d.branches.length})` : t("hd.location", "Location")}</SectionTitle>
      <div className="space-y-3">
        {d.branches.map((b) => (
          <div key={b.id} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold text-slate-900 text-[15.5px]">{b.name}</h3>
              {b.is24x7 && <span className="rounded-full bg-blue-100 text-blue-700 text-[11px] font-bold px-2.5 py-0.5">24/7</span>}
              {b.hasEmergency && <span className="rounded-full bg-red-100 text-red-700 text-[11px] font-bold px-2.5 py-0.5">{t("hp.emergency", "Emergency")}</span>}</div>
            <p className="mt-1.5 flex items-start gap-2 text-[13.5px] text-slate-600"><MapPin size={15} className="mt-0.5 text-blue-600 shrink-0" />{[b.address, b.area, b.city, b.district].filter(Boolean).join(", ")}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-slate-700">
              {b.bedCount != null && <span className="inline-flex items-center gap-1.5"><BedDouble size={14} className="text-slate-400" />{b.bedCount} {t("hp.beds", "beds")}</span>}
              {!b.is24x7 && b.openTime && b.closeTime && <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-slate-400" />{b.openTime} – {b.closeTime}</span>}
              {b.phone && <a href={`tel:${b.phone}`} className="inline-flex items-center gap-1.5 text-blue-700 font-semibold"><Phone size={14} />{b.phone}</a>}
              {b.emergencyPhone && <a href={`tel:${b.emergencyPhone}`} className="inline-flex items-center gap-1.5 text-red-600 font-semibold"><Siren size={14} />{b.emergencyPhone}</a>}
            </div>
            <a href={mapHref(b)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white border border-blue-200 text-[13.5px] font-bold text-blue-600"><Navigation size={14} />{t("hd.direction", "Get Direction")}</a>
              {b.latitude != null && b.longitude != null && (
                <iframe title="Map" loading="lazy" className="mt-3 h-44 w-full rounded-2xl border border-blue-100" src={`https://www.openstreetmap.org/export/embed.html?bbox=${b.longitude - 0.006}%2C${b.latitude - 0.004}%2C${b.longitude + 0.006}%2C${b.latitude + 0.004}&layer=mapnik&marker=${b.latitude}%2C${b.longitude}`} />
              )}
          </div>))}
      </div>
    </section>
  );
}

function ContactCard({ d, m }: { d: HospitalDetailData; m: M }) {
  const { t } = useLanguage();
  const btn = "shrink-0 h-10 px-4 rounded-full text-[13px] font-bold flex items-center gap-1.5";
  return (<>
    <section className={`${panel} p-5`}>
      <SectionTitle icon={<Headset size={18} />}>{t("hd.contact", "Contact Information")}</SectionTitle>
      <div className="space-y-3.5">
        {m.phone && <div className="flex items-center gap-3"><Phone size={18} className="text-blue-600 shrink-0" /><span className="flex-1 min-w-0 text-[14.5px] font-semibold text-slate-800 truncate">{m.phone}</span><a href={`tel:${m.phone}`} className={`${btn} bg-emerald-600 text-white shadow-md shadow-emerald-600/25`}>{t("hd.call", "Call Now")}</a></div>}
        {d.email && <div className="flex items-center gap-3"><Mail size={18} className="text-blue-600 shrink-0" /><span className="flex-1 min-w-0 text-[14.5px] font-semibold text-slate-800 truncate">{d.email}</span><a href={`mailto:${d.email}`} className={`${btn} bg-blue-50 border border-blue-100 text-blue-700`}>{t("hd.email", "Send Email")}</a></div>}
        {d.website && <div className="flex items-center gap-3"><Globe size={18} className="text-blue-600 shrink-0" /><span className="flex-1 min-w-0 text-[14.5px] font-semibold text-slate-800 truncate">{d.website.replace(/^https?:\/\//, "")}</span><a href={d.website} target="_blank" rel="noopener noreferrer" className={`${btn} bg-blue-50 border border-blue-100 text-blue-700`}>{t("hd.visit", "Visit")}</a></div>}
        {m.main && <div className="flex items-start gap-3"><MapPin size={18} className="text-blue-600 shrink-0 mt-1" /><span className="flex-1 min-w-0 text-[14px] text-slate-700 leading-snug">{m.full}</span><a href={mapHref(m.main)} target="_blank" rel="noopener noreferrer" className={`${btn} bg-blue-50 border border-blue-100 text-blue-700`}>{t("hd.direction", "Get Direction")}</a></div>}
        {!m.phone && !d.email && !d.website && !m.main && <p className="text-sm text-slate-500">{t("hd.noContact", "No contact details added yet.")}</p>}
      </div>
    </section>
    {m.emergencyPhone && (
      <section className="rounded-[24px] bg-gradient-to-r from-red-50 to-rose-100 border border-red-100 p-4 flex items-center gap-3.5 shadow-sm">
        <span className="h-14 w-14 shrink-0 rounded-full border-[3px] border-red-500 text-red-600 flex items-center justify-center"><Siren size={26} /></span>
        <div className="min-w-0 flex-1 leading-tight"><p className="text-[16px] font-black text-slate-900">{t("hd.helpline", "Emergency Helpline")}</p>{m.is247 && <p className="text-[12px] text-slate-600">24/7 {t("hp.emergency", "Emergency")}</p>}<a href={`tel:${m.emergencyPhone}`} className="text-[20px] font-black text-red-600 block truncate">{m.emergencyPhone}</a></div>
        <a href={`tel:${m.emergencyPhone}`} aria-label="Call emergency" className="h-11 w-11 shrink-0 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md"><Phone size={19} /></a>
      </section>)}
  </>);
}

/* ---------- the page ---------- */

/* ================= phone-only blocks ================= */
const DEPT_TINT = ["text-rose-500", "text-purple-600", "text-blue-600", "text-orange-500", "text-teal-600", "text-pink-500", "text-indigo-600", "text-emerald-600"];

function MHero({ d, onOpen }: { d: HospitalDetailData; onOpen: (i: number) => void }) {
  const { t } = useLanguage();
  const imgs = [d.cover, ...d.gallery].filter((x): x is string => !!x);
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement | null>(null);
  return (
    <div className="relative mx-3 mt-1 h-[214px] rounded-[26px] overflow-hidden bg-sky-100 shadow-[0_10px_30px_rgba(30,64,175,0.18)]">
      {imgs.length === 0 ? <Cover fallbackSrc="/images/hosp/hero.webp" wide className="absolute inset-0" /> : (
        <div ref={ref} onScroll={(e) => { const el = e.currentTarget; setI(Math.round(Math.abs(el.scrollLeft) / Math.max(1, el.clientWidth))); }} className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {imgs.map((u, k) => <button key={u + k} type="button" onClick={() => onOpen(k)} aria-label={`Photo ${k + 1}`} className="relative h-full w-full shrink-0 snap-center"><img src={u} alt="" className="absolute inset-0 h-full w-full object-cover" loading={k === 0 ? "eager" : "lazy"} /></button>)}
        </div>)}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/25 to-transparent" />
      {d.verified && <span className="absolute top-3 start-3 inline-flex items-center gap-1.5 h-8 ps-2 pe-3.5 rounded-full bg-emerald-600 text-white text-[13px] font-extrabold shadow-md"><span className="h-5 w-5 rounded-full bg-white text-emerald-600 flex items-center justify-center"><Check size={13} strokeWidth={3.5} /></span>{t("hd.verifiedHosp", "Verified Hospital")}</span>}
      {imgs.length > 1 && <span className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-black/55 text-white text-[12.5px] font-bold"><ImageIcon size={14} />{i + 1} / {imgs.length}</span>}
    </div>
  );
}

function MInfo({ d, m }: { d: HospitalDetailData; m: M }) {
  const { t } = useLanguage();
  const top = d.rating >= 4.5 && d.reviews >= 3;
  const cand: { I: typeof BedDouble; v: string; l: string; c: string }[] = [];
  if (m.beds > 0) cand.push({ I: BedDouble, v: `${m.beds}${m.beds >= 100 ? "+" : ""}`, l: t("hp.beds", "Beds"), c: "text-blue-600" });
  if (d.doctors.length > 0) cand.push({ I: Users, v: String(d.doctors.length), l: t("hd.tDoctors", "Doctors"), c: "text-blue-600" });
  if (m.emergency) cand.push({ I: Siren, v: m.is247 ? "24/7" : t("hd.tYes", "Yes"), l: t("hp.emergency", "Emergency"), c: "text-red-500" });
  if (d.established) cand.push({ I: Trophy, v: String(d.established), l: t("hd.tSince", "Established"), c: "text-amber-500" });
  if (m.depts.length > 0) cand.push({ I: LayoutGrid, v: String(m.depts.length), l: t("hd.tDepts", "Departments"), c: "text-emerald-600" });
  if (m.services.length > 0) cand.push({ I: Building2, v: String(m.services.length), l: t("hd.tServices", "Services"), c: "text-indigo-600" });
  if (d.branches.length > 1) cand.push({ I: MapPin, v: String(d.branches.length), l: t("hd.tBranches", "Branches"), c: "text-teal-600" });
  const stats = cand.slice(0, 4);
  return (<>
    <section className="relative z-10 mx-3 -mt-10 rounded-[24px] bg-white border border-slate-100 shadow-[0_10px_34px_rgba(30,64,175,0.14)] p-4">
      <div className="flex items-start gap-3.5">
        <span className="h-[74px] w-[74px] shrink-0 rounded-2xl border border-slate-100 bg-gradient-to-b from-sky-50 to-blue-100 flex items-center justify-center overflow-hidden shadow-sm">{d.logo ? <img src={d.logo} alt="" className="h-full w-full object-cover" /> : <Building2 size={34} className="text-blue-600" />}</span>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-start gap-1.5 text-[20px] leading-tight font-black text-slate-900"><span>{d.name}</span>{d.verified && <BadgeCheck size={20} className="text-blue-600 shrink-0 mt-0.5" />}</h1>
          <p className="mt-1.5 flex items-center gap-2 flex-wrap text-[13px]">
            {d.reviews > 0 ? (<span className="inline-flex items-center gap-1"><Star size={16} className="text-amber-400 fill-amber-400" /><b className="text-[15px] text-slate-900">{d.rating.toFixed(1)}</b><span className="text-slate-600">({d.reviews.toLocaleString("en")} {t("hp.reviews", "reviews")})</span></span>) : <span className="text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}
            {top && <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-emerald-100 text-emerald-700 text-[11.5px] font-extrabold"><Trophy size={12} />{t("hp.topRated", "Top Rated")}</span>}
          </p>
          {(m.full || m.place) && <p className="mt-1.5 flex items-start gap-1.5 text-[13px] text-slate-700"><MapPin size={15} className="mt-0.5 text-blue-600 shrink-0" /><span>{m.full || m.place}</span></p>}
        </div>
      </div>
    </section>
    {stats.length > 0 && <div className={`mx-3 mt-3 grid gap-2 ${stats.length >= 4 ? "grid-cols-4" : stats.length === 3 ? "grid-cols-3" : stats.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
      {stats.map(({ I, v, l, c }) => (
        <div key={l} className="rounded-2xl bg-white border border-slate-100 shadow-[0_4px_16px_rgba(30,64,175,0.08)] py-2.5 px-1 flex flex-col items-center text-center min-w-0">
          <I size={22} className={c} /><b className="mt-1 text-[16px] leading-none text-slate-900">{v}</b><span className="mt-1 text-[11px] font-semibold text-slate-600 leading-tight truncate max-w-full">{l}</span>
        </div>))}
    </div>}
  </>);
}

function MAbout({ d }: { d: HospitalDetailData }) {
  const { t } = useLanguage();
  const [more, setMore] = useState(false);
  const long = (d.about || "").length > 180;
  return (
    <section id="m-overview" className={`${panel} p-4 scroll-mt-36`}>
      <SectionTitle icon={<Info size={18} />}>{t("hd.about", "About This Hospital")}</SectionTitle>
      {d.about ? (<>
        <p className={`text-[14px] leading-relaxed text-slate-700 whitespace-pre-line ${more || !long ? "" : "line-clamp-4"}`}>{d.about}</p>
        {long && <button type="button" onClick={() => setMore(!more)} className="mt-1 text-[14px] font-bold text-blue-600 inline-flex items-center gap-1">{more ? t("dd.less", "Show less") : t("dd.readMore", "Read More")}{more ? <ChevronDown size={15} className="rotate-180" /> : <ArrowRight size={15} className="rtl:rotate-180" />}</button>}
      </>) : <p className="text-sm text-slate-500">{t("hd.noAbout", "This hospital has not added a description yet.")}</p>}
      {d.tourVideoUrl && <a href={d.tourVideoUrl} target="_blank" rel="noopener noreferrer" className="mt-3 h-11 rounded-2xl bg-blue-50 text-blue-700 font-bold text-[14px] flex items-center justify-center gap-2"><Play size={16} className="fill-blue-600" />{t("hd.tour", "Watch Hospital Tour")}</a>}
    </section>
  );
}

function MDepts({ m, active, onPick }: { m: M; active: string; onPick: (n: string) => void }) {
  const { t } = useLanguage();
  const [all, setAll] = useState(false);
  if (m.depts.length === 0) return null;
  const over = m.depts.length > 8;
  const list = all || !over ? m.depts : m.depts.slice(0, 7);
  return (
    <section id="m-departments" className={`${panel} p-4 scroll-mt-36`}>
      <SectionTitle icon={<LayoutGrid size={18} />} right={over ? <button type="button" onClick={() => setAll(!all)} className="shrink-0 text-[13px] font-bold text-blue-600 flex items-center gap-1">{all ? t("hd.less", "Show less") : t("hd.viewAll", "View All")}<ArrowRight size={14} className="rtl:rotate-180" /></button> : undefined}>{t("hd.depts", "Our Departments")}</SectionTitle>
      <div className="grid grid-cols-4 gap-2">
        {list.map((n, k) => { const I = deptIcon(n); const on = active === n; return (
          <button key={n} type="button" onClick={() => onPick(on ? "" : n)} aria-pressed={on} className={`rounded-2xl border min-h-[78px] px-1 py-2 flex flex-col items-center justify-center gap-1.5 text-center transition active:scale-95 ${on ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/30" : "bg-gradient-to-b from-white to-sky-50 border-blue-100 text-slate-800"}`}>
            <I size={26} className={on ? "text-white" : DEPT_TINT[k % DEPT_TINT.length]} /><span className="text-[11px] tracking-tight font-bold leading-tight line-clamp-2 max-w-full">{n}</span></button>); })}
        {over && !all && <button type="button" onClick={() => setAll(true)} className="rounded-2xl border border-blue-100 bg-gradient-to-b from-white to-sky-50 min-h-[78px] px-1 py-2 flex flex-col items-center justify-center gap-1.5 text-slate-800 active:scale-95"><span className="text-blue-600 text-2xl leading-none font-black tracking-widest">•••</span><span className="text-[11.5px] font-bold">{t("hd.more", "More")}</span></button>}
      </div>
      {active && <p className="mt-2 text-[12.5px] text-slate-500">{t("hd.deptHint", "Showing doctors of")} <b className="text-slate-700">{active}</b></p>}
    </section>
  );
}

function MEmergency({ m }: { m: M }) {
  const { t } = useLanguage();
  const num = m.emergencyPhone || (m.emergency ? m.phone : "");
  if (!m.emergency && !m.emergencyPhone) return null;
  return (
    <section className="rounded-[22px] bg-gradient-to-r from-blue-700 to-blue-500 text-white p-3.5 flex items-center gap-3 shadow-[0_10px_28px_rgba(30,64,175,0.28)]">
      <span className="h-12 w-12 shrink-0 rounded-full bg-white/15 border border-white/30 flex items-center justify-center"><Siren size={24} /></span>
      <div className="min-w-0 flex-1 leading-tight"><p className="text-[15.5px] font-black">{t("hd.needEr", "Need Emergency Care?")}</p><p className="text-[12.5px] text-blue-100 mt-0.5">{t("hd.erSub", "Get immediate medical support")}</p></div>
      {num && <a href={`tel:${num}`} className="shrink-0 h-11 px-4 rounded-full bg-white text-blue-700 font-extrabold text-[13.5px] flex items-center gap-1.5 shadow-md active:scale-95"><Phone size={16} className="fill-blue-600" />{t("hd.callNow", "Call Now")}</a>}
    </section>
  );
}

export default function HospitalDetail({ data: d }: { data: HospitalDetailData }) {
  const { t } = useLanguage();
  const m = useModel(d);
  const saved = useSavedHospitals();
  const [dDept, setDDept] = useState("");
  const [mDept, setMDept] = useState("");
  const [tab, setTab] = useState("overview");
  const [hotline, setHotline] = useState("");
  const [photo, setPhoto] = useState<number | null>(null);
  const [heroPhoto, setHeroPhoto] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const router = useRouter();
  const { user } = useAuth();
  const hasNav = user?.role === "CUSTOMER";
  const share = async () => {
    const url = window.location.href;
    try { if (navigator.share) { await navigator.share({ title: d.name, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); setToast(t("hd.copied", "Link copied")); } catch { setToast(url); }
    setTimeout(() => setToast(""), 2200);
  };
  const lock = useRef(0);
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const years = d.established ? new Date().getFullYear() - d.established : 0;

  const tabs = [
    { id: "overview", label: t("hd.tabOverview", "Overview"), Icon: Info, show: true },
    { id: "departments", label: t("hd.tabDepts", "Departments"), Icon: LayoutGrid, show: m.depts.length > 0 },
    { id: "doctors", label: t("hd.tabDocs", "Doctors"), Icon: Users, show: d.doctors.length > 0 },
    { id: "facilities", label: t("hd.tabFac", "Facilities"), Icon: Building2, show: m.services.length > 0 },
    { id: "gallery", label: t("hd.tabGallery", "Gallery"), Icon: ImageIcon, show: d.gallery.length > 0 },
    { id: "reviews", label: t("hd.tabReviews", "Reviews"), Icon: Star, show: true },
    { id: "locations", label: d.branches.length > 1 ? t("hd.branches", "Branches") : t("hd.tabLoc", "Location"), Icon: MapPin, show: true },
    { id: "faqs", label: t("hd.tabFaqs", "FAQs"), Icon: HelpCircle, show: true },
  ].filter((x) => x.show);
  const tabKey = tabs.map((x) => x.id).join(",");

  useEffect(() => { fetch("/api/settings/public").then((r) => r.json()).then((x) => { if (x?.hotlineNumber) setHotline(String(x.hotlineNumber)); }).catch(() => {}); }, []);
  useEffect(() => { fetch(`/api/hospitals/${d.id}/view`, { method: "POST", keepalive: true }).catch(() => {}); }, [d.id]);

  // the element of the tree (phone / desktop) that is actually on screen
  const vis = (id: string) => ["d-", "m-"].map((p) => document.getElementById(p + id)).find((e) => e && e.offsetParent !== null) || null;
  useEffect(() => { // open on #book etc.
    const h = window.location.hash.replace("#", ""); if (!h) return;
    const tm = setTimeout(() => vis(h)?.scrollIntoView({ block: "start" }), 250); return () => clearTimeout(tm);
  }, []); // eslint-disable-line
  useEffect(() => {
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      if (Date.now() < lock.current) return;
      let cur = tabs[0].id; for (const x of tabs) { const el = vis(x.id); if (el && el.getBoundingClientRect().top <= 170) cur = x.id; }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) cur = tabs[tabs.length - 1].id;
      setTab(cur); }); };
    window.addEventListener("scroll", on, { passive: true }); return () => { window.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [tabKey]); // eslint-disable-line
  useEffect(() => { const el = tabsRef.current?.querySelector(`[data-tab="${tab}"]`) as HTMLElement | null; if (el && tabsRef.current) tabsRef.current.scrollTo({ left: el.offsetLeft - 16, behavior: "smooth" }); }, [tab]);
  const jump = (id: string) => { lock.current = Date.now() + 900; setTab(id); vis(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const TabBar = ({ stickyTop, mobile = false }: { stickyTop: string; mobile?: boolean }) => (
    <div className={mobile ? "py-1.5" : `sticky ${stickyTop} z-40 py-2`}>
      <div ref={tabsRef} className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-full">
        {tabs.map(({ id, label, Icon }) => <button key={id} data-tab={id} type="button" onClick={() => jump(id)} className={`shrink-0 ${mobile ? "h-10 px-4 text-[13.5px]" : "h-11 px-4 text-[14px] gap-2"} rounded-full font-bold flex items-center border transition ${tab === id ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/25" : "bg-white border-slate-200 text-slate-800"}`}>{!mobile && <Icon size={16} className={tab === id ? "" : "text-blue-600"} />}{label}</button>)}
      </div>
    </div>);

  const heart = (cls: string) => <button type="button" onClick={() => saved.toggle(d.id)} aria-pressed={saved.has(d.id)} aria-label={saved.has(d.id) ? t("hp.unsave", "Remove from saved hospitals") : t("hp.save", "Save hospital")} className={`${cls} rounded-full bg-white/90 shadow flex items-center justify-center active:scale-90 transition`}><Heart size={21} className={saved.has(d.id) ? "text-red-500 fill-red-500" : "text-slate-500"} /></button>;
  const meta = (cls: string) => (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${cls}`}>
      {d.reviews > 0 && <span className="inline-flex items-center gap-1.5 font-semibold"><Star size={18} className="text-amber-400 fill-amber-400" /><b className="text-[1.15em]">{d.rating.toFixed(1)}</b><span className="text-white/85">({d.reviews} {d.reviews === 1 ? t("hp.review", "Review") : t("hp.reviews", "Reviews")})</span></span>}
      {d.views > 0 && <span className="inline-flex items-center gap-1.5 font-semibold text-white/95"><Eye size={16} className="text-sky-200" />{d.views >= 1000 ? `${(d.views / 1000).toFixed(d.views >= 10000 ? 0 : 1)}K` : d.views} {t("hd.views", "Views")}</span>}
      {m.emergency && <span className="inline-flex items-center gap-1.5 font-semibold text-white/95"><Siren size={16} className="text-emerald-300" />{m.is247 ? "24/7 " : ""}{t("hp.emergency", "Emergency")}</span>}
    </div>);
  const title = (
    <h1 className="flex items-center gap-2 text-white font-black leading-[1.08]"><span>{d.name}</span>{d.verified && <BadgeCheck className="text-sky-300 shrink-0" size={26} />}</h1>
  );
  const laurel = (cls: string) => years >= 1 ? (
    <div className={`${cls} rounded-full bg-blue-950/45 backdrop-blur-sm border-2 border-amber-300/70 text-center flex flex-col items-center justify-center text-white shadow-lg`} aria-label={`${years}+ ${t("hd.yrs", "Years of Excellence")}`}>
      <span className="text-[1.7em] leading-none font-black text-amber-200">{years}+</span><span className="text-[0.62em] font-bold leading-tight mt-0.5">{t("hd.yrs1", "Years")}<br />{t("hd.yrs2", "of Excellence")}</span></div>) : null;
  const pair = m.depts.length > 0 && m.services.length > 0;

  return (<>
    {photo != null && <Lightbox images={d.gallery} index={photo} onClose={() => setPhoto(null)} onIndex={setPhoto} />}
    {/* ================= DESKTOP ================= */}
    <div className="hidden min-[960px]:block min-h-screen" style={bg}>
      <main className="max-w-[1500px] mx-auto px-6 xl:px-8 pt-5 pb-10">
        <section className="relative rounded-[30px] overflow-hidden min-h-[300px] shadow-[0_18px_50px_rgba(30,64,175,0.28)]">
          <Cover src={d.cover} fallbackSrc="/images/hosp/hero.webp" wide className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-r from-blue-950/95 via-blue-900/70 to-blue-900/10 rtl:bg-gradient-to-l" />
          {heart("absolute top-5 end-5 z-10 h-12 w-12")}
          <div className="relative z-10 p-9 max-w-[780px] flex flex-col justify-end min-h-[300px]">
            <Link href="/hospitals" className="mb-auto self-start text-[13px] font-bold text-white/90 hover:text-white flex items-center gap-1.5"><ChevronRight data-rtl-flip="" size={15} className="rotate-180 rtl:rotate-0" />{t("hd.all", "All hospitals")}</Link>
            <div className="flex flex-wrap gap-2 mb-3">
              {d.verified && <span className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-emerald-500 text-white text-[12.5px] font-extrabold shadow"><ShieldCheck size={15} />{t("hd.verifiedHosp", "Verified Hospital")}</span>}
            </div>
            <div className="text-[44px]">{title}</div>
            {d.nameBn && <p className="text-white/80 text-[15px] mt-0.5">{d.nameBn}</p>}
            <p className="mt-1 text-[19px] font-semibold text-sky-100">{typeLabel(d.type)}</p>
            {meta("mt-3 text-[15px] text-white")}
            {m.full && <p className="mt-2.5 flex items-center gap-2 text-[14px] text-white/90"><MapPin size={16} className="text-emerald-300" />{m.full}</p>}
          </div>
          {laurel("absolute z-10 top-[88px] end-9 h-[124px] w-[124px] text-[15px]")}
          {d.logo && <img src={d.logo} alt="" className="absolute z-10 bottom-8 end-8 h-24 w-24 rounded-3xl object-cover bg-white ring-4 ring-white/80 shadow-xl" />}
        </section>

        <TabBar stickyTop="top-[84px]" />

        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
          <div className="space-y-5 min-w-0">
            <About d={d} m={m} px="d-" onPhoto={setPhoto} />
            <div className={`grid gap-5 ${pair ? "grid-cols-2" : ""}`}>
              <Departments m={m} px="d-" active={dDept} onPick={setDDept} />
              <Facilities m={m} px="d-" />
            </div>
            <DoctorsBlock d={d} px="d-" dept={dDept} setDept={setDDept} hospitalName={d.name} />
            <Reviews d={d} px="d-" />
            <Gallery d={d} px="d-" onPhoto={setPhoto} />
            <Locations d={d} px="d-" />
            <Faqs d={d} m={m} px="d-" />
          </div>
          <aside className="space-y-5">
            <BookingCard d={d} m={m} px="d-" />
            <>{d.isListing && (
          <div className="mb-3 rounded-2xl border border-blue-100 bg-blue-50 p-3 text-[13px] text-blue-800">
            {t("hd.listing", "Information listing: this hospital is listed by Tshastho. Online booking is not available, please call the hospital directly.")}
          </div>
        )}{d.isListing && <ClaimHospital hospitalId={d.id} hospitalName={d.name} />}<ContactCard d={d} m={m} /></>
            <Highlights d={d} m={m} />
          </aside>
        </div>
        <div className="mt-8"><TrustStrip hotline={hotline} /></div>
      </main>
    </div>

    {/* ================= PHONE ================= */}
    <div className="min-[960px]:hidden min-h-screen overflow-x-hidden" style={bg}>
      {heroPhoto != null && <Lightbox images={[d.cover, ...d.gallery].filter((x): x is string => !!x)} index={heroPhoto} onClose={() => setHeroPhoto(null)} onIndex={setHeroPhoto} />}
      <header className="sticky top-16 z-40 h-14 px-3 flex items-center gap-2 bg-white/90 backdrop-blur-md border-b border-slate-200/60">
        <button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push("/hospitals"); }} aria-label={t("hd.back", "Back")} className="h-10 w-10 rounded-full flex items-center justify-center text-slate-900 active:bg-slate-100"><ArrowLeft size={22} className="rtl:rotate-180" /></button>
        <h1 className="flex-1 min-w-0 truncate text-[18px] font-extrabold text-slate-900">{t("hd.pageTitle", "Hospital Details")}</h1>
        <button type="button" onClick={share} aria-label={t("hd.share", "Share")} className="h-10 w-10 rounded-full bg-white border border-slate-100 shadow-sm flex items-center justify-center text-blue-700 active:scale-90"><Share2 size={19} /></button>
        <button type="button" onClick={() => saved.toggle(d.id)} aria-pressed={saved.has(d.id)} aria-label={saved.has(d.id) ? t("hp.unsave", "Remove from saved hospitals") : t("hp.save", "Save hospital")} className="h-10 w-10 rounded-full bg-white border border-red-100 shadow-sm flex items-center justify-center active:scale-90"><Heart size={20} className={saved.has(d.id) ? "text-red-500 fill-red-500" : "text-red-500"} /></button>
      </header>
      {toast && <div role="status" className="fixed top-16 inset-x-0 z-[60] flex justify-center pointer-events-none"><span className="px-4 py-2 rounded-full bg-slate-900 text-white text-[13px] font-semibold shadow-lg">{toast}</span></div>}
      <MHero d={d} onOpen={setHeroPhoto} />
      <MInfo d={d} m={m} />
      <div className="sticky top-14 z-40 mt-2 -mb-1 px-3 bg-gradient-to-b from-[#e8f1ff] via-[#e8f1ff]/95 to-transparent"><TabBar stickyTop="top-0" mobile /></div>
      <div className="px-3 mt-2 space-y-3.5 pb-6">
        <MAbout d={d} />
        <MDepts m={m} active={mDept} onPick={setMDept} />
        <MEmergency m={m} />
        <DoctorsBlock d={d} px="m-" dept={mDept} setDept={setMDept} hospitalName={d.name} />
        <Facilities m={m} px="m-" />
        <Gallery d={d} px="m-" onPhoto={setPhoto} />
        <Reviews d={d} px="m-" />
        <Locations d={d} px="m-" />
        <Faqs d={d} m={m} px="m-" />
        <>{d.isListing && (
          <div className="mb-3 rounded-2xl border border-blue-100 bg-blue-50 p-3 text-[13px] text-blue-800">
            {t("hd.listing", "Information listing: this hospital is listed by Tshastho. Online booking is not available, please call the hospital directly.")}
          </div>
        )}{d.isListing && <ClaimHospital hospitalId={d.id} hospitalName={d.name} />}<ContactCard d={d} m={m} /></>
        <TrustStrip hotline={hotline} />
      </div>
      <div className={hasNav ? "h-[148px]" : "h-[84px]"} aria-hidden />
      <div className={`fixed inset-x-0 z-40 px-3 pt-2 pb-3 bg-gradient-to-t from-[#f4f8ff] via-[#f4f8ff]/95 to-transparent ${hasNav ? "bottom-[72px]" : "bottom-0 pb-[max(12px,env(safe-area-inset-bottom))]"}`}>
        {d.doctors.length > 0
          ? <Link href={`/hospitals/${d.slug}/book`} className="h-[54px] rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16.5px] flex items-center justify-center gap-2.5 shadow-[0_10px_26px_rgba(5,150,105,0.35)] active:scale-[0.99]"><CalendarDays size={21} />{t("hd.book", "Book Appointment")}<ArrowRight size={19} className="rtl:rotate-180" /></Link>
          : m.phone ? <a href={`tel:${m.phone}`} className="h-[54px] rounded-full bg-gradient-to-r from-blue-700 to-blue-500 text-white font-extrabold text-[16.5px] flex items-center justify-center gap-2.5 shadow-lg"><Phone size={20} />{m.phone}</a> : null}
      </div>
      <PatientBottomNav active={null} />
    </div>
  </>);
}
