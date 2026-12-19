"use client";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";

export default function AuthGateSkeleton({ title = "Blood Bank" }: { title?: string }) {
  const { locale } = useLanguage() as any;
  const checking = tr6(locale, "আপনার অ্যাকাউন্ট যাচাই করা হচ্ছে…", "Checking your account…");
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4" aria-busy="true" aria-label={checking}>
      <div className="bg-white rounded-3xl p-8 shadow-xl max-w-sm w-full">
        <div className="mx-auto h-12 w-12 rounded-full bg-red-100 animate-pulse" />
        <div className="mx-auto mt-5 h-5 w-44 rounded-full bg-slate-200 animate-pulse" />
        <div className="mx-auto mt-3 h-3.5 w-64 max-w-full rounded-full bg-slate-100 animate-pulse" />
        <div className="mt-6 h-12 rounded-xl bg-slate-200 animate-pulse" />
        <p className="mt-4 text-center text-xs font-semibold text-slate-400">{checking}</p>
      </div>
    </div>
  );
}
