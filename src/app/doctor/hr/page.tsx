"use client";

// Doctor HR Premium hub — diagnostic/pharmacy HR-er moto full HR, doctor-er
// staff o chamber-er jonno. Bangla-first.

import { useEffect, useState } from "react";
import Link from "next/link";

const MODULES = [
  { href: "/doctor/hr/salary", title: "বেতন কাঠামো", desc: "প্রতি স্টাফের মূল বেতন ও ভাতা", icon: "💰" },
  { href: "/doctor/hr/payroll", title: "Payroll ও Payslip", desc: "মাসের বেতন তৈরি, অনুমোদন ও পরিশোধ", icon: "🧾" },
  { href: "/doctor/hr/leave", title: "ছুটি", desc: "ছুটির আবেদন ও অনুমোদন", icon: "🌴" },
  { href: "/doctor/hr/advance", title: "অগ্রিম", desc: "বেতনের বিপরীতে অগ্রিম ও কিস্তি", icon: "💸" },
  { href: "/doctor/hr/bonus", title: "বোনাস / ওভারটাইম", desc: "বোনাস, ইনসেনটিভ, জরিমানা", icon: "🎁" },
  { href: "/doctor/hr/appraisal", title: "মূল্যায়ন", desc: "কাজের স্কোর ও মূল্যায়ন", icon: "⭐" },
  { href: "/doctor/hr/roster", title: "রোস্টার", desc: "তারিখ অনুযায়ী ডিউটি ও শিফট", icon: "🗓️" },
  { href: "/doctor/hr/recruitment", title: "নিয়োগ", desc: "শূন্য পদ ও প্রার্থী", icon: "👥" },
  { href: "/doctor/hr/onboarding", title: "Onboarding", desc: "নতুন স্টাফের যোগদান চেকলিস্ট", icon: "✅" },
  { href: "/doctor/hr/training", title: "প্রশিক্ষণ", desc: "স্টাফ প্রশিক্ষণের রেকর্ড", icon: "🎓" },
  { href: "/doctor/hr/letters", title: "চিঠি", desc: "নিয়োগপত্র, সনদ, সতর্কবার্তা", icon: "✉️" },
  { href: "/doctor/hr/assets", title: "সম্পদ", desc: "যন্ত্রপাতি কার কাছে আছে", icon: "🩺" },
  { href: "/doctor/hr/clearance", title: "Clearance", desc: "বিদায়ের চূড়ান্ত হিসাব", icon: "🤝" },
  { href: "/doctor/hr/documents", title: "প্রোফাইল ও কাগজপত্র", desc: "NID, CV, সনদ সংরক্ষণ", icon: "🪪" },
  { href: "/doctor/hr/notices", title: "নোটিশ", desc: "স্টাফদের জন্য নোটিশ", icon: "📢" },
  { href: "/doctor/chambers/report", title: "চেম্বার ব্রাঞ্চ রিপোর্ট", desc: "প্রতি চেম্বারের আয়, খরচ ও লাভ", icon: "🏥" },
];

const taka = (v: any) => "৳" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function DoctorHrHubPage() {
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    fetch("/api/doctor/hr?module=summary", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.summary) setS(d.summary);
        else { setMsg(d.message || "HR হিসাব লোড হয়নি"); setSetupRequired(!!d.setupRequired); }
      })
      .catch(() => setMsg("HR হিসাব লোড হয়নি"));
  }, []);

  const cards = s ? [
    { label: "সক্রিয় স্টাফ", value: s.activeStaff },
    { label: "চেম্বার", value: s.chambers },
    { label: "মাসিক বেতন খরচ", value: taka(s.monthlySalaryCost) },
    { label: "এই মাসের Payroll", value: taka(s.payrollNet) },
    { label: "বেতন বকেয়া", value: taka(s.payrollDue) },
    { label: "অপেক্ষমাণ ছুটি", value: s.pendingLeave },
    { label: "অগ্রিম বকেয়া", value: taka(s.advanceOutstanding) },
    { label: "খোলা নিয়োগ পদ", value: s.openJobs },
  ] : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="text-2xl font-black text-slate-900">👨‍⚕️ স্টাফ HR</h1>
      <p className="mt-1 text-sm text-slate-500">
        আপনার সব চেম্বারের স্টাফের বেতন, ছুটি, রোস্টার, নিয়োগ — সব এক জায়গায়, প্রিমিয়াম হিসাবসহ।
      </p>
      {msg && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          {setupRequired ? (
            <>
              <p className="font-bold">⚠️ HR table এখনো setup হয়নি — একবারের কাজ, তারপর সব চলবে।</p>
              <p className="mt-1">আগে database backup নিন, তারপর Codespace terminal-এ একটা একটা করে চালান (data-loss warning এলে STOP):</p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-white px-3 py-2 text-xs text-slate-800">{"node doctor-hr-fix2/merge-doctor-hr-schema.mjs\nnpx prisma generate\nnpx prisma db push\nnpm run dev"}</pre>
            </>
          ) : msg}
        </div>
      )}

      {s && (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">{c.label}</p>
              <p className="mt-1 text-xl font-black text-teal-700">{c.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => (
          <Link key={m.href} href={m.href}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-400 hover:shadow">
            <p className="text-2xl">{m.icon}</p>
            <p className="mt-2 font-bold text-slate-900">{m.title}</p>
            <p className="mt-0.5 text-sm text-slate-500">{m.desc}</p>
          </Link>
        ))}
      </div>

      <p className="mt-6 text-sm text-slate-500">
        শুরু করতে: প্রথমে <Link href="/doctor/staff" className="font-semibold text-teal-700">Staff</Link> পেজে
        স্টাফ যোগ করুন → <Link href="/doctor/hr/salary" className="font-semibold text-teal-700">বেতন কাঠামো</Link> সেট করুন →
        মাস শেষে <Link href="/doctor/hr/payroll" className="font-semibold text-teal-700">Payroll</Link> Generate করুন।
      </p>
    </div>
  );
}
