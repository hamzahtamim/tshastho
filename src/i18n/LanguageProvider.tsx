"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DEFAULT_LOCALE, LOCALES, dictionaries } from "./dictionaries";
import { KEY6 } from "@/lib/i18n6";

const Ctx = createContext<any>({ locale: "en", dir: "ltr", setLocale: () => {}, t: (k: string, f?: string) => f ?? k });
const ok = (l?: string | null) => !!l && LOCALES.some((x) => x.code === l);
const dirOf = (l: string) => LOCALES.find((x) => x.code === l)?.dir || "ltr";
const persist = (l: string) => {
  try {
    localStorage.setItem("tshastho_lang", l);
    document.cookie = `tshastho_lang=${l}; path=/; max-age=31536000; samesite=lax`;
  } catch {}
};

export function LanguageProvider({ initialLocale, children }: { initialLocale?: string; children: React.ReactNode }) {
  // Hydration-safe: first client render MUST match the server render, so the
  // initializer only uses the server-provided initialLocale (from the
  // tshastho_lang cookie in layout.tsx) — never localStorage/navigator.
  // Reading localStorage here was the hydration mismatch (server "Home",
  // client "হোম") and the language flash.
  const [locale, setL] = useState<string>(() => (ok(initialLocale) ? initialLocale! : DEFAULT_LOCALE));
  const dir = dirOf(locale);
  const synced = useRef(false);

  // After mount only: if there was no cookie, adopt saved/detected language
  // once and persist it as a cookie so the next load is server-rendered in
  // the right language with no flash at all.
  useEffect(() => {
    if (synced.current) return;
    synced.current = true;
    if (ok(initialLocale)) return;
    try {
      const s = localStorage.getItem("tshastho_lang");
      if (ok(s)) { persist(s!); if (s !== locale) setL(s!); return; }
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const n = (navigator.language || "en").slice(0, 2).toLowerCase();
      const detected = tz === "Asia/Dhaka" ? "bn" : ok(n) ? n : DEFAULT_LOCALE;
      persist(detected);
      if (detected !== locale) setL(detected);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "tshastho_lang" && ok(e.newValue)) setL(e.newValue!);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLocale = useCallback((l: string) => {
    if (!ok(l)) return;
    persist(l);
    try {
      document.documentElement.lang = l;
      document.documentElement.dir = dirOf(l);
    } catch {}
    try {
      flushSync(() => setL(l));
    } catch {
      setL(l);
    }
  }, []);

  const t = useCallback(
    (k: string, f?: string) =>
      dictionaries[locale]?.[k] ?? KEY6[locale]?.[k] ?? dictionaries.en[k] ?? f ?? k,
    [locale]
  );
  const value = useMemo(() => ({ locale, dir, setLocale, t }), [locale, dir, setLocale, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useLanguage = () => useContext(Ctx);
