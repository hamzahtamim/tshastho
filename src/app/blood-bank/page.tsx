"use client";
import HomeNav from "@/components/home/HomeNav";
import { Caveat } from "next/font/google";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Droplet, MapPin, BadgeCheck, Phone, HeartHandshake, Hospital, ArrowRight, Search, User, CalendarDays, Building2, Check, ChevronRight } from "lucide-react";
import { GROUPS, DISTRICTS, groupLabel, divisionOf } from "@/lib/bd-locations";
import { useAuth } from "@/hooks/useAuth";
import { useBranding } from "@/hooks/useBranding";
import { useLanguage } from "@/i18n/LanguageProvider";
import EligibilityCheck from "@/components/blood-bank/EligibilityCheck";
import ReportSheet from "@/components/blood-bank/ReportSheet";
import BankCard from "@/components/blood-bank/BankCard";
import PremiumEmpty from "@/components/blood-bank/PremiumEmpty";
import { MobileHero, MobileSearch, MobileDirectory, MobileEmergency, MobileDonor, MobileTiles, FloatingCall } from "@/components/blood-bank/MobileBlood";

const script = Caveat({ subsets: ["latin"], weight: "700" });
const IMG = "/images/blood";
// ei songkhya-r kom hole "stats" dekhabe na
const MIN_STATS = { donors: 25, banks: 5, open: 5 };
const SELECT = "w-full pl-9 pr-3 py-2.5 bg-white text-slate-900 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-red-400";
const CARD = "bg-white rounded-2xl border border-slate-100 shadow-sm";

const URG: Record<string, { t: string; c: string }> = {
  CRITICAL: { t: "Critical", c: "bg-red-100 text-red-700" },
  TODAY: { t: "Today", c: "bg-amber-100 text-amber-700" },
  SCHEDULED: { t: "Scheduled", c: "bg-blue-100 text-blue-700" },
};

function ago(s: string) {
  const m = Math.floor((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
}

export default function BloodBankPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"requests" | "donors">("requests");
  const [myReqs, setMyReqs] = useState<any[] | null | undefined>(undefined);
  const [askMsg, setAskMsg] = useState<Record<string, { ok: boolean; t: string }>>({});
  useEffect(() => {
    if (tab !== "donors") return;
    fetch("/api/blood/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMyReqs(d ? (d.requests || []).filter((q: any) => q.status === "OPEN") : null))
      .catch(() => setMyReqs(null));
  }, [tab]);
  async function askDonor(donorId: string, reqId: string) {
    try {
      const r = await fetch(`/api/blood/requests/${reqId}/ask-donor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donorId }),
      });
      const d = await r.json().catch(() => ({}));
      setAskMsg((p) => ({ ...p, [donorId]: { ok: r.ok, t: r.ok ? "Request sent. They will be notified." : d.error || "Failed" } }));
    } catch {
      setAskMsg((p) => ({ ...p, [donorId]: { ok: false, t: "Network error" } }));
    }
  }
  const [group, setGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [phones, setPhones] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<Record<string, string>>({});
  const { t: tt } = useLanguage();
  const tr = (k: string, fb: string) => { const v = tt(k); return v && v !== k ? v : fb; };
  const [banks, setBanks] = useState<any[]>([]);
  const [division, setDivision] = useState("");
  const [area, setArea] = useState("");
  // district bodlale purono area / division jeno atke na thake
  useEffect(() => {
    setArea("");
    if (district) setDivision((v) => (v && divisionOf(district) !== v ? "" : v));
  }, [district]);
  const [bankState, setBankState] = useState<"loading" | "ready" | "error">("loading");
  const { branding } = useBranding();
  // niche-r menu er "Donor" button
  useEffect(() => {
    const open = () => {
      setTab("donors");
      document.getElementById("people")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    window.addEventListener("bb:donors", open);
    return () => window.removeEventListener("bb:donors", open);
  }, []);
  const [hotline, setHotline] = useState("");
  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: any) => setHotline(d.hotlineNumber || d.settings?.hotlineNumber || d.data?.hotlineNumber || ""))
      .catch(() => {});
  }, []);
  const [stats, setStats] = useState({ donors: 0, banks: 0, open: 0 });
  const [hl, setHl] = useState("");
  const [reportTarget, setReportTarget] = useState<{ type: "REQUEST" | "DONOR"; id: string } | null>(null);
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("ask");
    if (a) { setTab("requests"); setHl(a); }
  }, []);
  useEffect(() => {
    if (!hl) return;
    document.getElementById(`req-${hl}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [hl, tab, items]);
  const rankOf = (b: any) => ({ AVAILABLE: 0, LOW: 1, OUT: 2 } as Record<string, number>)[b.stock?.[group] || "OUT"];
  const placeBanks = banks.filter((b: any) => (!district || b.district === district) && (!division || divisionOf(b.district) === division));
  const areaOf = (b: any) => String(b.area || "").trim();
  const areas = Array.from(new Set<string>(placeBanks.map(areaOf).filter(Boolean))).sort();
  const areaBanks = area ? placeBanks.filter((b: any) => areaOf(b) === area) : placeBanks;
  const divisions = Array.from(new Set<string>(DISTRICTS.map((d) => String(divisionOf(d) || "")).filter(Boolean))).sort();
  const pickDivision = (v: string) => {
    setDivision(v);
    setArea("");
    if (v && district && divisionOf(district) !== v) setDistrict("");
  };
  const dotOf = (g: string) => areaBanks.some((b: any) => b.stock?.[g] === "AVAILABLE") ? "bg-emerald-500" : areaBanks.some((b: any) => b.stock?.[g] === "LOW") ? "bg-amber-500" : "";
  const rankedBanks = group ? [...areaBanks].filter((b: any) => b.stock?.[group] && b.stock[group] !== "OUT").sort((a: any, b: any) => rankOf(a) - rankOf(b)) : areaBanks;
  const stockTag = (g: string) => {
    if (!areaBanks.length) return null;
    let a = 0, l = 0;
    areaBanks.forEach((b: any) => { const v = b.stock?.[g]; if (v === "AVAILABLE") a++; else if (v === "LOW") l++; });
    const dot = a ? "bg-emerald-500" : l ? "bg-amber-500" : "bg-slate-300";
    const u = areaBanks.reduce((n: number, b: any) => n + (Number(b.units?.[g]) || 0), 0);
    const txt = u > 0 ? `${u} ${u === 1 && tr("bb.units", "units") === "units" ? "unit" : tr("bb.units", "units")}` : a ? `${a} ${a > 1 ? tr("bb.banksN", "banks") : tr("bb.bankN", "bank")}` : l ? tr("bb.low", "Low") : tr("bb.none", "None");
    return (<span className="block text-[10px] font-semibold leading-tight mt-0.5 opacity-80"><i className={`inline-block w-1.5 h-1.5 rounded-full mr-1 align-middle ${dot}`} />{txt}</span>);
  };
  useEffect(() => {
    const pick = (d: any): any[] => Array.isArray(d) ? d : ((d && (Object.values(d) as any[]).find(Array.isArray)) || []);
    const get = (u: string) => fetch(u).then((r) => r.json()).catch(() => null);
    Promise.all([get("/api/blood/banks"), get("/api/blood/donors"), get("/api/blood/requests")]).then(([b, d, r]) => {
      const bl = pick(b), dl = pick(d), rl = pick(r);
      setBanks(bl);
      setBankState(Array.isArray(b?.banks) || Array.isArray(b) ? "ready" : "error");
      setStats({ banks: bl.length, donors: typeof d?.total === "number" ? d.total : dl.length, open: rl.length });
    });
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    setLoading(true); setLoadError(false);
    const qs = new URLSearchParams();
    if (group) qs.set("bloodGroup", group);
    if (district) qs.set("district", district);
    fetch(`/api/blood/${tab}?${qs}`, { signal: ac.signal })
      .then((r) => { if (!r.ok) throw new Error("load failed"); return r.json(); })
      .then((d) => setItems((d[tab] || []).filter((x: any) => (!group || x.bloodGroup === group) && (!district || x.district === district))))
      .catch((e) => { if (e.name !== "AbortError") { setItems([]); setLoadError(true); } })
      .finally(() => { if (!ac.signal.aborted) setLoading(false); });
    return () => ac.abort();
  }, [tab, group, district, reloadKey]);

  async function respond(id: string) {
    if (authLoading) return;
    if (!user) { router.push("/login"); return; }
    setMsg((m) => ({ ...m, [id]: "" }));
    try {
      const r = await fetch(`/api/blood/requests/${id}/respond`, { method: "POST" });
      const d = await r.json();
      if (r.ok) setPhones((p) => ({ ...p, [id]: d.contactPhone }));
      else setMsg((m) => ({ ...m, [id]: d.error || "Failed" }));
    } catch {
      setMsg((m) => ({ ...m, [id]: "Network error" }));
    }
  }

  function share(r: any) {
    const text = `Blood needed: ${groupLabel(r.bloodGroup)} (${r.units} bag) at ${r.hospital}, ${r.district}. Can you help? ${window.location.origin}/blood-bank`;
    if (typeof navigator !== "undefined" && (navigator as any).share) (navigator as any).share({ text }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  const prefill = new URLSearchParams();
  if (group) prefill.set("group", group);
  if (district) prefill.set("district", district);
  const requestHref = prefill.toString() ? `/blood-bank/request?${prefill}` : "/blood-bank/request";
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const groupSelect = (
    <select aria-label={tr("bb.selGroup", "Select blood group")} value={group} onChange={(e) => setGroup(e.target.value)} className={SELECT}>
      <option value="">{tr("bb.allGroups", "All groups")}</option>
      {GROUPS.map((g) => <option key={g.v} value={g.v}>{g.l}</option>)}
    </select>
  );
  const districtSelect = (
    <select aria-label={tr("bb.district", "District")} value={district} onChange={(e) => setDistrict(e.target.value)} className={SELECT}>
      <option value="">{tr("bb.allDist","All districts")}</option>
      {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
    </select>
  );
  const impact = ([
    [stats.donors, MIN_STATS.donors, tr("bb.statEligible", "Eligible donors"), "people"],
    [stats.banks, MIN_STATS.banks, tr("bb.statBanks", "Blood banks"), "bank"],
    [stats.open, MIN_STATS.open, tr("bb.statOpen", "Open requests"), "siren"],
  ] as [number, number, string, string][]).filter(([n, min]) => n >= min);
  const shownBanks = rankedBanks.slice(0, 6);

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 via-slate-50 to-slate-50 text-slate-800" style={{ colorScheme: "light" }}>
      <HomeNav logo={branding.logo} />

      <MobileHero tr={tr} requestHref={requestHref} />
      <MobileSearch tr={tr} group={group} setGroup={setGroup} division={division} setDivision={pickDivision} divisions={divisions}
        district={district} setDistrict={setDistrict} districts={DISTRICTS.filter((d) => !division || divisionOf(d) === division)}
        area={area} setArea={setArea} areas={areas} dotOf={dotOf} onSearch={() => jump("bank-directory-m")} />

      {/* HERO (desktop) */}
      <header className="hidden md:block relative overflow-hidden bg-sky-50">
        <img src={`${IMG}/hero.webp`} alt="" className="hidden md:block absolute inset-0 w-full h-full object-cover object-[50%_25%]" />
        <div aria-hidden="true" className="hidden md:block absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-white/95 via-white/70 to-transparent" />
        <div className="relative max-w-6xl mx-auto px-4 -mt-5 md:mt-0 md:h-[clamp(350px,33.4vw,480px)] md:flex md:items-center">
          <div className="pb-2 md:pb-8">
            <span className="inline-flex items-center gap-1.5 pl-2 pr-3 py-1 rounded-full bg-red-100 text-red-700 text-[11px] md:text-xs font-bold">
              <img src={`${IMG}/drop.webp`} alt="" className="w-5 h-5 mix-blend-multiply" />{tr("bb.brand","Tshastho Blood Bank")}
            </span>
            <h1 className="mt-2 md:mt-3 text-[clamp(24px,7vw,32px)] md:text-5xl lg:text-6xl font-black leading-tight md:leading-[1.08] lg:leading-[1.08] tracking-tight text-blue-950">
              <span className="md:block">{tr("bb.hero1", "Donate Blood.")}</span>{" "}
              <span className="md:block text-emerald-600">{tr("bb.hero2", "Save Lives.")}</span>
            </h1>
            <p className="mt-1 md:mt-3 text-xs md:text-base lg:text-lg font-semibold text-blue-950/80 md:max-w-[340px] lg:max-w-md">{tr("bb.heroSub", "Find blood banks, search donors and request blood across Bangladesh.")}</p>
            <div className="grid grid-cols-2 gap-2 mt-3 md:flex md:gap-3 md:mt-6">
              <Link href={requestHref} className="flex items-center justify-center gap-1.5 whitespace-nowrap bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold text-sm md:text-base py-3 md:px-6 rounded-full shadow-lg shadow-red-600/30 hover:from-red-700 hover:to-rose-700 active:scale-95 transition">
                <Droplet size={18} className="fill-white" />{tr("bb.reqBtn","Request blood")}<ArrowRight data-rtl-flip="" size={16} className="max-[380px]:hidden" />
              </Link>
              <Link href="/blood-bank/donate" className="flex items-center justify-center gap-1.5 whitespace-nowrap bg-white text-blue-950 font-bold text-sm md:text-base py-3 md:px-6 rounded-full shadow-lg hover:bg-blue-50 active:scale-95 transition">
                <HeartHandshake size={18} className="text-blue-600" />{tr("bb.donor","Become a Donor")}
              </Link>
            </div>
          </div>
          <p aria-hidden="true" className={`${script.className} hidden lg:block absolute top-[24%] right-0 -rotate-6 text-center text-2xl xl:text-[28px] leading-none text-blue-950 [text-shadow:0_0_10px_white,0_0_4px_white]`}>
            Give Blood<br />Give Hope <span className="text-red-600">♥</span>
          </p>
        </div>
      </header>

      {/* SEARCH */}
      <section aria-label={tr("bb.searchTitle", "Search blood")} className="hidden md:block relative z-10 max-w-6xl mx-auto px-4 mt-3 md:-mt-8">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-lg shadow-blue-950/10 p-3 md:p-4 flex flex-col gap-3 md:flex-row md:items-end">
          <div className="hidden lg:flex items-center gap-2 self-center pr-1">
            <img src={`${IMG}/drop.webp`} alt="" className="w-10 h-10" />
            <p className="font-black text-blue-950 leading-tight">{tr("bb.searchA", "Search")}<br />{tr("bb.searchB", "Blood")}</p>
          </div>
          <div className="md:w-44 shrink-0">
            <p className="text-[11px] font-bold text-slate-500 mb-1">{tr("bb.district", "District")}</p>
            <div className="relative">
              <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
              {districtSelect}
            </div>
          </div>
          <div className="md:flex-1 min-w-0">
            <p className="text-[11px] font-bold text-slate-500 mb-1">{tr("bb.selGroup","Select blood group")}</p>
            <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5">
              {GROUPS.map((g) => (
                <button key={g.v} type="button" aria-pressed={group === g.v} onClick={() => setGroup(group === g.v ? "" : g.v)}
                  className={`min-h-[42px] py-1 rounded-xl font-extrabold text-sm leading-tight whitespace-nowrap transition ${group === g.v ? "bg-red-600 text-white shadow-md shadow-red-200" : "bg-slate-50 text-blue-950 border border-slate-200 hover:border-red-300"}`}>
                  <bdi dir="ltr">{g.l}</bdi>{stockTag(g.v)}
                </button>
              ))}
            </div>
          </div>
          <button type="button" onClick={() => jump("bank-directory")} className="shrink-0 flex items-center justify-center gap-2 bg-blue-600 text-white font-bold text-sm rounded-xl h-[42px] px-6 shadow-lg shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition">
            <Search size={18} />{tr("bb.search", "Search")}
          </button>
        </div>
        <div className="flex flex-wrap justify-center md:justify-start gap-1 md:gap-2 mt-3">
          {([["/blood-bank/me", tr("bb.profile","My blood profile"), User], ["/blood-bank/banks", tr("bb.banks","Blood banks"), Building2], ["/blood-bank/camps", tr("bb.camps","Donation camps"), CalendarDays]] as [string, string, typeof User][]).map(([href, label, Icon]) => (
            <Link key={href} href={href} className="inline-flex items-center gap-1 md:gap-1.5 whitespace-nowrap text-[11px] md:text-xs font-bold bg-white border border-slate-200 px-2 md:px-3 py-2 rounded-full text-blue-950 shadow-sm hover:border-blue-300 hover:text-blue-600 transition">
              <Icon size={14} className="text-blue-600" />{label}
            </Link>
          ))}
        </div>
      </section>

      {/* mobile e order-* diye sajano (md:hidden gulo shudhu phone e), desktop e dui column */}
      <main className="max-w-6xl mx-auto px-3 md:px-4 mt-4 pb-10 flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_340px] md:items-start">
        <div className="contents md:flex md:flex-col md:gap-4 md:min-w-0">
          <MobileDirectory tr={tr} banks={shownBanks} group={group} state={bankState} filtered={!!(division || district || area)} onClear={() => { setDivision(""); setDistrict(""); setArea(""); }} />
          <MobileEmergency tr={tr} requestHref={requestHref} />
          <MobileDonor tr={tr} onSearch={() => { setTab("donors"); jump("people"); }} />
          <MobileTiles tr={tr} />

          <section id="bank-directory" className={`hidden md:block min-w-0 scroll-mt-24 p-3 md:p-4 ${CARD}`}>
            <div className="flex items-center gap-3 mb-3">
              <img src={`${IMG}/bank.webp`} alt="" className="w-11 h-11 mix-blend-multiply" />
              <div className="flex-1 min-w-0">
                <h2 className="text-base md:text-xl font-black text-blue-950 leading-tight">{tr("bb.dirTitle", "Blood Bank Directory")}</h2>
                <p className="text-xs md:text-sm text-slate-500">{district ? `${tr("bb.dirIn", "Blood banks in")} ${district}` : tr("bb.dirSub", "Call before you go")}</p>
              </div>
              <Link href="/blood-bank/banks" className="shrink-0 inline-flex items-center gap-1 text-xs font-bold bg-blue-600 text-white px-3 py-2 rounded-full">{tr("bb.viewAll", "View all")}<ArrowRight data-rtl-flip="" size={13} /></Link>
            </div>
            {bankState === "ready" && shownBanks.some((b: any) => !b.stockUpdatedAt || Date.now() - new Date(b.stockUpdatedAt).getTime() > 7 * 86400000) && (
              <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 mb-3">{tr("bb.staleStock", "Some stock was not updated recently and may be outdated — please call the blood bank to confirm.")}</p>
            )}
            {bankState === "loading" ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 animate-pulse">{[0,1,2].map((i) => (<div key={i} className={`h-64 rounded-2xl bg-slate-100 ${i === 2 ? "hidden md:block" : ""}`} />))}</div>
            ) : bankState === "error" ? (
              <div className="text-sm font-semibold text-amber-700 bg-amber-50 rounded-xl p-4">{tr("bb.bankErr", "Could not load blood banks. Please refresh the page.")} <button type="button" onClick={() => window.location.reload()} className="ml-2 font-black underline">{tr("bb.retry","Retry")}</button></div>
            ) : (
              <>
                {shownBanks.length === 0 && (
                  <PremiumEmpty title={district ? `${tr("bb.noBankIn", "No blood bank listed yet in")} ${district}` : tr("bb.noBank", "No blood bank listed yet")} sub={tr("bb.noBankSub", "Try another district, or register your blood bank to help patients nearby.")} actionLabel={district && banks.length > 0 ? tr("bb.seeAllDist", "See all districts") : tr("bb.register", "Register")} onAction={district && banks.length > 0 ? () => setDistrict("") : undefined} href={district && banks.length > 0 ? undefined : "/register/blood-bank"} />
                )}
                <div className={`flex gap-3 md:grid md:overflow-visible md:pb-0 ${shownBanks.length > 1 ? "overflow-x-auto snap-x pb-1" : "flex-col"} ${shownBanks.length === 0 ? "md:grid-cols-1" : "md:grid-cols-2 lg:grid-cols-3"}`}>
                  {shownBanks.map((b: any) => (
                    <BankCard key={b.id} bank={b} group={group} tr={tr} single={shownBanks.length === 1} />
                  ))}
                  {(shownBanks.length < 3 || shownBanks.length % 3 !== 0) && (
                    <Link href="/register/blood-bank" className={`snap-start shrink-0 ${shownBanks.length > 1 ? "w-52" : "w-full"} md:w-auto ${shownBanks.length && shownBanks.length % 2 === 0 ? "md:col-span-2" : "md:col-span-1"} ${shownBanks.length % 3 === 1 ? "lg:col-span-2" : "lg:col-span-1"} flex flex-col items-center justify-center text-center gap-2 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 p-5 hover:border-blue-400 transition`}>
                      <img src={`${IMG}/bank.webp`} alt="" className="w-16 h-16 mix-blend-multiply" />
                      <span className="font-extrabold text-sm text-blue-950">{tr("bb.runBank", "Run a blood bank?")}</span>
                      <span className="text-xs text-slate-500">{tr("bb.runBankSub", "List it on Tshastho and manage your stock online.")}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold bg-white text-blue-600 border border-blue-200 rounded-full px-3 py-1.5">{tr("bb.register", "Register")}<ArrowRight data-rtl-flip="" size={13} /></span>
                    </Link>
                  )}
                </div>
              </>
            )}
          </section>

          <section id="people" className="order-4 md:order-none min-w-0 scroll-mt-24">
            <div className="flex gap-2 bg-slate-200/60 p-1 rounded-2xl">
              {(["requests", "donors"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition ${tab === t ? "bg-white shadow text-blue-950" : "text-slate-500"}`}>
                  {t === "requests" ? tr("bb.tabReq","Blood Requests") : tr("bb.tabDon","Donors")}
                  {t === "requests" && stats.open > 0 && <span className="ml-1.5 inline-block min-w-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] leading-5 align-middle">{stats.open}</span>}
                </button>
              ))}
            </div>
            <div className={`mt-3 grid grid-cols-1 gap-3 items-start ${!loading && items.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {loading ? (
            <div className="space-y-3">{[0,1,2].map((i) => (<div key={i} className="bg-white border border-slate-100 rounded-2xl p-4 flex gap-3 animate-pulse"><div className="w-14 h-14 rounded-2xl bg-slate-100" /><div className="flex-1 space-y-2"><div className="h-3 w-1/3 bg-slate-100 rounded" /><div className="h-4 w-2/3 bg-slate-100 rounded" /><div className="h-3 w-1/2 bg-slate-100 rounded" /></div></div>))}</div>
          ) : loadError ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-amber-100">
              <Droplet className="mx-auto text-amber-400 mb-2" size={36} />
              <p className="font-bold text-slate-700">{tr("bb.loadErr","Could not load. Please try again.")}</p>
              <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="inline-block mt-4 bg-red-600 text-white font-bold px-5 py-2.5 rounded-xl text-sm active:scale-95 transition">{tr("bb.retry","Retry")}</button>
            </div>
          ) : items.length === 0 ? (
            <PremiumEmpty title={tab === "requests" ? tr("bb.noReq","No open requests") : tr("bb.noDon","No donors found")} sub={tab === "requests" ? tr("bb.noReqSub","Nobody is asking for blood right now. You can post a request and nearby donors will be notified.") : tr("bb.noDonSub","No donors registered here yet. Be the first hero in your area.")} href={tab === "requests" ? "/blood-bank/request" : "/blood-bank/donate"} actionLabel={tab === "requests" ? tr("bb.reqBtn","Request blood") : tr("bb.firstDon","Become the first donor")} />
          ) : tab === "requests" ? (
            items.map((r) => (
              <div key={r.id} id={`req-${r.id}`} className={`scroll-mt-24 bg-white rounded-2xl border shadow-sm p-4 ${hl === r.id ? "border-red-400 ring-2 ring-red-200" : "border-slate-100"}`}>
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-xl font-extrabold shrink-0"><bdi dir="ltr">{groupLabel(r.bloodGroup)}</bdi></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${URG[r.urgency]?.c}`}>{URG[r.urgency]?.t}</span>
                      <span className="text-xs text-slate-400">{ago(r.createdAt)}</span>
                    </div>
                    <p className="font-bold text-slate-900 mt-1 flex items-center gap-1 truncate"><Hospital size={14} className="text-slate-400 shrink-0" />{r.hospital}</p>
                    <p className="text-sm text-slate-500 flex items-center gap-1"><MapPin size={13} />{[r.upazila, r.district].filter(Boolean).join(", ")} · {r.component === "PLATELET" ? "Platelets" : r.component === "PLASMA" ? "Plasma" : "Blood"} · <bdi>{r.units}</bdi> {r.component && r.component !== "WHOLE_BLOOD" ? "unit" : "bag"}{r.units > 1 ? "s" : ""}</p>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.hospital}, ${r.district}, Bangladesh`)}`} target="_blank" rel="noopener noreferrer" className="inline-block mt-1 text-xs font-bold text-red-600">Directions to hospital →</a>
                    {r.note && <p className="text-sm text-slate-600 mt-1 line-clamp-2">{r.note}</p>}
                  </div>
                </div>
                {phones[r.id] ? (
                  <a href={`tel:${phones[r.id]}`} className="mt-3 flex items-center justify-center gap-2 bg-emerald-600 text-white font-bold py-3 rounded-xl">
                    <Phone size={16} /> {tr("bb.call","Call")} <bdi dir="ltr">{phones[r.id]}</bdi>
                  </a>
                ) : (
                  <button onClick={() => respond(r.id)} className="mt-3 w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl active:scale-95 transition">
                    {tr("bb.canDonate","I can donate")}
                  </button>
                )}
                {msg[r.id] && <p className="text-xs text-red-600 mt-2 text-center">{msg[r.id]}</p>}
                <button onClick={() => share(r)} className="mt-2 w-full text-sm font-bold text-green-700 bg-green-50 py-2.5 rounded-xl">{tr("bb.share","Share on WhatsApp / Facebook")}</button>
            <button onClick={() => setReportTarget({ type: "REQUEST", id: r.id })} className="mt-1 w-full text-xs text-slate-400 hover:text-red-500 py-1">{tr("bb.report","Report this request")}</button>
                {r._count?.responses > 0 && <p className="text-xs text-slate-400 mt-2 text-center">{r._count.responses} {tr("bb.responded","donor(s) responded")}</p>}
              </div>
            ))
          ) : (
            items.map((d) => (
              <div key={d.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center text-xl font-extrabold shrink-0"><bdi dir="ltr">{groupLabel(d.bloodGroup)}</bdi></div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-900 flex items-center gap-1">{d.name}{d.verified && <BadgeCheck size={16} className="text-blue-500" />}</p>
                  <p className="text-sm text-slate-500 flex items-center gap-1"><MapPin size={13} />{[d.area, d.upazila, d.district].filter(Boolean).join(", ")}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-lg font-extrabold text-slate-900">{d.totalDonations}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">{tr("bb.donations","donations")}</p>
                </div>
                <div className="w-full">
                  {askMsg[d.id] ? (
                    <p className={`text-xs text-center font-bold rounded-xl py-2 ${askMsg[d.id].ok ? "text-emerald-700 bg-emerald-50" : "text-red-600 bg-red-50"}`}>{askMsg[d.id].t}</p>
                  ) : authLoading || myReqs === undefined ? (
                    <div className="h-9 rounded-xl bg-slate-100 animate-pulse" aria-hidden="true" />
                  ) : myReqs === null && !user ? (
                    <Link href="/login" className="block text-center text-sm font-bold text-red-600 bg-red-50 py-2 rounded-xl">{tr("bb.askLogin", "Log in to ask this donor")}</Link>
                  ) : myReqs === null ? (
                    <Link href="/blood-bank/request" className="block text-center text-sm font-bold text-slate-600 bg-slate-100 py-2 rounded-xl">{tr("bb.askNeedReq", "Post a request to ask donors")}</Link>
                  ) : (() => {
                    const q = myReqs.find((x: any) => x.bloodGroup === d.bloodGroup);
                    return q ? (
                      <button onClick={() => askDonor(d.id, q.id)} className="w-full text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 py-2 rounded-xl transition">{tr("bb.askDonor", "Ask this donor")}</button>
                    ) : (
                      <Link href="/blood-bank/request" className="block text-center text-sm font-bold text-slate-600 bg-slate-100 py-2 rounded-xl">{tr("bb.askNeedReq", "Post a request to ask donors")}</Link>
                    );
                  })()}
                <button onClick={() => setReportTarget({ type: "DONOR", id: d.id })} className="block ml-auto mt-1 text-[11px] text-slate-400 hover:text-red-500">{tr("bb.reportDonor","Report")}</button>
                </div>
              </div>
            ))
          )}

            </div>
          </section>

          {impact.length >= 2 && (
            <section className={`order-6 md:order-none p-4 ${CARD}`}>
              <h2 className="font-black text-blue-950">{tr("bb.impact", "Tshastho Blood Network")}</h2>
              <div className="flex divide-x divide-slate-100 mt-3">
                {impact.map(([n, , label, icon]) => (
                  <div key={label} className="flex-1 text-center px-2">
                    <img src={`${IMG}/${icon}.webp`} alt="" className="w-10 h-10 mx-auto mix-blend-multiply" />
                    <p className="text-2xl font-black text-blue-950 mt-1">{n}</p>
                    <p className="text-[11px] font-semibold text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="hidden relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-4 md:p-5 md:flex items-center gap-3 shadow-sm">
            <div className="flex-1 min-w-0">
              <h2 className="font-black text-blue-950 md:text-lg">{tr("bb.what", "What you can do here")}</h2>
              <ul className="mt-2 space-y-1.5">
                {[
                  tr("bb.what1", "See each blood bank's stock and when it was updated"),
                  tr("bb.what2", "Post a request to alert matching donors in your district"),
                  tr("bb.what3", "Check in 30 seconds if you may be able to donate"),
                  tr("bb.what4", "Find blood donation camps"),
                ].map((x) => (
                  <li key={x} className="flex items-start gap-2 text-xs md:text-sm font-semibold text-slate-600">
                    <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0"><Check size={11} strokeWidth={3.5} /></span>{x}
                  </li>
                ))}
              </ul>
              <Link href="/blood-bank/camps" className="inline-flex items-center gap-1 mt-3 text-xs font-bold bg-blue-600 text-white px-4 py-2 rounded-full">{tr("bb.camps","Donation camps")}<ArrowRight data-rtl-flip="" size={13} /></Link>
            </div>
            <img src={`${IMG}/bag.webp`} alt="" className="w-24 h-24 md:w-40 md:h-40 shrink-0 mix-blend-multiply" />
          </section>
        </div>

        <aside className="contents md:flex md:flex-col md:gap-4">
          <section className="hidden md:block relative overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm p-4">
            <div className="flex items-center gap-2">
              <img src={`${IMG}/people.webp`} alt="" className="w-10 h-10" />
              <div className="min-w-0">
                <h2 className="font-black text-blue-950 text-lg leading-tight">{tr("bb.findDonor", "Find a Donor")}</h2>
                <p className="text-[11px] font-semibold text-slate-500">{tr("bb.findDonorSub", "Search by group and district")}</p>
              </div>
            </div>
            <img src={`${IMG}/donor-polo.webp`} alt="" className="absolute bottom-0 -right-3 h-[150px] lg:h-[190px] w-auto mix-blend-multiply pointer-events-none" />
            <div className="relative mt-3 w-[60%] space-y-2">
              <div className="relative"><Droplet size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-red-600 pointer-events-none" />{groupSelect}</div>
              <div className="relative"><MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />{districtSelect}</div>
              <button type="button" onClick={() => { setTab("donors"); jump("people"); }} className="w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm py-2.5 rounded-xl shadow-lg shadow-emerald-600/30 active:scale-95 transition">
                <Search size={16} />{tr("bb.searchDonor", "Search donor")}
              </button>
            </div>
          </section>

          <section className="hidden rounded-2xl border border-red-100 bg-gradient-to-br from-red-50 to-rose-100 p-4 md:flex items-center gap-3 shadow-sm">
            <img src={`${IMG}/siren.webp`} alt="" className="w-16 h-16 shrink-0 mix-blend-multiply" />
            <div className="min-w-0">
              <h2 className="font-black text-red-700 leading-tight">{tr("bb.emTitle", "Emergency Blood Request")}</h2>
              <p className="text-xs font-semibold text-slate-600 mt-1">{tr("bb.emSub", "Need blood urgently? Post your request now.")}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                <Link href={requestHref} className="inline-flex items-center gap-1 bg-red-600 text-white font-bold text-xs px-4 py-2 rounded-full shadow-md shadow-red-600/30 active:scale-95 transition">{tr("bb.postReq", "Post request")}<ArrowRight data-rtl-flip="" size={13} /></Link>
                <a href="tel:999" className="inline-flex items-center gap-1 text-xs font-bold text-red-700"><Phone size={13} />{tr("bb.call999", "Life at risk? Call 999")}</a>
              </div>
            </div>
          </section>

          <div className="order-7 md:order-none [&>button]:mt-0"><EligibilityCheck /></div>

          <section className={`order-8 md:order-none p-4 flex gap-3 ${CARD}`}>
            <img src={`${IMG}/shield.webp`} alt="" className="w-14 h-14 shrink-0 mix-blend-multiply" />
            <div className="min-w-0">
              <h2 className="font-black text-blue-950">{tr("bb.safe", "Stay safe")}</h2>
              <ul className="mt-1.5 space-y-1">
                {[
                  tr("bb.safe1", "Never pay anyone for donating blood"),
                  tr("bb.safe2", "Call the blood bank to confirm stock"),
                  tr("bb.safe3", "Crossmatch at a licensed blood bank"),
                  tr("bb.safe4", "Report fake or abusive posts"),
                ].map((x) => (
                  <li key={x} className="flex items-start gap-1.5 text-xs font-semibold text-slate-600"><Check size={14} strokeWidth={3} className="text-emerald-600 shrink-0 mt-px" />{x}</li>
                ))}
              </ul>
              <span className="flex flex-wrap gap-x-4"><Link href="/blood-bank/disclaimer" className="inline-flex items-center gap-0.5 mt-2 text-xs font-bold text-blue-600">{tr("bb.safeMore", "Safety notice")}<ChevronRight data-rtl-flip="" size={13} /></Link><Link href="/blood-bank/leaderboard" className="inline-flex items-center gap-0.5 mt-2 text-xs font-bold text-blue-600">{tr("bb.leaderboard", "Leaderboard")}<ChevronRight data-rtl-flip="" size={13} /></Link><Link href="/blood-bank/heroes" className="inline-flex items-center gap-0.5 mt-2 text-xs font-bold text-blue-600">{tr("bb.heroes", "Hall of Heroes")}<ChevronRight data-rtl-flip="" size={13} /></Link></span>
            </div>
          </section>

          <section className="order-9 md:order-none relative overflow-hidden rounded-2xl bg-blue-900 aspect-[2/1] md:aspect-auto md:h-40 lg:h-44 shadow-lg">
            <img src={`${IMG}/lifesaver.webp`} alt="" className="absolute inset-0 w-full h-full object-cover object-right" />
            <div className="relative h-full w-[58%] flex flex-col justify-center pl-4 text-white">
              <h2 className="font-black text-lg md:text-base lg:text-lg leading-tight">{tr("bb.life1", "Be a Lifesaver")}<br />{tr("bb.life2", "Donate Blood!")}</h2>
              <p className="max-w-[135px] lg:max-w-[145px] text-[11px] font-semibold text-blue-100 mt-1">{tr("bb.lifeSub", "Your small act can make a big difference.")}</p>
              <Link href="/blood-bank/donate" className="self-start inline-flex items-center gap-1 mt-2.5 bg-white text-blue-900 font-bold text-xs px-4 py-2 rounded-full active:scale-95 transition">{tr("bb.donateNow", "Donate now")}<ArrowRight data-rtl-flip="" size={13} /></Link>
            </div>
          </section>
        </aside>
      </main>

      <ReportSheet target={reportTarget} onClose={() => setReportTarget(null)} />
      <FloatingCall phone={hotline} tr={tr} />
    </div>
  );
}
