"use client";

// Doctor HR Premium — shared module page (salary/payroll/leave/advance/
// bonus/appraisal/roster/recruitment/onboarding/training/letters/assets/
// clearance/documents/notices). Bangla-first, premium card/table design.

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Field = {
  key: string; label: string;
  type?: "text" | "number" | "date" | "month" | "textarea" | "select" | "checkbox" | "staff" | "chamber";
  options?: string[]; required?: boolean;
};
type Config = {
  title: string; subtitle: string; fields: Field[];
  columns: { key: string; label: string; money?: boolean }[];
  statusActions?: { label: string; status: string }[];
  moneyTotalKey?: string;
};

const STAFF: Field = { key: "staffId", label: "স্টাফ", type: "staff", required: true };
const CHAMBER: Field = { key: "chamberId", label: "চেম্বার", type: "chamber" };
const MONTH: Field = { key: "month", label: "মাস", type: "month", required: true };

export const HR_CONFIGS: Record<string, Config> = {
  salary: {
    title: "বেতন কাঠামো", subtitle: "প্রতি স্টাফের মাসিক বেতন ও ভাতা — payroll এখান থেকেই হিসাব হয়",
    fields: [STAFF, CHAMBER,
      { key: "basicSalary", label: "মূল বেতন (৳)", type: "number", required: true },
      { key: "houseRent", label: "বাড়ি ভাড়া (৳)", type: "number" },
      { key: "medical", label: "চিকিৎসা ভাতা (৳)", type: "number" },
      { key: "transport", label: "যাতায়াত (৳)", type: "number" },
      { key: "otherAllowance", label: "অন্যান্য ভাতা (৳)", type: "number" },
      { key: "fixedDeduction", label: "স্থায়ী কর্তন (৳)", type: "number" },
      { key: "paymentMethod", label: "পেমেন্ট মাধ্যম", type: "select", options: ["CASH", "BANK", "BKASH", "NAGAD"] },
      { key: "effectiveFrom", label: "কার্যকর তারিখ", type: "date" },
      { key: "status", label: "অবস্থা", type: "select", options: ["ACTIVE", "INACTIVE"] },
      { key: "notes", label: "নোট", type: "textarea" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "chamberName", label: "চেম্বার" },
      { key: "basicSalary", label: "মূল বেতন", money: true }, { key: "totalMonthly", label: "মোট মাসিক", money: true },
      { key: "paymentMethod", label: "মাধ্যম" }, { key: "status", label: "অবস্থা" }],
    moneyTotalKey: "totalMonthly",
  },
  payroll: {
    title: "Payroll ও Payslip", subtitle: "মাস বেছে Generate করুন — উপস্থিতি, ছুটি, অগ্রিম ও বোনাস মিলিয়ে হিসাব হবে",
    fields: [MONTH],
    columns: [{ key: "payslipNo", label: "Payslip নং" }, { key: "staffName", label: "স্টাফ" },
      { key: "chamberName", label: "চেম্বার" }, { key: "month", label: "মাস" },
      { key: "presentDays", label: "উপস্থিত দিন" }, { key: "earnedBasic", label: "অর্জিত বেতন", money: true },
      { key: "bonus", label: "বোনাস", money: true }, { key: "advanceDeducted", label: "অগ্রিম কর্তন", money: true },
      { key: "netPayable", label: "নেট প্রদেয়", money: true }, { key: "status", label: "অবস্থা" }],
    moneyTotalKey: "netPayable",
  },
  leave: {
    title: "ছুটি", subtitle: "স্টাফের ছুটির আবেদন ও অনুমোদন",
    fields: [STAFF, CHAMBER,
      { key: "type", label: "ছুটির ধরন", type: "select", options: ["CASUAL", "SICK", "EARNED", "MATERNITY", "UNPAID", "OTHER"] },
      { key: "fromDate", label: "শুরু", type: "date", required: true },
      { key: "toDate", label: "শেষ", type: "date", required: true },
      { key: "days", label: "মোট দিন", type: "number" },
      { key: "reason", label: "কারণ", type: "textarea" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "type", label: "ধরন" },
      { key: "fromDate", label: "শুরু" }, { key: "toDate", label: "শেষ" }, { key: "days", label: "দিন" },
      { key: "status", label: "অবস্থা" }],
    statusActions: [{ label: "অনুমোদন", status: "APPROVED" }, { label: "বাতিল", status: "REJECTED" }],
  },
  advance: {
    title: "অগ্রিম (Advance)", subtitle: "বেতনের বিপরীতে অগ্রিম — payroll থেকে কিস্তিতে কাটা হবে",
    fields: [STAFF, CHAMBER, { key: "amount", label: "পরিমাণ (৳)", type: "number", required: true },
      MONTH, { key: "installments", label: "কিস্তি সংখ্যা", type: "number" },
      { key: "reason", label: "কারণ", type: "textarea" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "amount", label: "অগ্রিম", money: true },
      { key: "recovered", label: "আদায়", money: true }, { key: "outstanding", label: "বকেয়া", money: true },
      { key: "month", label: "মাস" }, { key: "status", label: "অবস্থা" }],
    moneyTotalKey: "outstanding",
  },
  bonus: {
    title: "বোনাস / ওভারটাইম / জরিমানা", subtitle: "মাসের payroll-এ স্বয়ংক্রিয়ভাবে যোগ-বিয়োগ হবে",
    fields: [STAFF, CHAMBER,
      { key: "type", label: "ধরন", type: "select", options: ["BONUS", "OVERTIME", "INCENTIVE", "PENALTY", "DEDUCTION"] },
      { key: "amount", label: "পরিমাণ (৳)", type: "number", required: true }, MONTH,
      { key: "title", label: "শিরোনাম" }, { key: "notes", label: "নোট", type: "textarea" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "type", label: "ধরন" },
      { key: "title", label: "শিরোনাম" }, { key: "amount", label: "পরিমাণ", money: true },
      { key: "month", label: "মাস" }, { key: "status", label: "অবস্থা" }],
    moneyTotalKey: "amount",
  },
  appraisal: {
    title: "মূল্যায়ন (Appraisal)", subtitle: "স্টাফের কাজের মূল্যায়ন ও স্কোর",
    fields: [STAFF, CHAMBER, { key: "cycle", label: "সাইকেল (যেমন 2026-Q4)", required: true },
      { key: "score", label: "স্কোর (০-১০০)", type: "number" },
      { key: "strengths", label: "শক্তির দিক", type: "textarea" },
      { key: "improve", label: "উন্নতির দিক", type: "textarea" },
      { key: "comment", label: "মন্তব্য", type: "textarea" },
      { key: "status", label: "অবস্থা", type: "select", options: ["DRAFT", "FINAL"] }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "cycle", label: "সাইকেল" },
      { key: "score", label: "স্কোর" }, { key: "status", label: "অবস্থা" }],
  },
  roster: {
    title: "রোস্টার (Duty Roster)", subtitle: "তারিখ অনুযায়ী কোন চেম্বারে কার ডিউটি",
    fields: [STAFF, CHAMBER, { key: "date", label: "তারিখ", type: "date", required: true },
      { key: "shift", label: "শিফট", type: "select", options: ["MORNING", "EVENING", "NIGHT", "FULL_DAY", "OFF"] },
      { key: "startTime", label: "শুরু (HH:MM)" }, { key: "endTime", label: "শেষ (HH:MM)" },
      { key: "note", label: "নোট" }],
    columns: [{ key: "date", label: "তারিখ" }, { key: "staffName", label: "স্টাফ" },
      { key: "chamberName", label: "চেম্বার" }, { key: "shift", label: "শিফট" },
      { key: "startTime", label: "শুরু" }, { key: "endTime", label: "শেষ" }],
  },
  recruitment: {
    title: "নিয়োগ (Recruitment)", subtitle: "শূন্য পদ ও প্রার্থী ব্যবস্থাপনা",
    fields: [CHAMBER, { key: "title", label: "পদের নাম", required: true },
      { key: "department", label: "বিভাগ" }, { key: "openings", label: "পদ সংখ্যা", type: "number" },
      { key: "salaryRange", label: "বেতন সীমা" }, { key: "deadline", label: "শেষ তারিখ", type: "date" },
      { key: "description", label: "বিবরণ", type: "textarea" },
      { key: "status", label: "অবস্থা", type: "select", options: ["OPEN", "CLOSED", "FILLED"] }],
    columns: [{ key: "title", label: "পদ" }, { key: "chamberName", label: "চেম্বার" },
      { key: "openings", label: "সংখ্যা" }, { key: "salaryRange", label: "বেতন" },
      { key: "deadline", label: "শেষ তারিখ" }, { key: "status", label: "অবস্থা" }],
    statusActions: [{ label: "বন্ধ করুন", status: "CLOSED" }, { label: "পূরণ হয়েছে", status: "FILLED" }],
  },
  onboarding: {
    title: "Onboarding", subtitle: "নতুন স্টাফের যোগদানের চেকলিস্ট",
    fields: [STAFF, CHAMBER, { key: "title", label: "কাজ", required: true },
      { key: "dueDate", label: "শেষ তারিখ", type: "date" },
      { key: "done", label: "সম্পন্ন", type: "checkbox" }, { key: "notes", label: "নোট" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "title", label: "কাজ" },
      { key: "dueDate", label: "শেষ তারিখ" }, { key: "done", label: "সম্পন্ন" }],
  },
  training: {
    title: "প্রশিক্ষণ (Training)", subtitle: "স্টাফ প্রশিক্ষণের রেকর্ড",
    fields: [STAFF, CHAMBER, { key: "title", label: "প্রশিক্ষণের নাম", required: true },
      { key: "trainer", label: "প্রশিক্ষক" }, { key: "date", label: "তারিখ", type: "date" },
      { key: "status", label: "অবস্থা", type: "select", options: ["SCHEDULED", "COMPLETED", "CANCELLED"] },
      { key: "score", label: "স্কোর", type: "number" }, { key: "notes", label: "নোট", type: "textarea" }],
    columns: [{ key: "title", label: "প্রশিক্ষণ" }, { key: "staffName", label: "স্টাফ" },
      { key: "date", label: "তারিখ" }, { key: "status", label: "অবস্থা" }, { key: "score", label: "স্কোর" }],
    statusActions: [{ label: "সম্পন্ন", status: "COMPLETED" }],
  },
  letters: {
    title: "চিঠি (Letters)", subtitle: "নিয়োগপত্র, অভিজ্ঞতা সনদ, সতর্কবার্তা ইত্যাদি",
    fields: [STAFF,
      { key: "type", label: "ধরন", type: "select", options: ["APPOINTMENT", "CONFIRMATION", "EXPERIENCE", "WARNING", "SHOW_CAUSE", "RELEASE", "OTHER"] },
      { key: "title", label: "শিরোনাম", required: true },
      { key: "body", label: "চিঠির মূল লেখা", type: "textarea" },
      { key: "issuedAt", label: "প্রদানের তারিখ", type: "date" },
      { key: "status", label: "অবস্থা", type: "select", options: ["DRAFT", "ISSUED"] }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "type", label: "ধরন" },
      { key: "title", label: "শিরোনাম" }, { key: "issuedAt", label: "তারিখ" }, { key: "status", label: "অবস্থা" }],
  },
  assets: {
    title: "সম্পদ (Assets)", subtitle: "চেম্বারের যন্ত্রপাতি ও কার কাছে আছে",
    fields: [CHAMBER, { key: "name", label: "সম্পদের নাম", required: true },
      { key: "category", label: "ধরন" }, { key: "serialNo", label: "সিরিয়াল নং" },
      { key: "assignedTo", label: "যার কাছে আছে", type: "staff" },
      { key: "status", label: "অবস্থা", type: "select", options: ["AVAILABLE", "ASSIGNED", "MAINTENANCE", "LOST", "RETIRED"] },
      { key: "value", label: "মূল্য (৳)", type: "number" }, { key: "notes", label: "নোট" }],
    columns: [{ key: "name", label: "সম্পদ" }, { key: "chamberName", label: "চেম্বার" },
      { key: "assignedName", label: "কার কাছে" }, { key: "status", label: "অবস্থা" },
      { key: "value", label: "মূল্য", money: true }],
    moneyTotalKey: "value",
  },
  clearance: {
    title: "Clearance ও চূড়ান্ত হিসাব", subtitle: "স্টাফ বিদায়ের সময় সব হিসাব মেলানো",
    fields: [STAFF, CHAMBER, { key: "lastWorkingDay", label: "শেষ কর্মদিবস", type: "date" },
      { key: "reason", label: "কারণ" },
      { key: "pendingSalary", label: "বকেয়া বেতন (৳)", type: "number" },
      { key: "advanceBalance", label: "অগ্রিম বকেয়া (৳)", type: "number" },
      { key: "gratuity", label: "গ্র্যাচুইটি (৳)", type: "number" },
      { key: "finalSettlement", label: "চূড়ান্ত প্রদেয় (৳)", type: "number" },
      { key: "status", label: "অবস্থা", type: "select", options: ["PENDING", "CLEARED", "SETTLED"] },
      { key: "notes", label: "নোট", type: "textarea" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "lastWorkingDay", label: "শেষ দিন" },
      { key: "finalSettlement", label: "চূড়ান্ত প্রদেয়", money: true }, { key: "status", label: "অবস্থা" }],
    statusActions: [{ label: "Clear হয়েছে", status: "CLEARED" }, { label: "হিসাব মিটেছে", status: "SETTLED" }],
    moneyTotalKey: "finalSettlement",
  },
  documents: {
    title: "স্টাফ প্রোফাইল ও কাগজপত্র", subtitle: "NID, CV, সনদ — স্টাফের সব ডকুমেন্ট এক জায়গায়",
    fields: [STAFF,
      { key: "type", label: "ধরন", type: "select", options: ["NID", "CV", "CERTIFICATE", "PHOTO", "CONTRACT", "OTHER"] },
      { key: "title", label: "শিরোনাম / নম্বর", required: true },
      { key: "url", label: "ফাইলের লিংক" },
      { key: "expiryDate", label: "মেয়াদ শেষ", type: "date" },
      { key: "isVerified", label: "যাচাই করা", type: "checkbox" },
      { key: "notes", label: "নোট" }],
    columns: [{ key: "staffName", label: "স্টাফ" }, { key: "type", label: "ধরন" },
      { key: "title", label: "শিরোনাম" }, { key: "isVerified", label: "যাচাই" },
      { key: "expiryDate", label: "মেয়াদ" }],
  },
  notices: {
    title: "নোটিশ ও নীতি", subtitle: "স্টাফদের জন্য নোটিশ প্রকাশ করুন",
    fields: [CHAMBER, { key: "title", label: "শিরোনাম", required: true },
      { key: "body", label: "বিস্তারিত", type: "textarea" }],
    columns: [{ key: "title", label: "শিরোনাম" }, { key: "chamberName", label: "চেম্বার" },
      { key: "body", label: "বিস্তারিত" }],
  },
};

const taka = (v: any) => "৳" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function HrModulePage({ moduleKey }: { moduleKey: string }) {
  const cfg = HR_CONFIGS[moduleKey];
  const [rows, setRows] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [chambers, setChambers] = useState<any[]>([]);
  const [form, setForm] = useState<Record<string, any>>({});
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [payslip, setPayslip] = useState<any>(null);
  const [setupRequired, setSetupRequired] = useState(false);

  const staffName = useCallback((id: string) =>
    staff.find((s) => s.id === id)?.user?.name || staff.find((s) => s.id === id)?.name || "—", [staff]);
  const chamberName = useCallback((id: string) =>
    chambers.find((c) => c.id === id)?.name || "—", [chambers]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, s, c] = await Promise.all([
        fetch(`/api/doctor/hr?module=${moduleKey}`, { credentials: "include" }).then((x) => x.json()),
        fetch("/api/doctor/staff", { credentials: "include" }).then((x) => x.json()),
        fetch("/api/doctor/chambers", { credentials: "include" }).then((x) => x.json()),
      ]);
      setRows(r.rows || []);
      setSetupRequired(!!r.setupRequired);
      if (r.message) setMsg(r.message);
      setStaff(s.staff || []);
      setChambers(c.chambers || []);
    } catch { setMsg("লোড হয়নি — আবার চেষ্টা করুন"); }
    setLoading(false);
  }, [moduleKey]);

  useEffect(() => { load(); }, [load]);

  const decorated = useMemo(() => rows.map((r) => ({
    ...r,
    staffName: r.staffId ? staffName(r.staffId) : "—",
    assignedName: r.assignedTo ? staffName(r.assignedTo) : "—",
    chamberName: r.chamberId ? chamberName(r.chamberId) : "সব চেম্বার",
    totalMonthly: Number(r.basicSalary || 0) + Number(r.houseRent || 0) + Number(r.medical || 0) +
      Number(r.transport || 0) + Number(r.otherAllowance || 0) - Number(r.fixedDeduction || 0),
    outstanding: Number(r.amount || 0) - Number(r.recovered || 0),
  })), [rows, staffName, chamberName]);

  const visible = decorated.filter((r) =>
    !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const total = cfg.moneyTotalKey
    ? visible.reduce((s, r) => s + Number(r[cfg.moneyTotalKey!] || 0), 0) : null;

  async function submit() {
    setSaving(true); setMsg("");
    try {
      if (moduleKey === "payroll") {
        const res = await fetch("/api/doctor/hr/payroll", {
          method: "POST", credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "generate", month: form.month || new Date().toISOString().slice(0, 7) }),
        }).then((x) => x.json());
        setMsg(res.success ? "Payroll তৈরি হয়েছে — নিচে দেখুন, তারপর Approve ও Pay করুন" : (res.message || res.error || "হয়নি"));
      } else {
        const res = await fetch("/api/doctor/hr", {
          method: "POST", credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ module: moduleKey, ...form }),
        }).then((x) => x.json());
        if (res.success) { setMsg("সেভ হয়েছে ✓"); setForm({}); }
        else setMsg(res.message || res.error || "সেভ হয়নি");
      }
      await load();
    } catch { setMsg("সেভ হয়নি — আবার চেষ্টা করুন"); }
    setSaving(false);
  }

  async function act(row: any, action: string) {
    setMsg("");
    const res = action === "delete"
      ? await fetch(`/api/doctor/hr?module=${moduleKey}&id=${row.id}`, { method: "DELETE", credentials: "include" }).then((x) => x.json())
      : moduleKey === "payroll"
        ? await fetch("/api/doctor/hr/payroll", {
            method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action, id: row.id, paymentMethod: "CASH" }),
          }).then((x) => x.json())
        : await fetch("/api/doctor/hr", {
            method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ module: moduleKey, id: row.id, status: action }),
          }).then((x) => x.json());
    setMsg(res.success ? "হয়ে গেছে ✓" : (res.message || res.error || "হয়নি"));
    await load();
  }

  const inputCls = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/doctor/hr" className="text-sm font-medium text-teal-700">← HR হোম</Link>
      <h1 className="mt-2 text-2xl font-black text-slate-900">{cfg.title}</h1>
      <p className="mt-1 text-sm text-slate-500">{cfg.subtitle}</p>
      {setupRequired ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <p className="font-bold">⚠️ HR table এখনো setup হয়নি — সেভ হবে না, আগে setup করুন।</p>
          <p className="mt-1">আগে database backup নিন, তারপর terminal-এ একটা একটা করে চালান (data-loss warning এলে STOP):</p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-white px-3 py-2 text-xs text-slate-800">{"node doctor-hr-fix2/merge-doctor-hr-schema.mjs\nnpx prisma generate\nnpx prisma db push\nnpm run dev"}</pre>
        </div>
      ) : msg && <div className="mt-4 rounded-xl bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800">{msg}</div>}

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-bold text-slate-800">{moduleKey === "payroll" ? "Payroll তৈরি করুন" : "নতুন যোগ করুন"}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cfg.fields.map((f) => (
            <label key={f.key} className="text-sm">
              <span className="mb-1 block font-medium text-slate-600">{f.label}{f.required ? " *" : ""}</span>
              {f.type === "staff" ? (
                <select className={inputCls} value={form[f.key] || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                  <option value="">— স্টাফ বাছুন —</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.user?.name || s.name} ({s.role})</option>)}
                </select>
              ) : f.type === "chamber" ? (
                <select className={inputCls} value={form[f.key] || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                  <option value="">সব চেম্বার / নির্দিষ্ট নয়</option>
                  {chambers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              ) : f.type === "select" ? (
                <select className={inputCls} value={form[f.key] || f.options![0]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}>
                  {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : f.type === "textarea" ? (
                <textarea className={inputCls} rows={3} value={form[f.key] || ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : f.type === "checkbox" ? (
                <input type="checkbox" className="h-5 w-5 accent-teal-600" checked={!!form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.checked })} />
              ) : (
                <input className={inputCls} type={f.type || "text"} value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              )}
            </label>
          ))}
        </div>
        <button onClick={submit} disabled={saving || setupRequired}
          className="mt-4 rounded-xl bg-teal-600 px-6 py-2.5 font-bold text-white shadow hover:bg-teal-700 disabled:opacity-50">
          {saving ? "অপেক্ষা করুন…" : moduleKey === "payroll" ? "Payroll Generate করুন" : "সেভ করুন"}
        </button>
        {moduleKey !== "payroll" && staff.length === 0 && (
          <p className="mt-2 text-sm text-amber-700">আগে Staff পেজ থেকে স্টাফ যোগ করুন — তারপর এখানে তার HR রেকর্ড হবে।</p>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-slate-800">রেকর্ড ({visible.length}){total !== null && <span className="ml-2 text-teal-700">মোট: {taka(total)}</span>}</h2>
          <input className="rounded-xl border border-slate-200 px-3 py-2 text-sm" placeholder="খুঁজুন…"
            value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {loading ? <p className="py-8 text-center text-slate-400">লোড হচ্ছে…</p>
          : visible.length === 0 ? <p className="py-8 text-center text-slate-400">এখনো কোনো রেকর্ড নেই</p>
          : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-slate-200 text-slate-500">
                  {cfg.columns.map((c) => <th key={c.key} className="px-2 py-2 font-semibold">{c.label}</th>)}
                  <th className="px-2 py-2 font-semibold">কাজ</th>
                </tr></thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                      {cfg.columns.map((c) => (
                        <td key={c.key} className="px-2 py-2">
                          {c.money ? taka(r[c.key]) : typeof r[c.key] === "boolean" ? (r[c.key] ? "হ্যাঁ ✓" : "না") : (r[c.key] ?? "—")}
                        </td>
                      ))}
                      <td className="whitespace-nowrap px-2 py-2">
                        {moduleKey === "payroll" && (
                          <>
                            <button className="mr-2 font-semibold text-teal-700" onClick={() => setPayslip(r)}>Payslip</button>
                            {r.status === "DRAFT" && <button className="mr-2 font-semibold text-blue-700" onClick={() => act(r, "approve")}>Approve</button>}
                            {r.status !== "PAID" && r.status !== "CANCELLED" && <button className="mr-2 font-semibold text-emerald-700" onClick={() => act(r, "pay")}>Pay করুন</button>}
                          </>
                        )}
                        {(cfg.statusActions || []).map((a) => r.status !== a.status && (
                          <button key={a.status} className="mr-2 font-semibold text-teal-700" onClick={() => act(r, a.status)}>{a.label}</button>
                        ))}
                        {moduleKey !== "payroll" && (
                          <button className="font-semibold text-red-600"
                            onClick={() => { if (confirm("এই রেকর্ড মুছে ফেলবেন?")) act(r, "delete"); }}>মুছুন</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>

      {payslip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPayslip(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">বেতনের Payslip</h3>
            <p className="text-sm text-slate-500">{payslip.payslipNo} · {payslip.month}</p>
            <div className="mt-4 space-y-1.5 text-sm">
              {[
                ["স্টাফ", payslip.staffName], ["চেম্বার", payslip.chamberName],
                ["মূল বেতন", taka(payslip.basicSalary)], ["ভাতা", taka(payslip.allowances)],
                ["উপস্থিত / মোট দিন", `${payslip.presentDays} / ${payslip.workingDays}`],
                ["অর্জিত বেতন", taka(payslip.earnedBasic)],
                ["বোনাস + ওভারটাইম + ইনসেনটিভ", taka(Number(payslip.bonus || 0) + Number(payslip.overtime || 0) + Number(payslip.incentive || 0))],
                ["কর্তন", "-" + taka(payslip.deductions)],
                ["অগ্রিম কর্তন", "-" + taka(payslip.advanceDeducted)],
              ].map(([k, v]) => (
                <div key={k as string} className="flex justify-between border-b border-slate-100 pb-1"><span className="text-slate-500">{k}</span><span className="font-semibold">{v}</span></div>
              ))}
              <div className="flex justify-between pt-2 text-base font-black text-teal-700">
                <span>নেট প্রদেয়</span><span>{taka(payslip.netPayable)}</span>
              </div>
              <p className="pt-1 text-slate-500">অবস্থা: {payslip.status}{payslip.notes ? ` · ${payslip.notes}` : ""}</p>
            </div>
            <div className="mt-5 flex gap-3">
              <button className="rounded-xl bg-teal-600 px-5 py-2 font-bold text-white" onClick={() => window.print()}>প্রিন্ট</button>
              <button className="rounded-xl border border-slate-200 px-5 py-2 font-bold" onClick={() => setPayslip(null)}>বন্ধ করুন</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
