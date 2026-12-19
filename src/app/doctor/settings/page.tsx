"use client";

// /doctor/settings — shob setting ek jaygay (hub). Age profile, practice
// settings, chamber, schedule alada alada chhilo ar nav thekei pawa jeto na.

import Link from "next/link";
import {
  User, Settings2, Building2, CalendarClock, Star, MessageSquare,
  CreditCard, Award, FileText, Users, Bell, ChevronRight, Wallet, QrCode, Crown,
} from "lucide-react";

const GROUPS: { title: string; items: { href: string; icon: any; title: string; desc: string; color: string }[] }[] = [
  {
    title: "আমার পরিচয় ও Profile",
    items: [
      { href: "/doctor/profile", icon: User, title: "Profile & KYC", desc: "নাম, specialty, degree, fee, ছবি, signature — রোগী ও Google যা দেখে", color: "bg-blue-50 text-blue-600" },
      { href: "/doctor/reviews", icon: Star, title: "রোগীদের Review", desc: "Rating, মন্তব্য আর report — সব এক জায়গায়", color: "bg-amber-50 text-amber-600" },
      { href: "/doctor/referral", icon: QrCode, title: "আমার Referral Code", desc: "নিজের code ও QR share করুন", color: "bg-violet-50 text-violet-600" },
    ],
  },
  {
    title: "Chamber ও সময়",
    items: [
      { href: "/doctor/chambers", icon: Building2, title: "আমার Chamber", desc: "চেম্বারের ঠিকানা, ফোন, primary chamber ও chamber fee", color: "bg-teal-50 text-teal-600" },
      { href: "/doctor/schedule", icon: CalendarClock, title: "Schedule ও Slot", desc: "কোন দিন, কোন সময়, in-person নাকি online — slot এখান থেকেই তৈরি হয়", color: "bg-emerald-50 text-emerald-600" },
      { href: "/doctor/practice-settings", icon: Settings2, title: "Practice Settings", desc: "Booking mode (serial/slot), fee কে নেবে, report-visit free দিন, ভাষা ও timezone", color: "bg-slate-100 text-slate-600" },
    ],
  },
  {
    title: "টাকা ও কাগজপত্র",
    items: [
      { href: "/doctor/earnings", icon: Wallet, title: "আয় (Earnings)", desc: "সব আয় এক জায়গায় — visit, online, walk-in, referral", color: "bg-green-50 text-green-600" },
      { href: "/doctor/payout-methods", icon: CreditCard, title: "Payout Method", desc: "bKash / bank — টাকা কোথায় যাবে", color: "bg-cyan-50 text-cyan-600" },
      { href: "/doctor/subscribe", icon: Crown, title: "Subscription", desc: "Plan chalu ache kina, KYC theke alada — ekhane sothik status dekhun", color: "bg-amber-50 text-amber-600" },
      { href: "/doctor/certificates", icon: Award, title: "Certificate", desc: "Medical certificate তৈরি ও তালিকা", color: "bg-orange-50 text-orange-600" },
      { href: "/doctor/prescription-templates", icon: FileText, title: "Prescription Template", desc: "বারবার লেখা prescription এক click-এ", color: "bg-indigo-50 text-indigo-600" },
    ],
  },
  {
    title: "যোগাযোগ ও দল",
    items: [
      { href: "/doctor/chat", icon: MessageSquare, title: "Messages", desc: "রোগীদের message — unread সহ", color: "bg-blue-50 text-blue-600" },
      { href: "/doctor/notifications", icon: Bell, title: "Notifications", desc: "নতুন appointment ও গুরুত্বপূর্ণ খবর", color: "bg-red-50 text-red-500" },
      { href: "/doctor/staff", icon: Users, title: "Staff", desc: "Receptionist/assistant যোগ ও permission", color: "bg-pink-50 text-pink-600" },
    ],
  },
];

export default function DoctorSettingsPage() {
  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto min-h-[80vh] pb-24">
      <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-teal-500 text-white p-6 shadow-lg shadow-blue-200 mb-6">
        <h1 className="text-2xl font-black flex items-center gap-2"><Settings2 /> Settings</h1>
        <p className="text-sm text-blue-100 mt-1">Profile, chamber, schedule, fee, টাকা — সব setting এক জায়গায়। যেকোনোটিতে tap করুন।</p>
      </div>
      <div className="space-y-7">
        {GROUPS.map((g) => (
          <section key={g.title}>
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 px-1">{g.title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {g.items.map((it) => (
                <Link key={it.href} href={it.href}
                  className="group bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition p-5 flex items-start gap-4">
                  <span className={`w-12 h-12 rounded-2xl grid place-items-center shrink-0 ${it.color}`}><it.icon size={22} /></span>
                  <span className="flex-1 min-w-0">
                    <span className="font-bold text-slate-800 block">{it.title}</span>
                    <span className="text-xs text-slate-500 leading-relaxed block mt-0.5">{it.desc}</span>
                  </span>
                  <ChevronRight size={18} className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition shrink-0 mt-1" />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
      <p className="text-center text-xs text-slate-400 mt-8">
        জরুরি অবস্থায় রোগীকে <a href="tel:999" className="font-bold text-red-500">999</a>-এ কল করতে বলুন।
      </p>
    </div>
  );
}
