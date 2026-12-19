"use client";

// DoctorGate — /doctor/* panel-er dorja.
// FLASH FIX: age useAuth-er loading flag ignore kore cookie dekhe
// siddhanto newa hoto. Session cookie httpOnly hole document.cookie-te
// dekha jay na, tai login kora doctor-keo prothome Bangla "login korun"
// gate flash korto, tarpor panel khulto. Ekhon session jana na porjonto
// (loading=true) shudhu skeleton — gate-o na, faka page-o na.
// Session jana hole: doctor/staff/admin hole children, na hole Bangla gate.

import Link from "next/link";
import { Stethoscope, LogIn, Search, Home, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

const ALLOWED = ["DOCTOR", "DOCTOR_STAFF", "SUPER_ADMIN"];

function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="লোড হচ্ছে" className="min-h-[80vh] bg-slate-50">
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <div className="h-6 w-24 animate-pulse rounded-lg bg-slate-200" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="hidden sm:block h-8 w-20 animate-pulse rounded-lg bg-slate-200" />
          ))}
          <div className="ml-auto h-9 w-9 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-slate-200" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-slate-200" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-3xl bg-white border border-slate-100" />
          ))}
        </div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-3xl bg-white border border-slate-100" />
        ))}
        <p className="text-center text-sm font-semibold text-slate-400 pt-2">ডাক্তার প্যানেল লোড হচ্ছে…</p>
      </div>
    </div>
  );
}

export default function DoctorGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  // Session ekhono jana nei — skeleton, kono gate flash na.
  if (loading) return <PanelSkeleton />;
  if (user && ALLOWED.includes(user.role)) return <>{children}</>;

  const wrongRole = !!user;
  return (
    <div className="min-h-[70vh] grid place-items-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/60 p-7 text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-teal-500 grid place-items-center text-white shadow-lg shadow-blue-200">
          {wrongRole ? <ShieldAlert size={30} /> : <Stethoscope size={30} />}
        </div>
        <h1 className="mt-5 text-xl font-black text-slate-800">
          {wrongRole ? "এই প্যানেলটি শুধু ডাক্তারদের জন্য" : "ডাক্তার প্যানেলে ঢুকতে লগইন করুন"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          {wrongRole
            ? "আপনি অন্য ধরনের অ্যাকাউন্ট দিয়ে লগইন করা আছেন, তাই ডাক্তার প্যানেল খোলা যাচ্ছে না। ডাক্তার অ্যাকাউন্ট দিয়ে লগইন করুন, অথবা রোগী হিসেবে ডাক্তার খুঁজুন।"
            : "এটি Tshastho ডাক্তার প্যানেল — অ্যাপয়েন্টমেন্ট, প্রেসক্রিপশন ও চেম্বার পরিচালনার জায়গা। আপনার ডাক্তার অ্যাকাউন্ট দিয়ে লগইন করলেই প্যানেল খুলে যাবে।"}
        </p>
        <div className="mt-6 grid gap-2.5">
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700"
          >
            <LogIn size={17} /> ডাক্তার হিসেবে লগইন করুন
          </Link>
          <Link
            href="/doctors"
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
          >
            <Search size={17} /> ডাক্তার খুঁজুন
          </Link>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
          >
            <Home size={16} /> হোমে ফিরুন
          </Link>
        </div>
        <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
          জরুরি অবস্থায় দেরি না করে{" "}
          <a href="tel:999" className="font-bold text-red-500">999</a>
          -এ কল করুন।
        </p>
      </div>
    </div>
  );
}
