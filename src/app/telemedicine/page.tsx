"use client";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";

export default function TelemedicinePage() {
  const { locale } = useLanguage() as any;
  const t = (bn: string, en: string) => tr6(locale, bn, en);
  const steps = [
    [t("ডাক্তার বেছে নিন", "Choose a doctor"), t("বিশেষজ্ঞ ও ফি দেখে ভিডিও পরামর্শের ডাক্তার বেছে নিন।", "Pick a video-consultation doctor by specialty and fee.")],
    [t("সময় বুক করুন", "Book a time"), t("সুবিধাজনক তারিখ ও সময় বেছে অ্যাপয়েন্টমেন্ট নিশ্চিত করুন।", "Choose a convenient date and time and confirm your appointment.")],
    [t("ভিডিওতে পরামর্শ নিন", "Consult by video"), t("বাসা থেকে নিরাপদ ভিডিও কলে ডাক্তারের পরামর্শ নিন।", "Talk to the doctor on a secure video call from home.")],
    [t("প্রেসক্রিপশন পান", "Get your prescription"), t("পরামর্শ শেষে ডিজিটাল প্রেসক্রিপশন ও পরবর্তী নির্দেশনা পান।", "Receive a digital prescription and follow-up guidance after the visit.")],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <section className="rounded-3xl bg-gradient-to-br from-blue-700 to-emerald-600 p-8 text-white">
        <h1 className="text-3xl font-black md:text-4xl">{t("টেলিমেডিসিন", "Telemedicine")}</h1>
        <p className="mt-3 max-w-2xl text-blue-50">{t("বাসা থেকে ভিডিও কলে যাচাই করা ডাক্তারের পরামর্শ নিন — সারা বাংলাদেশে।", "Consult verified doctors by video call from home — across Bangladesh.")}</p>
        <Link href="/doctors" className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-blue-700">{t("ভিডিও পরামর্শের ডাক্তার খুঁজুন", "Find a video-consultation doctor")}</Link>
      </section>
      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([h, d], i) => (
          <div key={h} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <p className="text-2xl font-black text-emerald-600"><bdi>{i + 1}</bdi></p>
            <h2 className="mt-2 font-bold text-slate-900">{h}</h2>
            <p className="mt-1 text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>
      <section className="mt-10 rounded-2xl border border-red-100 bg-red-50 p-5">
        <h2 className="font-bold text-red-800">{t("জরুরি অবস্থায় অপেক্ষা করবেন না", "Do not wait in an emergency")}</h2>
        <p className="mt-1 text-sm text-red-700">{t("জীবনঝুঁকি থাকলে আগে ৯৯৯-এ কল করুন। টেলিমেডিসিন জরুরি সেবার বিকল্প নয়।", "If life is at risk, call 999 first. Telemedicine is not a substitute for emergency care.")}</p>
        <a href="tel:999" className="mt-3 inline-block rounded-full bg-red-600 px-5 py-2.5 font-bold text-white">{t("জরুরি: ৯৯৯", "Emergency: 999")}</a>
      </section>
    </main>
  );
}
