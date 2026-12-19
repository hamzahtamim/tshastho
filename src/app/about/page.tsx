"use client";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";

export default function AboutPage() {
  const { locale } = useLanguage() as any;
  const t = (bn: string, en: string) => tr6(locale, bn, en);
  const services: [string, string, string][] = [
    [t("ডাক্তার", "Doctors"), "/doctors", t("যাচাই করা বিশেষজ্ঞের অ্যাপয়েন্টমেন্ট ও ভিডিও পরামর্শ।", "Appointments and video consultations with verified specialists.")],
    [t("হাসপাতাল", "Hospitals"), "/hospitals", t("বাংলাদেশের হাসপাতাল, বিভাগ ও সেবা খুঁজুন।", "Find hospitals, departments and services across Bangladesh.")],
    [t("ডায়াগনস্টিক", "Diagnostics"), "/diagnostics", t("টেস্টের দাম তুলনা করে অনলাইনে বুক করুন।", "Compare test prices and book online.")],
    [t("ওষুধ", "Medicines"), "/medicines", t("প্রেসক্রিপশনসহ নিরাপদে ওষুধ অর্ডার করুন।", "Order medicines safely, with prescription checks.")],
    [t("অ্যাম্বুলেন্স", "Ambulance"), "/ambulance", t("৬৪ জেলায় যাচাই করা অ্যাম্বুলেন্সের অনুরোধ করুন।", "Request a verified ambulance in all 64 districts.")],
    [t("ব্লাড ব্যাংক", "Blood Bank"), "/blood-bank", t("রক্তদাতা ও ব্লাড ব্যাংক খুঁজুন, সবসময় বিনামূল্যে।", "Find blood donors and blood banks, always free.")],
    [t("হোম কেয়ার", "Home Care"), "/home-care", t("বাসায় নার্স, কেয়ারগিভার ও ফিজিওথেরাপি সেবা।", "Nurse, caregiver and physiotherapy care at home.")],
    [t("টেলিমেডিসিন", "Telemedicine"), "/telemedicine", t("বাসা থেকে ভিডিও কলে ডাক্তারের পরামর্শ।", "Doctor consultation by video call from home.")],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <section className="rounded-3xl bg-gradient-to-br from-blue-950 to-emerald-700 p-8 text-white">
        <h1 className="text-3xl font-black md:text-4xl">{t("আমাদের সম্পর্কে", "About Us")}</h1>
        <p className="mt-3 max-w-2xl text-blue-50">{t("Tshastho বাংলাদেশের সংযুক্ত স্বাস্থ্যসেবা প্ল্যাটফর্ম — ডাক্তার, হাসপাতাল, ডায়াগনস্টিক, ফার্মেসি, অ্যাম্বুলেন্স, ব্লাড ব্যাংক ও হোম কেয়ার এক জায়গায়।", "Tshastho is Bangladesh's connected healthcare platform — doctors, hospitals, diagnostics, pharmacy, ambulance, blood bank and home care in one place.")}</p>
        <p className="mt-2 font-bold text-emerald-200">{t("সংযুক্ত স্বাস্থ্যসেবা। বিশ্বস্ত যত্ন।", "Connected Healthcare. Trusted Care.")}</p>
      </section>
      <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {services.map(([h, href, d]) => (
          <Link key={href} href={href} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md">
            <h2 className="font-bold text-slate-900">{h}</h2>
            <p className="mt-1 text-sm text-slate-600">{d}</p>
          </Link>
        ))}
      </section>
      <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="font-bold text-slate-900">{t("আমাদের প্রতিশ্রুতি", "Our promise")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{t("যাচাই করা সেবাদাতা, স্বচ্ছ দাম এবং জরুরি অবস্থায় ৯৯৯-কে সবার আগে রাখা — এটাই Tshastho-র ভিত্তি। রক্ত কেনাবেচা হয় না; রক্তদান সম্পূর্ণ স্বেচ্ছামূলক।", "Verified providers, transparent prices, and 999 first in an emergency — that is the foundation of Tshastho. Blood is never bought or sold; donation is fully voluntary.")}</p>
      </section>
    </main>
  );
}
