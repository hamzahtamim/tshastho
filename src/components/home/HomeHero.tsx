"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";

import { Play } from "lucide-react";
import { Caveat } from "next/font/google";

import Link from "next/link";
import { ArrowRight, Search, ShieldCheck } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

const script = Caveat({ subsets: ["latin"], weight: "700" });

const CITIES = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];

type Props = { query: string; setQuery: (v: string) => void; go: () => void };

export default function HomeHero({ query, setQuery, go }: Props) {
  const { t, dir } = useLanguage();
  const rtl = dir === "rtl";
  const router = useRouter();
  const [city, setCity] = useState("");
  // chhoto screen e chhoto lekha, jate kete na jay
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const submit = () => {
    if (!city) return go();
    const params = new URLSearchParams({ city });
    if (query.trim()) params.set("q", query.trim());
    router.push("/doctors?" + params.toString());
  };
  return (
    <section className="relative bg-sky-50 md:pb-4">
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-100 via-sky-100 to-sky-300 md:via-white md:to-sky-200">
        <div aria-hidden="true" className="hidden md:block absolute inset-0 bg-cover bg-[position:55%_top]" style={{ backgroundImage: "url('/images/hero-bg.webp')" }} />
        <div aria-hidden="true" className={`hidden md:block absolute inset-y-0 w-1/2 ${rtl ? "right-0 bg-gradient-to-l" : "left-0 bg-gradient-to-r"} from-white via-white/80 to-transparent`} />
        {/* mobile: doctor dan pashe */}
        <img src="/images/hero-bg.webp" alt="" aria-hidden="true" className="md:hidden absolute bottom-0 left-[69%] h-[90%] [mask-image:linear-gradient(to_bottom,transparent,black_6%)] w-auto max-w-none -translate-x-[67.2%]" />
        <div aria-hidden="true" className={`md:hidden absolute inset-y-0 w-3/4 ${rtl ? "right-0 bg-gradient-to-l" : "left-0 bg-gradient-to-r"} from-white via-white/70 to-transparent`} />
        <svg aria-hidden="true" className="absolute bottom-0 left-0 w-full h-10 md:h-52" viewBox="0 0 1440 120" preserveAspectRatio="none">
          <path d="M0 5C110 85 420 125 720 108C1040 90 1300 75 1440 15V120H0Z" className="fill-emerald-400/50" />
          <path d="M0 55C220 125 560 98 820 116C1100 130 1320 100 1440 55V120H0Z" className="fill-blue-500/40" />
        </svg>
        <div className="relative max-w-6xl mx-auto px-4 pt-3 pb-9 min-h-[330px] sm:min-h-[390px] md:pt-12 md:pb-28 md:min-h-[470px]">
          <div className="text-start md:w-1/2">
            <span className="inline-flex items-center gap-1.5 max-w-[196px] px-2.5 py-1 mb-2 rounded-xl text-[10px] leading-tight md:inline-block md:max-w-none md:px-4 md:py-1.5 md:mb-5 md:rounded-full md:text-xs md:leading-4 bg-emerald-100 text-emerald-800 font-bold"><ShieldCheck size={16} className="shrink-0 md:hidden" />{t("w.hero.badge2", "Bangladesh's Integrated HealthTech Platform")}</span>
            <h1 className="text-[clamp(23px,6.8vw,30px)] leading-[1.12] md:text-5xl md:leading-tight lg:text-6xl lg:leading-tight font-black text-blue-950 mb-2 md:mb-5">
              {t("w.Your Complete", "Your Complete")} <span className="block">{t("w.Healthcare", "Healthcare")}</span> <span className="block text-emerald-600">{t("w.Platform", "Platform")}</span>
            </h1>
            <p className={`text-xs md:text-lg font-semibold text-blue-950/90 md:text-blue-950/80 md:max-w-md ${rtl ? "max-w-[210px] leading-relaxed" : "max-w-[178px]"}`}>{t("w.hero.sub2", "Doctors, Hospitals, Pharmacy, Blood Bank, Telemedicine and more — all in one place.")}</p>
            <div className="flex gap-2 md:gap-4 mt-3 md:mt-8">
              <Link href="/doctors" className="whitespace-nowrap inline-flex items-center gap-1.5 md:gap-2 px-3.5 py-2.5 text-xs md:px-7 md:py-3.5 md:text-base rounded-full bg-blue-600 text-white font-bold shadow-lg shadow-blue-600/30 hover:bg-blue-700">
                {t("w.Book Appointment", "Book Appointment")} <ArrowRight data-rtl-flip="" size={18} />
              </Link>
              <a href="#services" className="whitespace-nowrap inline-flex items-center gap-1.5 md:gap-2 px-3 py-1.5 text-xs md:px-7 md:py-3.5 md:text-base rounded-full bg-white text-blue-950 font-bold shadow-lg hover:bg-blue-50"><span className="w-5 h-5 md:w-7 md:h-7 rounded-full bg-blue-600 text-white flex items-center justify-center"><Play size={13} className="fill-white" /></span>{t("w.Explore Services", "Explore Services")}</a>
            </div>
          </div>
          <div className={`absolute top-2 max-w-[100px] md:top-6 md:max-w-44 text-center text-blue-800 pointer-events-none ${rtl ? "left-0.5 md:left-4 rotate-6" : "right-0.5 md:right-4 -rotate-6"}`}>
            <p className={`${script.className} text-[15px] md:text-3xl leading-none`}>{t("foot.slogan")}</p>
            <svg aria-hidden="true" viewBox="0 0 160 16" className="w-full h-2.5 md:h-4"><path d="M6 12C50 4 110 2 154 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
          </div>
        </div>
      </div>

      <div className="relative z-30 -mt-5 px-3 md:-mt-10 md:px-4">
        <form onSubmit={(e) => { e.preventDefault(); submit(); }}
          className="max-w-4xl mx-auto flex items-center md:items-stretch gap-1 md:gap-2 p-1.5 md:p-3 bg-white rounded-2xl shadow-2xl shadow-blue-900/15">
          <label className="flex-1 min-w-0 flex items-center gap-1.5 md:gap-2 px-1.5 md:px-4 rounded-xl md:border border-slate-100">
            <Search size={18} className="text-blue-600 shrink-0 md:shrink md:size-5" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={narrow ? t("w.Search doctor", "Search doctor...") : t("hero.ph")} className="w-full min-w-0 py-2.5 text-xs supports-[-webkit-touch-callout:none]:text-base md:py-3 md:text-base text-ellipsis bg-transparent focus:outline-none" />
          </label>
          <label className="shrink-0 flex items-center gap-1 md:gap-2 pl-2 md:px-4 border-l md:border md:rounded-xl border-slate-200 md:border-slate-100">
            <MapPin size={18} className="text-blue-600 shrink-0 md:size-5" />
            <select aria-label={t("hero.location", "Location")} value={city} onChange={(e) => setCity(e.target.value)} className="w-[76px] md:w-40 py-2.5 md:py-3 text-xs md:text-base text-ellipsis bg-transparent text-blue-950 focus:outline-none">
              <option value="">{narrow ? t("w.All BD", "All BD") : t("w.All Bangladesh", "All Bangladesh")}</option>
              {CITIES.map((c) => <option key={c} value={c}>{t("w." + c, c)}</option>)}
            </select>
          </label>
          <button type="submit" className="shrink-0 px-3.5 py-2.5 text-xs md:px-14 md:py-3.5 md:text-base rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-700">{t("hero.search")}</button>
        </form>
      </div>

    </section>
  );
}
