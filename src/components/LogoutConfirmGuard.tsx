"use client";
import { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function LogoutConfirmGuard() {
  const { locale } = useLanguage() as any;
  const bn = locale === "bn";
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.("button,a") as HTMLElement | null;
      if (!el || el.closest("[data-logout-confirm]")) return;
      const label = `${el.getAttribute("aria-label") || ""} ${el.textContent || ""}`.trim().toLowerCase();
      const isLogout = label === "log out" || label === "logout" || label === "sign out" || label.endsWith(" log out") || label.endsWith(" logout") || label.includes("লগআউট") || label.includes("লগ আউট");
      if (!isLogout) return;
      // Blood-bank dashboard has its own Bangla modal (icon-only button).
      if (window.location.pathname.startsWith("/blood-bank/dashboard")) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      setOpen(true);
    };
    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);
  if (!open) return null;
  const confirm = async () => {
    setBusy(true);
    try { await fetch("/api/auth/logout", { method: "POST", credentials: "include" }); } catch {}
    try { localStorage.removeItem("tsh_auth_cache"); sessionStorage.clear(); } catch {}
    window.location.href = "/login";
  };
  return (
    <div data-logout-confirm className="fixed inset-0 z-[100] bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Logout confirm" onClick={() => !busy && setOpen(false)}>
      <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-black text-slate-900 text-lg">{bn ? "লগআউট করবেন?" : "Log out?"}</h2>
        <p className="text-sm text-slate-500 mt-1">{bn ? "লগআউট করলে আবার লগইন করতে হবে।" : "You will need to sign in again to access your dashboard."}</p>
        <div className="grid grid-cols-2 gap-2 mt-5">
          <button type="button" autoFocus disabled={busy} onClick={() => setOpen(false)} className="py-2.5 rounded-xl border border-slate-200 font-bold text-sm disabled:opacity-50">{bn ? "না, থাকি" : "No, stay"}</button>
          <button type="button" disabled={busy} onClick={confirm} className="py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm disabled:opacity-50">{busy ? "…" : bn ? "হ্যাঁ, লগআউট" : "Yes, log out"}</button>
        </div>
      </div>
    </div>
  );
}
