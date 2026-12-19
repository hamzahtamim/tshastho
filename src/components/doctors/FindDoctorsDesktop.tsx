"use client";
import { useEffect, useState } from "react";
import { cleanSpecialty, isJunkSpecialty } from "@/lib/public-premium";
import Link from "next/link";
import { Search, MapPin, User, Calendar, Video, Briefcase, Star, Building2, Filter, RefreshCw, LayoutGrid, List, ChevronDown, ChevronRight, Headset, ShieldCheck, Stethoscope } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";
import DesktopNav from "./DesktopNav";
import { Art } from "./art";

export type DocFilters = {
  name: string; specialty: string; city: string; gender: string; minExp: string; minRating: string;
  online: boolean; mode: "all" | "booking" | "directory"; sort: string; minFee: string; maxFee: string; hospital: string;
};
export const EMPTY_FILTERS: DocFilters = { name: "", specialty: "", city: "", gender: "", minExp: "", minRating: "", online: false, mode: "all", sort: "rating", minFee: "", maxFee: "", hospital: "" };

const CITIES = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];
const COMMON_SPECIALTIES = ["General Physician", "Medicine Specialist", "Cardiologist", "Gynecologist", "Pediatrician", "Dermatologist", "Orthopedic", "Neurologist", "ENT", "Eye Specialist", "Psychiatrist", "Dentist"];

// BN/EN: the dd.* keys used below are absent from src/i18n dictionaries
// (only dd.navSearch exists in bn), so t() fell back to English in Bangla.
// Local EN/BN pairs keep English pure English and Bangla pure Bangla
// (proper nouns - doctor/hospital names - stay as stored). Other locales
// keep the previous English fallback.
const SPEC_BN: Record<string, string> = {
  "general physician": "সাধারণ চিকিৎসক", "family medicine": "পারিবারিক চিকিৎসা",
  "medicine specialist": "মেডিসিন বিশেষজ্ঞ", "internal medicine": "মেডিসিন বিশেষজ্ঞ", "medicine": "মেডিসিন",
  "cardiologist": "হৃদরোগ বিশেষজ্ঞ", "cardiology": "হৃদরোগ",
  "gynecologist": "স্ত্রীরোগ বিশেষজ্ঞ", "gynaecologist": "স্ত্রীরোগ বিশেষজ্ঞ",
  "obstetrician": "প্রসূতি বিশেষজ্ঞ", "gynecology": "স্ত্রীরোগ", "gynaecology": "স্ত্রীরোগ",
  "pediatrician": "শিশু বিশেষজ্ঞ", "paediatrician": "শিশু বিশেষজ্ঞ", "pediatrics": "শিশুরোগ", "paediatrics": "শিশুরোগ",
  "neonatologist": "নবজাতক বিশেষজ্ঞ", "dermatologist": "চর্মরোগ বিশেষজ্ঞ", "dermatology": "চর্মরোগ",
  "orthopedic": "অর্থোপেডিক বিশেষজ্ঞ", "orthopaedic": "অর্থোপেডিক বিশেষজ্ঞ",
  "orthopedic surgeon": "অর্থোপেডিক সার্জন", "orthopaedic surgeon": "অর্থোপেডিক সার্জন",
  "neurologist": "স্নায়ুরোগ বিশেষজ্ঞ", "neurology": "স্নায়ুরোগ", "neurosurgeon": "স্নায়ু সার্জন",
  "ent": "নাক, কান ও গলা বিশেষজ্ঞ", "ent specialist": "নাক, কান ও গলা বিশেষজ্ঞ",
  "ear nose throat": "নাক, কান ও গলা বিশেষজ্ঞ",
  "eye specialist": "চক্ষু বিশেষজ্ঞ", "ophthalmologist": "চক্ষু বিশেষজ্ঞ", "ophthalmology": "চক্ষুরোগ",
  "psychiatrist": "মানসিক রোগ বিশেষজ্ঞ", "psychiatry": "মানসিক রোগ", "psychologist": "মনোবিজ্ঞানী",
  "dentist": "দন্ত চিকিৎসক", "dental": "দন্ত চিকিৎসা", "dental surgeon": "দন্ত সার্জন", "orthodontist": "অর্থোডন্টিস্ট",
  "urologist": "মূত্ররোগ বিশেষজ্ঞ", "urology": "মূত্ররোগ", "nephrologist": "কিডনি বিশেষজ্ঞ", "nephrology": "কিডনি রোগ",
  "gastroenterologist": "পরিপাকতন্ত্র বিশেষজ্ঞ", "gastroenterology": "পরিপাকতন্ত্র",
  "hepatologist": "লিভার বিশেষজ্ঞ", "endocrinologist": "হরমোন ও ডায়াবেটিস বিশেষজ্ঞ",
  "diabetologist": "ডায়াবেটিস বিশেষজ্ঞ", "diabetes": "ডায়াবেটিস",
  "pulmonologist": "বক্ষব্যাধি বিশেষজ্ঞ", "chest specialist": "বক্ষব্যাধি বিশেষজ্ঞ",
  "oncologist": "ক্যানসার বিশেষজ্ঞ", "oncology": "ক্যানসার", "cancer specialist": "ক্যানসার বিশেষজ্ঞ",
  "surgeon": "সার্জন", "general surgeon": "জেনারেল সার্জন", "general surgery": "জেনারেল সার্জারি",
  "plastic surgeon": "প্লাস্টিক সার্জন", "cardiac surgeon": "হৃদরোগ সার্জন",
  "pediatric surgeon": "শিশু সার্জন", "paediatric surgeon": "শিশু সার্জন",
  "vascular surgeon": "রক্তনালী সার্জন", "colorectal surgeon": "কোলোরেক্টাল সার্জন",
  "breast surgeon": "স্তন সার্জন", "maxillofacial surgeon": "মুখ ও চোয়াল সার্জন",
  "anesthesiologist": "অ্যানেস্থেশিয়া বিশেষজ্ঞ", "anaesthesiologist": "অ্যানেস্থেশিয়া বিশেষজ্ঞ",
  "radiologist": "রেডিওলজি বিশেষজ্ঞ", "pathologist": "প্যাথলজি বিশেষজ্ঞ",
  "physiotherapist": "ফিজিওথেরাপিস্ট", "physiotherapy": "ফিজিওথেরাপি",
  "nutritionist": "পুষ্টিবিদ", "dietitian": "পুষ্টিবিদ", "dietician": "পুষ্টিবিদ",
  "hematologist": "রক্তরোগ বিশেষজ্ঞ", "haematologist": "রক্তরোগ বিশেষজ্ঞ",
  "rheumatologist": "বাতরোগ বিশেষজ্ঞ", "fertility specialist": "বন্ধ্যাত্ব বিশেষজ্ঞ",
  "homeopath": "হোমিওপ্যাথি চিকিৎসক", "homeopathy": "হোমিওপ্যাথি",
  "ayurvedic": "আয়ুর্বেদিক চিকিৎসক", "emergency medicine": "জরুরি চিকিৎসা",
  "critical care": "ক্রিটিক্যাল কেয়ার বিশেষজ্ঞ", "infectious disease": "সংক্রামক রোগ বিশেষজ্ঞ",
  "allergy specialist": "অ্যালার্জি বিশেষজ্ঞ", "sports medicine": "ক্রীড়া চিকিৎসা",
  "geriatrician": "বয়স্ক রোগ বিশেষজ্ঞ", "sexologist": "যৌনরোগ বিশেষজ্ঞ",
};
const CITY_BN: Record<string, string> = {
  "dhaka": "ঢাকা", "chattogram": "চট্টগ্রাম", "chittagong": "চট্টগ্রাম", "rajshahi": "রাজশাহী",
  "khulna": "খুলনা", "barishal": "বরিশাল", "barisal": "বরিশাল", "sylhet": "সিলেট",
  "rangpur": "রংপুর", "mymensingh": "ময়মনসিংহ", "cumilla": "কুমিল্লা", "comilla": "কুমিল্লা",
  "narayanganj": "নারায়ণগঞ্জ", "gazipur": "গাজীপুর", "cox's bazar": "কক্সবাজার", "coxs bazar": "কক্সবাজার",
  "jashore": "যশোর", "jessore": "যশোর", "bogura": "বগুড়া", "bogra": "বগুড়া",
  "dinajpur": "দিনাজপুর", "tangail": "টাঙ্গাইল", "faridpur": "ফরিদপুর", "noakhali": "নোয়াখালী",
  "pabna": "পাবনা", "kushtia": "কুষ্টিয়া", "brahmanbaria": "ব্রাহ্মণবাড়িয়া",
  "sirajganj": "সিরাজগঞ্জ", "kishoreganj": "কিশোরগঞ্জ", "jamalpur": "জামালপুর",
  "bangladesh": "বাংলাদেশ",
};
const reverse = (m: Record<string, string>) => { const r: Record<string, string> = {}; for (const [en, bn] of Object.entries(m)) if (!(bn in r)) r[bn] = en.replace(/\b\w/g, (c) => c.toUpperCase()); return r; };
const SPEC_EN = reverse(SPEC_BN);
const CITY_EN = reverse(CITY_BN);

function useFindDoctorsLang() {
  const { locale } = useLanguage();
  const bn = locale === "bn";
  const L = (en: string, bnText: string) => tr6(locale, bnText, en);
  const num = (v: string | number) => (bn ? String(v).replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(v));
  const spec = (s?: string | null) => {
    if (!s) return s || "";
    const hit = SPEC_BN[String(s).trim().toLowerCase()];
    return bn ? hit || s : SPEC_EN[String(s).trim()] || s;
  };
  // Typed/picked Bangla specialty label -> stored English filter value.
  const specValue = (v: string) => SPEC_EN[v.trim()] || v;
  const city = (c?: string | null) => {
    if (!c) return c || "";
    const hit = CITY_BN[String(c).trim().toLowerCase()];
    return bn ? hit || c : CITY_EN[String(c).trim()] || c;
  };
  // Hospital/chamber names are proper nouns; only exact city/district parts translate.
  const placeLabel = (p?: string | null) => (p ? String(p).split(",").map((part) => city(part.trim())).join(", ") : "");
  return { bn, L, num, spec, specValue, city, placeLabel };
}


const field = "w-full h-11 px-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500";
const lbl = "flex items-center gap-2 text-sm font-bold text-slate-800 mb-2";

function DoctorCard({ doc, list }: { doc: any; list: boolean }) {
  const { L, num, spec, placeLabel } = useFindDoctorsLang();
  const claimed = !!doc.isClaimed;
  const verified = claimed && doc.verificationStatus === "VERIFIED";
  const rating = Number(doc.averageRating || 0);
  const place = doc.hospitalAffiliation || doc.chamberAddress || doc.district || "";
  return (
    <article className={`group relative bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-4 flex ${list ? "flex-row items-center gap-5" : "flex-col gap-3"} hover:shadow-[0_14px_40px_rgba(30,64,175,0.16)] transition`}>
      <Link href={`/doctors/${doc.id}`} className="absolute inset-0 rounded-3xl" aria-label={`${L("Dr.", "ডা.")} ${doc.displayName}`} />
      <div className={`flex gap-4 min-w-0 ${list ? "flex-1" : ""}`}>
        <div className="w-[104px] h-[124px] shrink-0 rounded-2xl overflow-hidden bg-gradient-to-br from-sky-100 to-blue-50 flex items-center justify-center ring-1 ring-blue-100">
          {(doc.photoUrl || doc.user?.avatarUrl) ? <img src={doc.photoUrl || doc.user.avatarUrl} alt="" className="w-full h-full object-cover" /> : <User className="text-blue-500" size={44} />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <h2 className="text-[17px] leading-snug font-extrabold text-slate-900 line-clamp-2">{L("Dr.", "ডা.")} {doc.displayName}</h2>
          </div>
          <p className="text-sm font-semibold text-blue-700 mt-0.5 truncate">{spec(cleanSpecialty(doc.specialty))}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {verified && <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-full"><ShieldCheck size={12} />{L("Verified", "যাচাইকৃত")}</span>}
            {!claimed && <span className="text-[10px] uppercase tracking-wide text-slate-400">{L("Directory listing", "ডিরেক্টরি তালিকা")}</span>}
          </div>
          <div className="mt-2 space-y-1 text-[13px] text-slate-600">
            {claimed && (doc.totalReviews || 0) > 0 && (
              <div className="flex items-center gap-1.5"><Star size={14} className="text-amber-500 fill-amber-500" /><b className="text-slate-800">{num(rating.toFixed(1))}</b><span>({num(doc.totalReviews)} {doc.totalReviews === 1 ? L("review", "রিভিউ") : L("reviews", "রিভিউ")})</span></div>
            )}
            {Number(doc.experience) > 0 && (
              <div className="flex items-center gap-1.5"><Briefcase size={14} className="text-slate-400" />{num(doc.experience)} {L("Years Experience", "বছরের অভিজ্ঞতা")}</div>
            )}
            {place && <div className="flex items-start gap-1.5"><Building2 size={14} className="text-slate-400 mt-0.5 shrink-0" /><span className="line-clamp-1">{placeLabel(place)}</span></div>}
          </div>
        </div>
      </div>
      <div className={`relative flex items-center gap-2.5 ${list ? "shrink-0" : "mt-auto"}`}>
        {Number(doc.consultationFee || 0) > 0 && (
          <div className="shrink-0 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-1.5 text-center leading-tight">
            <div className="text-lg font-extrabold text-emerald-700">৳{num(Number(doc.consultationFee || 0).toFixed(0))}</div>
            <div className="text-[10px] font-semibold text-emerald-700/80">{L("Consultation Fee", "পরামর্শ ফি")}</div>
          </div>
        )}
        {claimed ? (
          <Link href={`/doctors/${doc.id}#slots`} className="relative flex-1 min-w-[140px] h-11 px-4 rounded-full bg-gradient-to-r from-blue-600 to-blue-500 text-white text-sm font-bold shadow-md shadow-blue-600/25 flex items-center justify-center gap-1.5 whitespace-nowrap">
            {L("Book Appointment", "অ্যাপয়েন্টমেন্ট বুক করুন")} <ChevronRight size={16} className="rtl:rotate-180" />
          </Link>
        ) : (
          <Link href={`/doctors/${doc.id}`} className="relative flex-1 min-w-[140px] h-11 px-4 rounded-full bg-white text-blue-700 border border-blue-200 text-sm font-bold flex items-center justify-center">{L("View Profile", "প্রোফাইল দেখুন")}</Link>
        )}
        {claimed && doc.onlineAvailable && (
          <Link href={`/doctors/${doc.id}#slots`} aria-label={L("Video consultation", "ভিডিও পরামর্শ")} title={L("Video consultation", "ভিডিও পরামর্শ")} className="relative h-11 w-11 shrink-0 rounded-full bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center"><Video size={18} /></Link>
        )}
      </div>
    </article>
  );
}

export default function FindDoctorsDesktop({ doctors, total, hasMore, loadingMore, onMore, applied, onApply, hotline }: {
  doctors: any[]; total: number; hasMore: boolean; loadingMore: boolean; onMore: () => void;
  applied: DocFilters; onApply: (f: DocFilters) => void; hotline: string;
}) {
  const { L, num, spec, specValue, city } = useFindDoctorsLang();
  const [f, setF] = useState<DocFilters>(applied);
  const [view, setView] = useState<"grid" | "list">("grid");
  const set = (p: Partial<DocFilters>) => setF((x) => ({ ...x, ...p }));
  const apply = (next: DocFilters = f) => onApply(next);
  const reset = () => { setF(EMPTY_FILTERS); onApply(EMPTY_FILTERS); };
  const specs = Array.from(new Set([...COMMON_SPECIALTIES, ...doctors.map((d) => d.specialty).filter((x) => !isJunkSpecialty(x))]));
  // UnifiedHeader search (layout) theke doctor search event
  useEffect(() => {
    const onSearch = (e: Event) => { const q = String((e as CustomEvent).detail || ""); const n = { ...f, name: q }; setF(n); onApply(n); };
    window.addEventListener("tshastho:doctor-search", onSearch);
    return () => window.removeEventListener("tshastho:doctor-search", onSearch);
  }, [f, onApply]);
  const chip = (on: boolean) => `h-9 px-3.5 rounded-full text-sm font-semibold border transition ${on ? "bg-blue-600 border-blue-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:border-blue-300"}`;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" }}>
      <DesktopNav initialSearch={f.name} onSearch={(q) => { const n = { ...f, name: q }; setF(n); apply(n); }} />
      <main className="max-w-[1680px] mx-auto px-6 xl:px-8 pt-5 pb-16">
        {/* Banner */}
        <section className="relative h-[250px] xl:h-[270px] rounded-[28px] overflow-hidden bg-gradient-to-r from-white via-sky-50 to-sky-200 shadow-[0_10px_40px_rgba(30,64,175,0.12)]">
          <Art src="/images/dash/banner-bg.webp" className="absolute inset-0 h-full w-full object-cover" fallback={<img src="/images/hero-bg.webp" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />} />
          <div className="absolute inset-y-0 start-0 w-[58%] bg-gradient-to-r from-white/95 via-white/70 to-transparent rtl:bg-gradient-to-l" />
          <Art src="/images/dash/banner-doctor.webp" className="absolute bottom-0 end-[24%] h-[100%] w-auto max-w-none" />
          <div className="relative z-10 h-full flex flex-col justify-center ps-10 xl:ps-12 max-w-[640px]">
            <h1 className="text-[40px] xl:text-5xl font-black leading-[1.08] text-slate-900">{L("Find the Right Doctor", "সঠিক ডাক্তার খুঁজুন")}<br /><span className="text-slate-900">{L("for", "ভালো স্বাস্থ্যের")} </span><span className="text-emerald-600">{L("Better Health", "জন্য")}</span></h1>
            <p className="mt-3 text-lg font-semibold text-slate-700 max-w-[360px] min-[1200px]:max-w-none">{L("Search doctors, book appointments, and consult online.", "ডাক্তার খুঁজুন, অ্যাপয়েন্টমেন্ট বুক করুন এবং অনলাইনে পরামর্শ নিন।")}</p>
          </div>
          <div className="absolute z-10 end-10 top-1/2 -translate-y-1/2 text-end hidden xl:block pointer-events-none">
            <div className="font-serif italic font-bold text-[34px] leading-tight text-blue-700 drop-shadow-[0_2px_6px_rgba(255,255,255,0.9)] -rotate-6">{L("Your Health", "আপনার স্বাস্থ্য")}<br />{L("Our Priority", "আমাদের অগ্রাধিকার")}</div>
          </div>
        </section>

        {/* Search row */}
        <section className="mt-5 bg-white rounded-[22px] shadow-[0_8px_30px_rgba(30,64,175,0.10)] border border-slate-100 p-3.5 flex items-center gap-3">
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3 border-e border-slate-100">
            <Stethoscope className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{L("Specialty", "বিশেষজ্ঞতা")}</span>
              <input list="dd-specs" value={spec(f.specialty)} onChange={(e) => set({ specialty: specValue(e.target.value) })} placeholder={L("Any Specialty", "যেকোনো বিশেষজ্ঞতা")} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none placeholder:text-slate-500" /></span>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3 border-e border-slate-100">
            <MapPin className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{L("Location", "এলাকা")}</span>
              <select value={f.city} onChange={(e) => set({ city: e.target.value })} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none">
                <option value="">{L("All Bangladesh", "সারা বাংলাদেশ")}</option>
                {CITIES.map((c) => <option key={c} value={c}>{city(c)}</option>)}
              </select></span>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3 border-e border-slate-100">
            <User className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{L("Doctor Name", "ডাক্তারের নাম")}</span>
              <input value={f.name} onChange={(e) => set({ name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && apply()} placeholder={L("Search Doctor...", "ডাক্তার খুঁজুন...")} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none placeholder:text-slate-500" /></span>
          </label>
          <label className="flex-1 min-w-0 flex items-center gap-3 px-3">
            <Calendar className="text-blue-600 shrink-0" size={26} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-bold text-slate-800">{L("Consultation", "পরামর্শ")}</span>
              <select value={f.online ? "online" : ""} onChange={(e) => set({ online: e.target.value === "online" })} className="w-full text-sm text-slate-700 bg-transparent focus:outline-none">
                <option value="">{L("Any", "যেকোনো")}</option>
                <option value="online">{L("Online (Video)", "অনলাইন (ভিডিও)")}</option>
              </select></span>
          </label>
          <button onClick={() => apply()} className="shrink-0 h-14 px-8 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-bold text-base flex items-center gap-2 shadow-lg shadow-emerald-600/25"><Search size={20} />{L("Search Doctors", "ডাক্তার খুঁজুন")}<ChevronRight size={18} className="rtl:rotate-180" /></button>
          <datalist id="dd-specs">{specs.map((s) => <option key={s} value={s} label={spec(s)} />)}</datalist>
        </section>

        <div className="mt-5 grid grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)] gap-6 items-start">
          {/* Filters */}
          <aside className="bg-white rounded-[22px] shadow-[0_8px_30px_rgba(30,64,175,0.08)] border border-slate-100 p-5 space-y-5 sticky top-[92px] max-h-[calc(100vh-110px)] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900"><Filter size={20} className="text-blue-600" />{L("Advanced Filters", "বিস্তারিত ফিল্টার")}</h2>
              <button onClick={reset} className="flex items-center gap-1 text-sm font-semibold text-blue-600"><RefreshCw size={14} />{L("Reset All", "সব রিসেট করুন")}</button>
            </div>
            <div><div className={lbl}><Stethoscope size={16} className="text-blue-600" />{L("Specialty", "বিশেষজ্ঞতা")}</div>
              <input list="dd-specs" value={spec(f.specialty)} onChange={(e) => set({ specialty: specValue(e.target.value) })} placeholder={L("All Specialties", "সব বিশেষজ্ঞতা")} className={field} /></div>
            <div><div className={lbl}><MapPin size={16} className="text-blue-600" />{L("Location", "এলাকা")}</div>
              <div className="relative"><select value={f.city} onChange={(e) => set({ city: e.target.value })} className={field + " appearance-none pe-9"}>
                <option value="">{L("All Locations", "সব এলাকা")}</option>{CITIES.map((c) => <option key={c} value={c}>{city(c)}</option>)}</select>
                <ChevronDown size={16} className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" /></div></div>
            <div><div className={lbl}><Building2 size={16} className="text-blue-600" />{L("Hospital", "হাসপাতাল")}</div>
              <input value={f.hospital} onChange={(e) => set({ hospital: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") apply(); }} placeholder={L("Any hospital or clinic", "যেকোনো হাসপাতাল বা ক্লিনিক")} className={field} /></div>
            <div><div className={lbl}><User size={16} className="text-blue-600" />{L("Gender", "লিঙ্গ")}</div>
              <div className="flex gap-2 flex-wrap">{([["", "Any"], ["MALE", "Male"], ["FEMALE", "Female"]] as const).map(([v, l]) => <button key={v} type="button" onClick={() => set({ gender: v })} className={chip(f.gender === v)}>{({ "": L("Any", "যেকোনো"), MALE: L("Male", "পুরুষ"), FEMALE: L("Female", "নারী") } as Record<string, string>)[v]}</button>)}</div></div>
            <div><div className={lbl}><Briefcase size={16} className="text-blue-600" />{L("Experience", "অভিজ্ঞতা")}</div>
              <div className="relative"><select value={f.minExp} onChange={(e) => set({ minExp: e.target.value })} className={field + " appearance-none pe-9"}>
                <option value="">{L("Any Experience", "যেকোনো অভিজ্ঞতা")}</option>{[5, 10, 15, 20].map((n) => <option key={n} value={n}>{num(n)}+ {L("years", "বছর")}</option>)}</select>
                <ChevronDown size={16} className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" /></div></div>
            <div><div className={lbl}><span className="text-blue-600 font-black">৳</span>{L("Consultation Fee", "পরামর্শ ফি")}</div>
              <div className="grid grid-cols-2 gap-2"><input type="number" min={0} value={f.minFee} onChange={(e) => set({ minFee: e.target.value })} placeholder={L("Min", "সর্বনিম্ন")} className={field} /><input type="number" min={0} value={f.maxFee} onChange={(e) => set({ maxFee: e.target.value })} placeholder={L("Max", "সর্বোচ্চ")} className={field} /></div></div>
            <div><div className={lbl}><Video size={16} className="text-blue-600" />{L("Consultation Type", "পরামর্শের ধরন")}</div>
              <label className="flex items-center gap-2 text-sm text-slate-700 font-medium"><input type="checkbox" checked={f.online} onChange={(e) => set({ online: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-blue-600" />{L("Online (Video)", "অনলাইন (ভিডিও)")}</label></div>
            <div><div className={lbl}><Building2 size={16} className="text-blue-600" />{L("Listing", "তালিকার ধরন")}</div>
              <div className="flex gap-2 flex-wrap">{([["all", "All"], ["booking", "Online Booking"], ["directory", "Directory Only"]] as const).map(([k, l]) => <button key={k} type="button" onClick={() => set({ mode: k })} className={chip(f.mode === k)}>{L(l, k === "all" ? "সব" : k === "booking" ? "অনলাইন বুকিং" : "শুধু ডিরেক্টরি")}</button>)}</div></div>
            <button onClick={() => apply()} className="w-full h-12 rounded-full bg-gradient-to-r from-blue-700 to-blue-500 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"><Filter size={17} />{L("Apply Filters", "ফিল্টার প্রয়োগ করুন")}</button>
          </aside>

          {/* Results */}
          <section className="min-w-0">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900"><User size={22} className="text-blue-600" />{L("Showing", "দেখানো হচ্ছে")} {num(total)} {total === 1 ? L("Doctor", "ডাক্তার") : L("Doctors", "ডাক্তার")}</h2>
              <div className="flex items-center gap-3">
                <div className="flex rounded-full bg-white border border-slate-200 p-1 shadow-sm">
                  <button onClick={() => setView("grid")} className={`h-9 px-4 rounded-full text-sm font-bold flex items-center gap-1.5 ${view === "grid" ? "bg-blue-600 text-white" : "text-slate-600"}`}><LayoutGrid size={16} />{L("Grid View", "গ্রিড ভিউ")}</button>
                  <button onClick={() => setView("list")} className={`h-9 px-4 rounded-full text-sm font-bold flex items-center gap-1.5 ${view === "list" ? "bg-blue-600 text-white" : "text-slate-600"}`}><List size={16} />{L("List View", "তালিকা ভিউ")}</button>
                </div>
                <label className="flex items-center gap-2 h-11 px-4 rounded-full bg-white border border-slate-200 shadow-sm text-sm">
                  <span className="text-slate-600">{L("Sort By:", "সাজান:")}</span>
                  <select value={applied.sort} onChange={(e) => { const n = { ...f, sort: e.target.value }; setF(n); apply(n); }} className="font-bold text-slate-800 bg-transparent focus:outline-none">
                    <option value="rating">{L("Best Match", "সেরা মিল")}</option><option value="experience">{L("Experience", "অভিজ্ঞতা")}</option><option value="fee_low">{L("Fee: Low to High", "ফি: কম থেকে বেশি")}</option><option value="fee_high">{L("Fee: High to Low", "ফি: বেশি থেকে কম")}</option>
                  </select>
                </label>
              </div>
            </div>
            {doctors.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-12 text-center text-slate-500">{L("No doctors found. Try a different name or specialty.", "কোনো ডাক্তার পাওয়া যায়নি। অন্য নাম বা বিশেষজ্ঞতা দিয়ে চেষ্টা করুন।")}</div>
            ) : (
              <div className={view === "grid" ? "grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-4" : "grid grid-cols-1 gap-4"}>
                {doctors.map((d) => <DoctorCard key={d.id} doc={d} list={view === "list"} />)}
              </div>
            )}
            <div className="mt-6 flex items-center justify-between gap-4 text-sm text-slate-600">
              <span>{L("Showing", "দেখানো হচ্ছে")} {num(doctors.length)} {L("of", "এর মধ্যে")} {num(total)}</span>
              {hasMore && <button onClick={onMore} disabled={loadingMore} className="h-11 px-7 rounded-full bg-white border border-blue-200 text-blue-700 font-bold shadow-sm disabled:opacity-60">{loadingMore ? L("Loading...", "লোড হচ্ছে...") : L("Load more doctors", "আরও ডাক্তার দেখুন")}</button>}
            </div>
            <div className="mt-6 bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgba(30,64,175,0.08)] p-5 flex items-center justify-between gap-4">
              <div><p className="font-bold text-slate-900">{L("Can't find the right doctor?", "সঠিক ডাক্তার খুঁজে পাচ্ছেন না?")}</p><p className="text-sm text-slate-600 mt-0.5">{L("Call our hotline and we will help you choose.", "আমাদের হটলাইনে কল করুন, আমরা বেছে নিতে সাহায্য করব।")}</p></div>
              <a href={`tel:${hotline}`} className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold px-5 py-3 rounded-2xl text-sm shadow-lg shadow-emerald-600/25"><Headset size={16} />{num(hotline)}</a>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
