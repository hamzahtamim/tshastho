"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ArrowLeft, Printer } from "lucide-react";

const N = (v: any) => Number(v || 0);
const money = (v: any) => N(v).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const T: Record<string, Record<string, string>> = {
  en: { title: "PAYSLIP", month: "Pay period", emp: "Employee", role: "Designation", branch: "Branch", join: "Joining date", phone: "Phone",
    earn: "Earnings", ded: "Deductions", salary: "Salary (earned)", ot: "Overtime", bonus: "Bonus", inc: "Incentive", abs: "Absent / unpaid leave", late: "Late", adv: "Advance / loan installment", oth: "Other deduction",
    gross: "Total earnings", tded: "Total deductions", net: "NET PAY", att: "Attendance", wd: "Scheduled days", pr: "Present", ab: "Absent", lv: "Leave", lt: "Late", oth2: "OT hours",
    paid: "Payments", sigA: "Authorized signature", sigE: "Employee signature", draft: "DRAFT", note: "This is a computer generated payslip." },
  bn: { title: "বেতন স্লিপ", month: "বেতনের মাস", emp: "কর্মচারী", role: "পদবী", branch: "শাখা", join: "যোগদান", phone: "ফোন",
    earn: "প্রাপ্য", ded: "কর্তন", salary: "বেতন (অর্জিত)", ot: "ওভারটাইম", bonus: "বোনাস", inc: "ইনসেন্টিভ", abs: "অনুপস্থিত / বিনা বেতনে ছুটি", late: "দেরি", adv: "অগ্রিম / ঋণ কিস্তি", oth: "অন্যান্য কর্তন",
    gross: "মোট প্রাপ্য", tded: "মোট কর্তন", net: "নিট প্রদেয়", att: "উপস্থিতি", wd: "কর্মদিবস", pr: "উপস্থিত", ab: "অনুপস্থিত", lv: "ছুটি", lt: "দেরি", oth2: "ওভারটাইম (ঘণ্টা)",
    paid: "পরিশোধ", sigA: "কর্তৃপক্ষের স্বাক্ষর", sigE: "কর্মচারীর স্বাক্ষর", draft: "খসড়া", note: "এটি কম্পিউটার-জেনারেটেড বেতন স্লিপ।" },
};

export default function PayslipPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [lang, setLang] = useState<"bn" | "en">("bn");

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/hr/payroll/lines/${id}/payslip`, { credentials: "include" })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message || "Hoyni"); setD(j); })
      .catch((e) => setErr(e.message));
  }, [user, id]);

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  if (err) return <div className="p-8 text-center text-red-600">{err}</div>;
  if (!d) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  const t = T[lang], l = d.line, c = d.diagnostic, e = d.employee;
  const earn = [[t.salary, l.grossEarned], [t.ot, l.overtimePay], [t.bonus, l.bonus], [t.inc, l.incentive]].filter(([, v]) => N(v) > 0);
  const ded = [[t.abs, l.absentDeduct], [t.late, l.lateDeduct], [t.adv, l.advanceDeduct], [t.oth, l.otherDeduct], ["Provident fund (PF)", (l as any).snapshot?.statutory?.pf], ["Income tax", (l as any).snapshot?.statutory?.tax]].filter(([, v]) => N(v) > 0);
  const tg = earn.reduce((a, [, v]) => a + N(v), 0), td = ded.reduce((a, [, v]) => a + N(v), 0);
  const [y, m] = d.run.month.split("-");
  const monthName = new Date(Number(y), Number(m) - 1, 1).toLocaleString(lang === "bn" ? "bn-BD" : "en-GB", { month: "long", year: "numeric" });
  const net = tg - td;
  const fm = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
  const centerNm = c.centerName || c.name || "";
  const shareText = lang === "bn"
    ? `${centerNm}\nবেতন স্লিপ - ${monthName}\n${e.name}\nমোট আয়: ${fm(tg)}\nমোট কর্তন: ${fm(td)}\nনিট বেতন: ${fm(net)}`
    : `${centerNm}\nPayslip - ${monthName}\n${e.name}\nGross: ${fm(tg)}\nDeductions: ${fm(td)}\nNet pay: ${fm(net)}`;
  const waNum = (p: string) => { let x = p.replace(/\D/g, ""); if (x.startsWith("0")) x = "88" + x; return x; };
  function sendPay(ch: "WHATSAPP" | "SMS") {
    let ph = String(e.phone || "");
    if (!ph) ph = window.prompt("Staff-er phone number:") || "";
    if (!ph) return;
    if (ch === "WHATSAPP") window.open(`https://wa.me/${waNum(ph)}?text=${encodeURIComponent(shareText)}`, "_blank");
    else window.location.href = `sms:${ph}?body=${encodeURIComponent(shareText)}`;
  }

  const Row = ({ k, v }: { k: string; v: any }) => <div className="flex justify-between py-1 text-sm"><span className="text-slate-600">{k}</span><span className="font-semibold">{v}</span></div>;

  return (
    <div className="bg-slate-100 p-3 print:bg-white print:p-0">
      <div className="mx-auto mb-3 flex max-w-[800px] flex-wrap items-center justify-between gap-2 rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden">
        <Link href={user.role === "DIAGNOSTIC_OWNER" ? "/diagnostic/hr/payroll" : "/diagnostic/payslips"} className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-4 py-2 text-sm font-bold text-white shadow"><ArrowLeft size={14} /> Back</Link>
        <div className="flex gap-2">
          <button onClick={() => setLang(lang === "bn" ? "en" : "bn")} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">{lang === "bn" ? "English" : "বাংলা"}</button>
          <button onClick={() => window.print()} className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-4 py-2 text-sm font-bold text-white shadow"><Printer size={14} /> Print / PDF</button>
        {user?.role === "DIAGNOSTIC_OWNER" && (
          <div className="flex gap-2">
            <button onClick={() => sendPay("WHATSAPP")} className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white">WhatsApp</button>
            <button onClick={() => sendPay("SMS")} className="rounded-full bg-slate-700 px-4 py-2 text-sm font-bold text-white">SMS</button>
          </div>
        )}
        </div>
      </div>

      <div className="relative mx-auto max-w-[800px] bg-white p-8 shadow print:shadow-none">
        {d.run.status !== "LOCKED" && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-8xl font-black text-slate-200/70 -rotate-12 select-none">{t.draft}</div>}
        <div className="flex items-center gap-4 border-b-2 border-blue-600 pb-4">
          {c.logo && <img src={c.logo} alt="" className="h-16 w-16 object-contain" />}
          <div>
            <div className="text-xl font-black text-slate-900">{c.centerName}</div>
            <div className="text-xs text-slate-600">{[c.address, c.area, c.city].filter(Boolean).join(", ")}</div>
            {c.phone && <div className="text-xs text-slate-600">{c.phone}</div>}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-lg font-black tracking-wide text-blue-700">{t.title}</div>
          <div className="text-sm"><span className="text-slate-500">{t.month}: </span><b>{monthName}</b></div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-x-6 rounded-xl bg-slate-50 p-3">
          <Row k={t.emp} v={e.name} />
          <Row k={t.role} v={e.designation || e.role} />
          <Row k={t.branch} v={e.branch || "-"} />
          <Row k={t.join} v={e.joinDate || "-"} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="mb-1 border-b pb-1 text-sm font-black text-emerald-700">{t.earn}</div>
            {earn.map(([k, v]: any) => <Row key={k} k={k} v={money(v)} />)}
            <div className="mt-1 flex justify-between border-t pt-1 text-sm font-black"><span>{t.gross}</span><span>{money(tg)}</span></div>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="mb-1 border-b pb-1 text-sm font-black text-red-700">{t.ded}</div>
            {ded.map(([k, v]: any) => <Row key={k} k={k} v={money(v)} />)}
            {ded.length === 0 && <div className="py-1 text-sm text-slate-400">-</div>}
            <div className="mt-1 flex justify-between border-t pt-1 text-sm font-black"><span>{t.tded}</span><span>{money(td)}</span></div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-3 text-white">
          <span className="font-black">{t.net}</span><span className="text-2xl font-black">৳ {money(l.netPay)}</span>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 p-3">
          <div className="mb-1 text-sm font-black">{t.att}</div>
          <div className="grid grid-cols-3 gap-x-6 text-sm sm:grid-cols-6">
            {[[t.wd, l.workingDays], [t.pr, N(l.presentDays)], [t.ab, N(l.absentDays)], [t.lv, N(l.paidLeaveDays) + N(l.unpaidLeaveDays)], [t.lt, l.lateCount], [t.oth2, (l.overtimeMin / 60).toFixed(1)]].map(([k, v]: any) => (
              <div key={k}><div className="text-[11px] text-slate-500">{k}</div><div className="font-bold">{v}</div></div>
            ))}
          </div>
        </div>

        {d.payments.length > 0 && (
          <div className="mt-3 rounded-xl border border-slate-200 p-3 text-sm">
            <div className="mb-1 font-black">{t.paid}</div>
            {d.payments.map((p: any, i: number) => (
              <div key={i} className="flex justify-between py-0.5"><span>{new Date(p.paidAt).toLocaleDateString("en-GB")} · {p.method}{p.ref ? ` · ${p.ref}` : ""}</span><span className="font-semibold">৳ {money(p.amount)}</span></div>
            ))}
          </div>
        )}

        <div className="mt-14 grid grid-cols-2 gap-16 text-center text-xs text-slate-600">
          <div className="border-t border-slate-400 pt-1">{t.sigE}</div>
          <div className="border-t border-slate-400 pt-1">{t.sigA}</div>
        </div>
        <div className="mt-6 text-center text-[10px] text-slate-400">{t.note}</div>
      </div>
    </div>
  );
}
