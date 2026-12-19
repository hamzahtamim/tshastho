"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Calendar, Check, ChevronDown, Clock, Headset, Home, Lock, MapPin, ShieldCheck, Star, Stethoscope, ClipboardList, LayoutGrid } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Cover, deptIcon } from "./shared";

export type BookDoctor = { id: string; doctorId: string; name: string; avatar: string | null; designation: string | null; department: string | null; specialty: string; fee: number; rating: number; reviews: number };
export type BookData = {
  slug: string; name: string; logo: string | null; cover: string | null; verified: boolean; rating: number; reviews: number; place: string;
  depts: string[]; doctors: BookDoctor[]; phone: string;
  initial: { dept: string; doctor: string; date: string; time: string };
};
type Slot = { startTime: string; scheduleId?: string | number; chamberName?: string; isAvailable?: boolean };

const bg = { background: "linear-gradient(180deg,#dbeafe 0%,#eff6ff 30%,#f8fafc 100%)" };
const card = "rounded-[22px] bg-white border border-slate-100 shadow-[0_8px_26px_rgba(30,64,175,0.08)]";
const drName = (n: string) => (/^(dr\.?|prof\.?|professor)\s/i.test(n) ? n : `Dr. ${n}`);
const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fmt12 = (s: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ""); if (!m || /am|pm/i.test(s)) return s; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h >= 12 ? "PM" : "AM"}`; };
const sameDept = (a: string | null, b: string) => (a || "").trim().toLowerCase() === b.trim().toLowerCase();

export default function HospitalBook({ data: d }: { data: BookData }) {
  const { t } = useLanguage();
  const router = useRouter();
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setDate(x.getDate() + i); return { v: localDay(x), wd: x.toLocaleDateString("en", { weekday: "short" }), md: x.toLocaleDateString("en", { month: "short", day: "numeric" }), full: x.toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) }; }), []);
  const firstDept = d.depts.find((n) => d.doctors.some((x) => sameDept(x.department, n))) || "";
  const [dept, setDept] = useState(d.initial.dept && d.depts.includes(d.initial.dept) ? d.initial.dept : firstDept);
  const inDept = (n: string) => (n ? d.doctors.filter((x) => sameDept(x.department, n)) : d.doctors);
  const list = inDept(dept);
  const [doc, setDoc] = useState(() => { const w = d.doctors.find((x) => x.doctorId === d.initial.doctor); return w ? w.doctorId : (inDept(dept)[0]?.doctorId || ""); });
  const [date, setDate] = useState(days.some((x) => x.v === d.initial.date) ? d.initial.date : days[0].v);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState(""); // "HH:MM|scheduleId"
  const [all, setAll] = useState(false);
  const req = useRef(0);
  const want = useRef(d.initial.time);
  const chosen = d.doctors.find((x) => x.doctorId === doc);

  useEffect(() => {
    setTime(""); setSlots([]); setAll(false);
    if (!doc) return;
    const id = ++req.current; setLoading(true);
    fetch(`/api/doctors/${doc}/slots?date=${date}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : { slots: [] }))
      .then((j) => {
        if (id !== req.current) return;
        const ok: Slot[] = (j.slots || []).filter((s: Slot) => s.isAvailable);
        setSlots(ok);
        const hit = want.current ? ok.find((s) => s.startTime === want.current) : null; want.current = "";
        const pick = hit || ok[0];
        if (pick) setTime(`${pick.startTime}|${pick.scheduleId ?? ""}`);
      })
      .catch(() => { if (id === req.current) setSlots([]); })
      .finally(() => { if (id === req.current) setLoading(false); });
  }, [doc, date]);

  const [st, sid] = time.split("|");
  const href = chosen && st ? `/doctors/${chosen.doctorId}?date=${date}&time=${encodeURIComponent(st)}${sid ? `&sid=${encodeURIComponent(sid)}` : ""}#slots` : "";
  const shown = all ? slots : slots.slice(0, 4);
  const dayFull = days.find((x) => x.v === date)?.full || date;
  const face = "flex items-center gap-3 min-h-[52px] px-3.5 rounded-2xl border border-blue-100 bg-white text-[15.5px] font-bold text-slate-900";
  const ov = "absolute inset-0 h-full w-full opacity-0 text-base disabled:cursor-not-allowed";
  const DI = dept ? deptIcon(dept) : LayoutGrid;
  const Title = ({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) => <h2 className="flex items-center gap-2 text-[16.5px] font-extrabold text-blue-950 mb-2"><span className="text-blue-600">{icon}</span>{children}</h2>;

  return (
    <div className="min-h-screen overflow-x-hidden" style={bg}>
      <header className="min-[960px]:hidden sticky top-0 z-50 h-14 px-3 flex items-center gap-2 bg-white/90 backdrop-blur-md border-b border-slate-200/60">
        <button type="button" onClick={() => { if (window.history.length > 1) router.back(); else router.push(`/hospitals/${d.slug}`); }} aria-label={t("hd.back", "Back")} className="h-10 w-10 rounded-full flex items-center justify-center text-slate-900 active:bg-slate-100"><ArrowLeft size={22} className="rtl:rotate-180" /></button>
        <h1 className="flex-1 min-w-0 truncate text-[18px] font-extrabold text-slate-900">{t("hd.book", "Book Appointment")}</h1>
        <Link href="/" aria-label={t("nav.home", "Home")} className="h-10 w-10 rounded-full bg-white border border-slate-100 shadow-sm flex items-center justify-center text-blue-700"><Home size={20} /></Link>
      </header>

      <main className="max-w-[560px] mx-auto px-3 pt-3 pb-[120px] space-y-3.5">
        <h1 className="hidden min-[960px]:block text-[26px] font-black text-slate-900 pt-3">{t("hd.book", "Book Appointment")}</h1>

        <section className={`${card} p-3 flex gap-3.5 items-center`}>
          <Cover src={d.cover} className="h-[78px] w-[104px] shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1">
            <p className="flex items-start gap-1.5 text-[19px] leading-tight font-black text-slate-900"><span>{d.name}</span>{d.verified && <BadgeCheck size={20} className="text-blue-600 shrink-0 mt-0.5" />}</p>
            <p className="mt-1 flex items-center gap-1.5 text-[13.5px]">{d.reviews > 0 ? (<><Star size={16} className="text-amber-400 fill-amber-400" /><b className="text-slate-900">{d.rating.toFixed(1)}</b><span className="text-slate-600">({d.reviews.toLocaleString("en")} {t("hp.reviews", "reviews")})</span></>) : <span className="text-slate-500">{t("hp.noReviews", "No reviews yet")}</span>}</p>
            {d.place && <p className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-700"><MapPin size={14} className="text-blue-600 shrink-0" /><span className="truncate">{d.place}</span></p>}
          </div>
        </section>

        {d.doctors.length === 0 ? (
          <section className={`${card} p-6 text-center`}>
            <Stethoscope size={36} className="mx-auto text-blue-300" />
            <p className="mt-2 font-bold text-slate-800">{t("hd.noDocs", "No doctors are listed for this hospital yet.")}</p>
            {d.phone && <a href={`tel:${d.phone}`} className="mt-4 h-12 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center justify-center gap-2">{d.phone}</a>}
          </section>
        ) : (<>
          <section className="rounded-[24px] bg-gradient-to-r from-blue-100/90 to-sky-50 border border-blue-100 p-3.5 flex items-center gap-3.5">
            <span className="h-[62px] w-[62px] shrink-0 rounded-full bg-white shadow-md flex items-center justify-center text-blue-600"><Stethoscope size={32} /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-bold text-blue-700 mb-1">{t("hd.step1", "Select Department")}</p>
              <label className="relative block"><span className={face}><DI size={18} className="text-blue-600 shrink-0" /><span className="flex-1 truncate">{dept || t("hd.anyDept", "All departments")}</span><ChevronDown size={18} className="text-slate-700" /></span>
                <select aria-label={t("hd.step1", "Select Department")} value={dept} onChange={(e) => { const v = e.target.value; setDept(v); const l = inDept(v); if (!l.some((x) => x.doctorId === doc)) setDoc(l[0]?.doctorId || ""); }} className={ov}>
                  <option value="">{t("hd.anyDept", "All departments")}</option>{d.depts.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
            </div>
          </section>

          <section>
            <Title icon={<Stethoscope size={19} />}>{t("hd.step2", "Select Doctor")}</Title>
            <label className={`relative block ${card} p-3`}>
              <span className="flex items-center gap-3">
                <span className="h-[58px] w-[58px] shrink-0 rounded-full overflow-hidden bg-gradient-to-b from-sky-100 to-blue-100 flex items-center justify-center text-blue-600 font-black text-xl">{chosen?.avatar ? <img src={chosen.avatar} alt="" className="h-full w-full object-cover" /> : chosen ? chosen.name.charAt(0).toUpperCase() : <Stethoscope size={24} />}</span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[16px] leading-tight text-slate-900 truncate">{chosen ? drName(chosen.name) : list.length ? t("hd.chooseDoc", "Choose doctor") : t("hd.noneInDept", "No doctors in this department")}</b>
                  {chosen && <span className="block text-[13px] text-slate-600 truncate mt-0.5">{chosen.designation || chosen.specialty}</span>}
                  {chosen && <span className="mt-1 flex items-center gap-2 flex-wrap">
                    {chosen.reviews > 0 && <span className="inline-flex items-center gap-1 text-[13px]"><Star size={14} className="text-amber-400 fill-amber-400" /><b>{chosen.rating.toFixed(1)}</b><span className="text-slate-500">({chosen.reviews})</span></span>}
                    {!loading && <span className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11.5px] font-extrabold ${slots.length > 0 ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{slots.length > 0 && <Check size={12} strokeWidth={3.5} />}{slots.length > 0 ? t("hd.available", "Available") : t("hd.noSlotsShort", "No slots")}</span>}
                  </span>}
                </span>
                <ChevronDown size={20} className="text-slate-700 shrink-0" />
              </span>
              <select aria-label={t("hd.step2", "Select Doctor")} value={doc} onChange={(e) => setDoc(e.target.value)} className={ov}>
                {list.length === 0 && <option value="">{t("hd.noneInDept", "No doctors in this department")}</option>}
                {list.map((x) => <option key={x.id} value={x.doctorId}>{drName(x.name)}{x.designation || x.specialty ? ` — ${x.designation || x.specialty}` : ""}</option>)}</select>
            </label>
          </section>

          <section>
            <Title icon={<Calendar size={19} />}>{t("hd.step3", "Select Date")}</Title>
            <div role="radiogroup" aria-label={t("hd.step3", "Select Date")} className="-mx-3 px-3 pt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {days.map((x) => { const on = x.v === date; return (
                <button key={x.v} type="button" role="radio" aria-checked={on} onClick={() => setDate(x.v)} className={`relative shrink-0 w-[calc((100%-32px)/5)] min-w-[64px] rounded-2xl border py-2 flex flex-col items-center gap-0.5 transition active:scale-95 ${on ? "border-blue-600 bg-blue-50 shadow-md shadow-blue-600/15 ring-1 ring-blue-600" : "border-slate-200 bg-white"}`}>
                  {on && <span className="absolute -top-2 -end-1.5 h-5 w-5 rounded-full bg-blue-600 text-white flex items-center justify-center"><Check size={12} strokeWidth={3.5} /></span>}
                  <b className={`text-[14px] ${on ? "text-blue-700" : "text-slate-900"}`}>{x.wd}</b><span className="text-blue-300 text-[10px] leading-none">◆</span><span className={`text-[13.5px] font-semibold ${on ? "text-blue-700" : "text-slate-800"}`}>{x.md}</span>
                </button>); })}
            </div>
          </section>

          <section>
            <Title icon={<Clock size={19} />}>{t("hd.step4", "Select Time")}</Title>
            {!chosen ? <p className="text-sm text-slate-500">{t("hd.pickDocFirst", "Choose a doctor first")}</p>
              : loading ? <div className="flex gap-2">{[0, 1, 2, 3].map((k) => <span key={k} className="h-11 flex-1 rounded-full bg-white/80 animate-pulse" />)}</div>
              : slots.length === 0 ? <p className="rounded-2xl bg-white border border-slate-100 px-4 py-3 text-[13.5px] text-slate-600">{t("hd.noSlots", "No slots on this day")} — {t("hd.tryAnother", "try another date.")}</p>
              : <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("hd.step4", "Select Time")}>
                {shown.map((s, k) => { const v = `${s.startTime}|${s.scheduleId ?? ""}`; const on = v === time; return (
                  <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setTime(v)} className={`h-11 px-4 rounded-full text-[14px] font-bold border transition active:scale-95 ${on ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/30" : "bg-white border-slate-200 text-slate-800"}`}>{fmt12(s.startTime)}</button>); })}
                {!all && slots.length > 4 && <button type="button" onClick={() => setAll(true)} className="h-11 ps-4 pe-3 rounded-full text-[14px] font-bold border border-slate-200 bg-white text-slate-800 inline-flex items-center gap-1">{t("hd.more", "More")}<ChevronDown size={16} /></button>}
              </div>}
          </section>

          <section className={`${card} p-4`}>
            <h2 className="flex items-center gap-2 text-[16.5px] font-extrabold text-blue-950 mb-2.5"><ClipboardList size={19} className="text-blue-600" />{t("hd.summary", "Appointment Summary")}</h2>
            <dl className="grid grid-cols-[128px_minmax(0,1fr)] gap-y-2 text-[14px]">
              {([
                [t("hd.sHospital", "Hospital"), d.name],
                [t("hd.sDept", "Department"), dept || "—"],
                [t("hd.sDoctor", "Doctor"), chosen ? drName(chosen.name) : "—"],
                [t("hd.sWhen", "Date & Time"), st ? `${dayFull} • ${fmt12(st)}` : dayFull],
                ...(chosen && chosen.fee > 0 ? [[t("hd.sFee", "Consult fee"), `৳${chosen.fee.toFixed(0)}`]] : []),
              ] as string[][]).map(([k, v]) => (<div key={k} className="contents"><dt className="text-slate-600">{k}</dt><dd className="font-bold text-slate-900 break-words">{v}</dd></div>))}
            </dl>
          </section>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/80 border border-white px-3 py-2.5 flex items-center gap-2.5"><ShieldCheck size={30} className="text-emerald-600 shrink-0" /><span className="leading-tight"><b className="block text-[13px] text-slate-900">{t("hd.secure", "100% Secure")}</b><span className="text-[11.5px] text-slate-600">{t("hd.secureSub", "Your data is safe")}</span></span></div>
            <a href={d.phone ? `tel:${d.phone}` : undefined} className="rounded-2xl bg-white/80 border border-white px-3 py-2.5 flex items-center gap-2.5"><Headset size={30} className="text-blue-600 shrink-0" /><span className="leading-tight"><b className="block text-[13px] text-slate-900">{t("ts.2a", "24/7 Support")}</b><span className="text-[11.5px] text-slate-600">{t("hd.supportSub", "We are here to help")}</span></span></a>
          </div>
        </>)}
      </main>

      {d.doctors.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-3 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#f4f8ff] via-[#f4f8ff]/95 to-transparent">
          <div className="max-w-[560px] mx-auto">
            {href ? <Link href={href} className="h-[54px] rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 text-white font-extrabold text-[16.5px] flex items-center justify-center gap-2.5 shadow-[0_10px_26px_rgba(5,150,105,0.35)] active:scale-[0.99]"><Calendar size={20} />{t("hd.confirm", "Confirm Appointment")}<ArrowRight size={19} className="rtl:rotate-180" /></Link>
              : <span aria-disabled="true" className="h-[54px] rounded-full bg-slate-200 text-slate-500 font-extrabold text-[16.5px] flex items-center justify-center gap-2.5"><Lock size={18} />{t("hd.confirm", "Confirm Appointment")}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
