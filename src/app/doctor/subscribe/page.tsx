"use client";
// Copied from doctor-premium + patched for KYC/subscription consistency.
// Truth in this codebase: there is NO doctor plan/payment model yet, only
// a super-admin toggle (doctor_subscription_enforced). This page reads
// /api/doctor/subscription and says exactly which state the doctor is in.
// KYC (identity verification -> public bookability) and subscription
// (paid features) are separate things and are never conflated here.
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, ShieldAlert, CheckCircle, Clock, XCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function DoctorSubscribePage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [state, setState] = useState<any>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch("/api/doctor/subscription", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => (d.success ? setState(d) : setFailed(true)))
      .catch(() => setFailed(true));
  }, [user]);

  if (loading) return <div className="p-6 text-center text-sm text-slate-500">লোড হচ্ছে…</div>;
  if (!user) {
    return (
      <div className="mx-auto max-w-lg p-6 text-center">
        <p className="text-sm text-slate-600">Subscription দেখতে ডাক্তার হিসেবে লগইন করুন।</p>
        <Link href="/login" className="mt-4 inline-block rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">লগইন করুন</Link>
      </div>
    );
  }

  const enforced = state?.subscription?.enforced;
  const kyc = state?.kyc?.status as string | undefined;
  const bookable = state?.kyc?.bookable;

  return (
    <div className="mx-auto max-w-lg space-y-4 p-4 md:p-6 pb-24">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-6 text-white shadow">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Crown size={22} /> Subscription</h1>
        <p className="mt-1 text-sm opacity-90">e-Prescription ar Doctor module-er feature subscription-er moddhe.</p>
      </div>

      {!state && !failed && (
        <div className="h-28 animate-pulse rounded-3xl border border-slate-100 bg-white" aria-busy="true" />
      )}
      {failed && (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-sm font-semibold text-red-700">
          Subscription status load kora jayni. Page refresh kore abar try korun.
        </div>
      )}

      {state && (
        <div className="rounded-3xl border bg-white p-5 text-sm text-slate-600 space-y-2">
          {enforced ? (
            <>
              <p className="font-bold text-slate-800">Subscription ekhon enforced ache.</p>
              <p>
                Kintu plan / payment system ekhono setup hoyni — tai ekhane payment neya
                jacche na. Plan chalu holei ei page-ei payment option ashbe; totodin
                feature unlock-er jonno admin-er shathe jogajog korun. Kono taka ekhono
                kata hoyni.
              </p>
            </>
          ) : (
            <>
              <p className="font-bold text-slate-800">Ekhon subscription chalu nei — sob feature free.</p>
              <p>
                Prescription, chamber, serial — sob feature ekhon bina subscription-ei
                cholche. Plan chalu hole agei ekhane janano hobe, hothat kore kichu
                bondho hobe na.
              </p>
            </>
          )}
        </div>
      )}

      {state && (
        <div className={`rounded-3xl border p-5 text-sm ${bookable ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
          <p className="flex items-center gap-2 font-bold text-slate-800">
            {kyc === "VERIFIED" ? <CheckCircle size={17} className="text-emerald-600" />
              : kyc === "REJECTED" ? <XCircle size={17} className="text-red-600" />
              : <Clock size={17} className="text-amber-600" />}
            KYC: {kyc || "PENDING"}
          </p>
          <p className="mt-1 text-slate-600">
            {bookable
              ? "KYC approved — apnar profile publicly bookable. Subscription ar KYC alada jinis; KYC verified manei paid subscription na."
              : "KYC approve na hole subscription thakleo online booking chalu hobe na. Age Profile & KYC theke BMDC License / NID verify koran."}
          </p>
          {!bookable && (
            <Link href="/doctor/profile" className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700">
              <ShieldAlert size={14} /> Profile &amp; KYC-te jan
            </Link>
          )}
        </div>
      )}

      <button onClick={() => router.back()} className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-medium">Fire jao</button>
    </div>
  );
}
