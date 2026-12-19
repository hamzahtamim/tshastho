"use client";

// Chamber Branch Report — prottek chamber alada branch-er moto:
// patient, appointment, online+walk-in income, staff cost, profit.
// Upre chamber switcher: Sob chamber / nirdishto chamber.

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

const taka = (v: any) => "৳" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export default function ChamberReportPage() {
  const now = new Date();
  const [from, setFrom] = useState(`${now.toISOString().slice(0, 7)}-01`);
  const [to, setTo] = useState(now.toISOString().slice(0, 10));
  const [data, setData] = useState<any>(null);
  const [selected, setSelected] = useState<string>("ALL");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [chamberOptions, setChamberOptions] = useState<any[]>([]);
  const [loadError, setLoadError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await fetch(`/api/doctor/chambers/report?from=${from}&to=${to}`, { credentials: "include" })
        .then((r) => r.json());
      if (d.success) {
        setData(d); setLoadError("");
        setMsg(d.setupWarning || "");
        if (Array.isArray(d.chamberOptions) && d.chamberOptions.length) setChamberOptions(d.chamberOptions);
      } else setLoadError(d.message || d.error || "রিপোর্ট লোড হয়নি — আবার চেষ্টা করুন");
    } catch { setLoadError("রিপোর্ট লোড হয়নি — আবার চেষ্টা করুন"); }
    setLoading(false);
  }, [from, to]);

  useEffect(() => { load(); }, [load]);

  // Selector-e chamber sobsomoy dekhabe — report API fail korleo
  // /api/doctor/chambers theke list ashe, selector khali thakbe na.
  useEffect(() => {
    fetch("/api/doctor/chambers", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d.chambers)) setChamberOptions(d.chambers); })
      .catch(() => {});
  }, []);

  async function backfill(assignRestToPrimary: boolean) {
    if (!confirm(assignRestToPrimary
      ? "পুরনো appointment-এ schedule থেকে chamber বসবে, বাকি in-person গুলো primary chamber-এ যাবে। চালাবেন?"
      : "পুরনো appointment-এ schedule থেকে chamber বসানো হবে। চালাবেন?")) return;
    const d = await fetch("/api/doctor/chambers/report", {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "backfill", assignRestToPrimary }),
    }).then((r) => r.json());
    setMsg(d.success
      ? `হয়ে গেছে ✓ Schedule থেকে ${d.fromSchedule}টি, primary chamber-এ ${d.toPrimary}টি, বাকি chamber ছাড়া ${d.remainingUnassigned}টি (online হলে স্বাভাবিক)`
      : (d.message || d.error || "হয়নি"));
    await load();
  }

  const rows: any[] = data?.chambers || [];
  // Selector options: report rows + chambers API merge (duplicate na)
  const options = useMemo(() => {
    const map = new Map<string, any>();
    for (const c of chamberOptions) map.set(c.id, { chamberId: c.id, name: c.name, isPrimary: c.isPrimary });
    for (const r of rows) if (r.chamberId !== "UNASSIGNED") map.set(r.chamberId, r);
    if (rows.some((r) => r.chamberId === "UNASSIGNED"))
      map.set("UNASSIGNED", rows.find((r) => r.chamberId === "UNASSIGNED"));
    return [...map.values()];
  }, [chamberOptions, rows]);
  const zeroRow = (id: string) => ({
    chamberId: id, name: options.find((o) => o.chamberId === id)?.name || "চেম্বার",
    patients: 0, appointments: 0, completed: 0, cancelled: 0, onlineNet: 0,
    walkInIncome: 0, totalIncome: 0, staffCount: 0, staffCost: 0, staffDue: 0,
    profit: 0, collectedFee: 0,
  });
  const shown = selected === "ALL" ? rows
    : rows.filter((r) => r.chamberId === selected).length
      ? rows.filter((r) => r.chamberId === selected)
      : [zeroRow(selected)];
  const head = useMemo(() => selected === "ALL"
    ? data?.total
    : shown[0], [data, selected, shown]);

  const inputCls = "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/doctor/chambers" className="text-sm font-medium text-teal-700">← চেম্বারসমূহ</Link>
      <h1 className="mt-2 text-2xl font-black text-slate-900">🏥 চেম্বার ব্রাঞ্চ রিপোর্ট</h1>
      <p className="mt-1 text-sm text-slate-500">
        প্রতিটি চেম্বার আলাদা ব্রাঞ্চের মতো — রোগী, আয়, স্টাফ খরচ ও লাভ এক নজরে।
      </p>
      {msg && <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">{msg}</div>}
      {loadError && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{loadError}</div>}

      <div className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="text-sm"><span className="mb-1 block font-medium text-slate-600">চেম্বার বাছুন</span>
          <select className={inputCls} value={selected} onChange={(e) => setSelected(e.target.value)}>
            <option value="ALL">সব চেম্বার একসাথে</option>
            {options.map((r) => <option key={r.chamberId} value={r.chamberId}>{r.name}{r.isPrimary ? " (প্রধান)" : ""}</option>)}
          </select>
        </label>
        <label className="text-sm"><span className="mb-1 block font-medium text-slate-600">শুরু</span>
          <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm"><span className="mb-1 block font-medium text-slate-600">শেষ</span>
          <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button onClick={load} disabled={loading}
          className="rounded-xl bg-teal-600 px-5 py-2.5 font-bold text-white hover:bg-teal-700 disabled:opacity-50">
          {loading ? "হিসাব হচ্ছে…" : "রিপোর্ট দেখুন"}
        </button>
        <button onClick={() => window.print()}
          className="rounded-xl border border-slate-200 px-5 py-2.5 font-bold text-slate-700">প্রিন্ট</button>
      </div>

      {head && (
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "মোট রোগী", value: head.patients ?? 0 },
            { label: "Appointment (সম্পন্ন)", value: `${head.appointments ?? 0} (${head.completed ?? 0})` },
            { label: "অনলাইন আয় (নেট)", value: taka(head.onlineNet) },
            { label: "Walk-in আয়", value: taka(head.walkInIncome) },
            { label: "মোট আয়", value: taka(head.totalIncome) },
            { label: "স্টাফ খরচ (Payroll)", value: taka(head.staffCost) },
            { label: "লাভ", value: taka(head.profit) },
            { label: "ফি আদায়", value: taka(head.collectedFee) },
          ].map((c) => (
            <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold text-slate-500">{c.label}</p>
              <p className={`mt-1 text-xl font-black ${c.label === "লাভ" && Number(head.profit) < 0 ? "text-red-600" : "text-teal-700"}`}>{c.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-slate-200 text-slate-500">
            {["চেম্বার", "রোগী", "Appointment", "সম্পন্ন", "বাতিল", "অনলাইন আয়", "Walk-in আয়", "মোট আয়", "স্টাফ", "স্টাফ খরচ", "লাভ"]
              .map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-semibold">{h}</th>)}
          </tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.chamberId} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="px-2 py-2 font-semibold">{r.name}{r.isPrimary ? " ⭐" : ""}
                  {r.city && <span className="block text-xs font-normal text-slate-400">{r.city}</span>}</td>
                <td className="px-2 py-2">{r.patients}</td>
                <td className="px-2 py-2">{r.appointments}</td>
                <td className="px-2 py-2">{r.completed}</td>
                <td className="px-2 py-2">{r.cancelled}</td>
                <td className="px-2 py-2">{taka(r.onlineNet)}</td>
                <td className="px-2 py-2">{taka(r.walkInIncome)}</td>
                <td className="px-2 py-2 font-bold">{taka(r.totalIncome)}</td>
                <td className="px-2 py-2">{r.staffCount}</td>
                <td className="px-2 py-2">{taka(r.staffCost)}{r.staffDue > 0 && <span className="block text-xs text-amber-600">বকেয়া {taka(r.staffDue)}</span>}</td>
                <td className={`px-2 py-2 font-black ${r.profit < 0 ? "text-red-600" : "text-teal-700"}`}>{taka(r.profit)}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={11} className="py-8 text-center text-slate-400">
                {loading ? "হিসাব হচ্ছে…"
                  : loadError ? "রিপোর্ট লোড হয়নি — উপরের বার্তা দেখুন, তারপর আবার চেষ্টা করুন"
                  : options.length === 0 ? "এখনো কোনো চেম্বার যোগ করা হয়নি — আগে চেম্বার যোগ করুন"
                  : "এই সময়ে কোনো ডেটা নেই — তারিখ বদলে দেখুন বা appointment নিন"}
              </td></tr>
            )}
          </tbody>
        </table>
        {data?.note && <p className="mt-3 text-xs leading-relaxed text-slate-400">{data.note}</p>}
      </div>

      <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <h2 className="font-bold text-amber-900">পুরনো ডেটা সাজানো (একবারই লাগবে)</h2>
        <p className="mt-1 text-sm text-amber-800">
          আগে appointment-এ chamber লেখা হতো না। নিচের বাটনে পুরনো appointment-গুলোতে
          schedule দেখে chamber বসিয়ে দেওয়া হবে — নতুন booking-এ এখন থেকে নিজে থেকেই বসবে।
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button onClick={() => backfill(false)}
            className="rounded-xl bg-amber-600 px-5 py-2.5 font-bold text-white hover:bg-amber-700">
            Schedule থেকে chamber বসান
          </button>
          <button onClick={() => backfill(true)}
            className="rounded-xl border border-amber-300 bg-white px-5 py-2.5 font-bold text-amber-800">
            বাকি in-person প্রধান চেম্বারে দিন
          </button>
        </div>
      </div>
    </div>
  );
}
