"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Bell, ChevronDown, Menu, Search, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const NAV: [string, string][] = [
  ["Home", "/"], ["Find Doctors", "/doctors"], ["Hospitals", "/hospitals"],
  ["Pharmacy", "/medicines"], ["Diagnostics", "/diagnostics"], ["Blood Bank", "/blood-bank"],
];
const MORE: [string, string][] = [
  ["Ambulance", "/ambulance"], ["Ambulance Provider", "/ambulance/provider"], ["Telemedicine", "/telemedicine"], ["Home Care", "/home-care"], ["Home Care Provider", "/home-care/provider"],
  ["About Us", "/about"], ["Contact", "/contact"], ["Help Center", "/help"], ["FAQ", "/faq"],
];
const ROLE: Record<string, string> = { CUSTOMER: "Patient", DOCTOR: "Doctor", SUPER_ADMIN: "Admin", HOSPITAL_ADMIN: "Hospital" };

function BellButton() {
  const { unread } = useNotifications({ sound: false });
  const { t } = useLanguage();
  return (
    <Link href="/dashboard/notifications" aria-label={t("dn.notifications", "Notifications")}
      className="relative h-10 w-10 md:h-11 md:w-11 shrink-0 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:text-blue-600">
      <Bell size={20} />
      {unread > 0 && <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}

/** Ekta-i premium public header sob page-e: nav + auth/avatar/bell (999 banner nai — footer/Tee/ambulance-e ache).
 *  Panel/login/register-e render hoy na (tader nijer nav ache). */
export default function UnifiedHeader() {
  const path = usePathname() || "/";
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage() as any;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  if (/^\/(hospital(?=\/|$)|doctor|diagnostic|pharmacy|admin|dashboard|login|register)(\/|$)/.test(path)) return null;
  const isDetail = /^\/(doctors|hospitals|medicines|diagnostics|blood-bank)\/[^/]+/.test(path);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const query = q.trim();
    if (path === "/doctors") window.dispatchEvent(new CustomEvent("tshastho:doctor-search", { detail: query }));
    else router.push("/doctors" + (query ? `?q=${encodeURIComponent(query)}` : ""));
  };
  const linkCls = (href: string) =>
    `px-1.5 xl:px-2 py-2 text-[13px] xl:text-sm font-semibold whitespace-nowrap transition-colors ${path === href || (href !== "/" && path.startsWith(href)) ? "text-blue-600 border-b-2 border-blue-600" : "text-slate-700 hover:text-blue-600"}`;
  return (
    <header className="sticky top-0 z-50">
      <nav className="bg-white/90 backdrop-blur-md border-b border-slate-200/60 shadow-sm">
        <div className="max-w-[1680px] mx-auto px-3 sm:px-4 xl:px-8 h-16 md:h-[76px] flex items-center gap-2 xl:gap-4">
          {isDetail && (
            <button type="button" onClick={() => router.back()} aria-label={t("nav.back", "Back")}
              className="md:hidden h-10 w-10 -ms-1 shrink-0 rounded-full flex items-center justify-center text-slate-800 active:bg-slate-100">
              <ArrowLeft size={22} />
            </button>
          )}
          <Link href="/" className="shrink-0 min-w-0">
            <img src="/logo.png" alt="Tshastho" className="h-8 md:h-11 w-auto object-contain" />
          </Link>
          <div className="hidden lg:flex items-center gap-0.5 xl:gap-2 min-w-0 shrink">
            {NAV.map(([label, href]) => (
              <Link key={href} href={href} className={linkCls(href)}>{t("w." + label, label)}</Link>
            ))}
            <div className="relative group">
              <button type="button" className="flex items-center gap-1 px-1.5 xl:px-2 py-2 text-[13px] xl:text-sm font-semibold text-slate-700 hover:text-blue-600 whitespace-nowrap">
                {t("w.More", "More")} <ChevronDown size={14} />
              </button>
              <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 transition absolute left-0 top-full w-48 p-2 rounded-2xl bg-white shadow-xl z-50">
                {MORE.map(([label, href]) => (
                  <Link key={href} href={href} className="block px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:bg-blue-50">{t("w." + label, label)}</Link>
                ))}
              </div>
            </div>
          </div>
          <form onSubmit={submit} className="relative hidden md:block flex-1 min-w-[140px] max-w-[210px] xl:max-w-[260px] ms-auto">
            <Search size={18} className="absolute start-4 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("dd.navSearch", "Search doctors, specialties...")}
              className="w-full h-11 ps-11 pe-4 rounded-full bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </form>
          <div className="ms-auto md:ms-0 flex items-center gap-1.5 md:gap-3 shrink-0">
            <LanguageSwitcher />
            {authLoading ? (
              <span aria-hidden="true" className="flex items-center gap-1.5 md:gap-3 shrink-0">
                <span className="h-10 w-10 md:h-11 md:w-11 rounded-full bg-slate-200 animate-pulse" />
                <span className="flex items-center gap-2.5 ps-1 pe-1 md:pe-4 h-10 md:h-12 rounded-full bg-white border border-slate-200">
                  <span className="h-8 w-8 md:h-9 md:w-9 rounded-full bg-slate-200 animate-pulse shrink-0" />
                  <span className="hidden xl:block w-[92px] space-y-1.5">
                    <span className="block h-3 rounded bg-slate-200 animate-pulse" />
                    <span className="block h-2.5 w-14 rounded bg-slate-100 animate-pulse" />
                  </span>
                </span>
              </span>
            ) : user ? (
              <>
                <BellButton />
                <Link href="/dashboard" aria-label={t("nav.dashboard", "Dashboard")}
                  className="flex items-center gap-2.5 ps-1 pe-1 md:pe-4 h-10 md:h-12 rounded-full bg-white border border-slate-200 shadow-sm hover:shadow">
                  <span className="h-8 w-8 md:h-9 md:w-9 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center overflow-hidden text-sm shrink-0">
                    {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" /> : (user.name || "U").charAt(0).toUpperCase()}
                  </span>
                  <span className="leading-tight text-start hidden xl:block max-w-[150px]">
                    <span className="block text-sm font-bold text-slate-900 truncate">{user.name}</span>
                    <span className="block text-xs text-slate-500">{ROLE[user.role] || t("nav.dashboard", "Dashboard")}</span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-bold text-slate-700 hover:text-blue-600 px-1.5 md:px-2 whitespace-nowrap">{t("nav.login", "Login")}</Link>
                <Link href="/register" className="max-md:hidden bg-blue-600 text-white px-5 xl:px-6 py-2.5 rounded-full text-sm font-bold shadow-lg shadow-blue-500/30 hover:bg-blue-700 whitespace-nowrap">{t("nav.signup", "Sign up")}</Link>
              </>
            )}
            <button type="button" aria-label={t("px.57f5f5ef", "Menu")} aria-expanded={open} onClick={() => setOpen(!open)}
              className="lg:hidden h-10 w-10 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center">
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {open && (
          <div className="lg:hidden grid grid-cols-2 gap-2 p-4 border-t border-slate-100 bg-white">
            {[...NAV, ...MORE].map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}
                className={`px-4 py-3 rounded-xl text-sm font-semibold ${path === href ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-800"}`}>
                {t("w." + label, label)}
              </Link>
            ))}
            {authLoading ? (
              <span aria-hidden="true" className="col-span-2 h-11 rounded-full bg-slate-200 animate-pulse" />
            ) : user ? (
              <Link href="/dashboard" onClick={() => setOpen(false)} className="col-span-2 px-4 py-3 rounded-full bg-blue-600 text-center text-sm font-bold text-white">{t("nav.dashboard", "Dashboard")}</Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)} className="px-4 py-3 rounded-full bg-sky-50 text-center text-sm font-bold text-blue-950">{t("nav.login", "Login")}</Link>
                <Link href="/register" onClick={() => setOpen(false)} className="px-4 py-3 rounded-full bg-blue-600 text-center text-sm font-bold text-white">{t("nav.signup", "Sign up")}</Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
