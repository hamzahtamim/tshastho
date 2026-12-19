"use client";

import { Heart, Mail } from "lucide-react";

import Link from "next/link";
import { HeartPulse, MapPin, Phone } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { tr6 } from "@/lib/i18n6";

const columns = [
  { title: "Quick Links", links: [["Home", "/"], ["Services", "/#services"], ["About", "/about"], ["Contact", "/contact"]] },
  { title: "Our Services", links: [["Doctors", "/doctors"], ["Hospitals", "/hospitals"], ["Diagnostics", "/diagnostics"], ["Medicines", "/medicines"], ["Ambulance", "/ambulance"], ["Blood Bank", "/blood-bank"], ["Home Care", "/home-care"], ["Telemedicine", "/telemedicine"]] },
  { title: "Resources", links: [["Book Appointment", "/doctors"], ["Telemedicine", "/telemedicine"], ["Home Care", "/home-care"], ["Emergency 999", "tel:999"]] },
  { title: "Support", links: [["Help Center", "/help"], ["FAQ", "/faq"], ["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"], ["Sitemap", "/site-map"]] },
];

export default function HomeFooter({ logo, hotline }: { logo?: string | null; hotline: string }) {
  const { t, locale } = useLanguage();
  const bn = locale === "bn";
  const BN: Record<string,string> = {"Quick Links":"দ্রুত লিংক","Our Services":"আমাদের সেবা","Support":"সহায়তা","Resources":"রিসোর্স","Home":"হোম","Services":"সেবা","About":"আমাদের সম্পর্কে","Contact":"যোগাযোগ","Doctors":"ডাক্তার","Hospitals":"হাসপাতাল","Diagnostics":"ডায়াগনস্টিক","Medicines":"ওষুধ","Ambulance":"অ্যাম্বুলেন্স","Blood Bank":"ব্লাড ব্যাংক","Help Center":"সহায়তা কেন্দ্র","FAQ":"সাধারণ প্রশ্ন","Privacy Policy":"গোপনীয়তা নীতি","Terms of Service":"সেবার শর্ত","Sitemap":"সাইটম্যাপ","Contact Us":"যোগাযোগ করুন","Book Appointment":"অ্যাপয়েন্টমেন্ট বুক করুন","Emergency 999":"জরুরি ৯৯৯","Telemedicine":"টেলিমেডিসিন","Home Care":"হোম কেয়ার"};
  const L = (label:string) => bn ? (BN[label] || t("w." + label, label)) : t("w." + label, label);
  return (
    <footer className="bg-gradient-to-br from-blue-950 via-blue-900 to-emerald-700 text-blue-100 pt-10 pb-6">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 lg:grid-cols-[1.25fr_0.75fr_0.9fr_0.85fr_0.9fr_1.15fr] gap-6 lg:gap-5">
          <div className="col-span-2 lg:col-span-1">
            <img src={logo || "/logo.png"} alt="Tshastho" className="h-11 object-contain bg-white rounded-xl px-3 py-1.5" />
            <p className="mt-3 text-sm">{locale==="bn"||locale==="en"?t("w.foot.tag2", "Integrated HealthTech Platform for a Healthier Bangladesh."):tr6(locale,"","Integrated HealthTech Platform for a Healthier Bangladesh.")}</p>
          </div>
          {columns.map((c) => (
            <div key={c.title}>
              <h4 className="mb-3 text-sm font-bold text-white">{L(c.title)}</h4>
              <ul className="space-y-2 text-sm">
                {c.links.map(([label, href]) => (<li key={href}><Link href={href} className="hover:text-white">{L(label)}</Link></li>))}
              </ul>
            </div>
          ))}
          <div className="col-span-2 lg:col-span-1 text-sm space-y-3">
            <h4 className="font-bold text-white">{L("Contact Us")}</h4>
            <a href="tel:999" className="flex items-center gap-2 font-black text-white"><Phone size={16} />{tr6(locale,"জরুরি: ৯৯৯","Emergency: 999")}</a>
            {hotline && <a href={`tel:${hotline}`} className="flex items-center gap-2"><Phone size={16} />{hotline}</a>}
            <p className="flex items-center gap-2"><MapPin size={16} />{tr6(locale,"বাংলাদেশ","Bangladesh")}</p>
            <p className="flex items-center gap-2 pt-2 font-black text-white"><HeartPulse size={52} className="text-emerald-300 shrink-0" />{tr6(locale,"একসাথে সুস্থ বাংলাদেশ","A Healthier Bangladesh Together")}</p>
          </div>
        </div>
        <div className="mt-8 pt-5 border-t border-white/15 flex flex-col md:flex-row justify-between gap-2 text-sm text-center">
          <p>© {new Date().getFullYear()} Tshastho. {t("foot.rights")}</p>
          <p className="flex items-center justify-center gap-1">{tr6(locale,"ভালোবাসা দিয়ে তৈরি ❤ সুস্থ বাংলাদেশের জন্য","Designed with ❤ for a Healthier Bangladesh")}</p>
        </div>
      </div>
    </footer>
  );
}
