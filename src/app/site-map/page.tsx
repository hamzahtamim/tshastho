"use client";
import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";

export default function SiteMapPage() {
  const { locale } = useLanguage() as any;
  const t = (bn: string, en: string) => tr6(locale, bn, en);
  const groups: [string, [string, string][]][] = [
    [t("প্রধান সেবা", "Main services"), [
      [t("ডাক্তার", "Doctors"), "/doctors"], [t("হাসপাতাল", "Hospitals"), "/hospitals"],
      [t("ডায়াগনস্টিক", "Diagnostics"), "/diagnostics"], [t("ওষুধ", "Medicines"), "/medicines"],
      [t("অ্যাম্বুলেন্স", "Ambulance"), "/ambulance"], [t("ব্লাড ব্যাংক", "Blood Bank"), "/blood-bank"],
      [t("হোম কেয়ার", "Home Care"), "/home-care"], [t("টেলিমেডিসিন", "Telemedicine"), "/telemedicine"],
    ]],
    [t("সেবাদাতা", "Providers"), [
      [t("অ্যাম্বুলেন্স সেবাদাতা", "Ambulance Provider"), "/ambulance/provider"],
      [t("হোম কেয়ার সেবাদাতা", "Home Care Provider"), "/home-care/provider"],
      [t("রক্তদাতা হোন", "Become a Donor"), "/blood-bank/donate"],
    ]],
    [t("সহায়তা", "Support"), [
      [t("আমাদের সম্পর্কে", "About Us"), "/about"], [t("সাহায্য কেন্দ্র", "Help Center"), "/help"],
      [t("সাধারণ প্রশ্ন", "FAQ"), "/faq"], [t("যোগাযোগ", "Contact"), "/contact"],
      [t("গোপনীয়তা নীতি", "Privacy Policy"), "/privacy"], [t("সেবার শর্ত", "Terms of Service"), "/terms"],
    ]],
  ];
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-black text-slate-900">{t("সাইটম্যাপ", "Sitemap")}</h1>
      <p className="mt-2 text-slate-600">{t("Tshastho-র সব প্রধান পেজ এক জায়গায়।", "All main Tshastho pages in one place.")}</p>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {groups.map(([title, links]) => (
          <section key={title} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-slate-900">{title}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {links.map(([label, href]) => (
                <li key={href}><Link href={href} className="text-blue-700 hover:underline">{label}</Link></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
