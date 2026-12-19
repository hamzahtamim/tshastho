"use client";

// Earnings A-to-Z — video + chamber appointment, walk-in/reception cash,
// visit (agent commission), referral commission, payout — ek page-e.
// Hisab mile: net = pending (locked, payout-joggo na) + available + received.
// Period: aj / soptaho (Shonibar theke) / mash / shob (Asia/Dhaka).
// Ledger theke CSV download + print statement.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Wallet, CheckCircle, ArrowRight, Download, Printer, Search, Lock,
  Video, Building2, Footprints, DollarSign, Share2, TrendingUp,
} from "lucide-react";
import { useT } from "@/i18n/doctor-extra";

type Period = "today" | "week" | "month" | "all";
const money = (n: any) =>
  "৳" + Number(n || 0).toLocaleString("en-BD", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

const SOURCE_META: Record<string, { key: string; icon: any; cls: string }> = {
  VIDEO: { key: "Video appointments", icon: Video, cls: "bg-violet-100 text-violet-700" },
  IN_PERSON: { key: "Chamber appointments", icon: Building2, cls: "bg-teal-100 text-teal-700" },
  WALKIN: { key: "Walk-in / reception cash", icon: Footprints, cls: "bg-amber-100 text-amber-700" },
  VISIT: { key: "Visits (agent commission)", icon: DollarSign, cls: "bg-blue-100 text-blue-700" },
  REFERRAL: { key: "Referral commission", icon: Share2, cls: "bg-pink-100 text-pink-700" },
};

export default function DoctorEarningsPage() {
  const T = useT();
  const [az, setAz] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [period, setPeriod] = useState<Period>("month");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/doctor/earnings", { credentials: "include" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.success) throw new Error(d.error || d.message || "Failed to load earnings");
        setAz(d.az);
      })
      .catch((e) => setError(e.message || "Network error"))
      .finally(() => setLoading(false));
  }, []);

  const range = az?.ranges?.[period];
  const inPeriod = (row: any) =>
    range && row.dateKey <= range.to && (!range.from || row.dateKey >= range.from);

  const ledger = useMemo(() => {
    if (!az) return [];
    const q = search.trim().toLowerCase();
    return (az.ledger || []).filter(
      (row: any) =>
        inPeriod(row) &&
        (sourceFilter === "ALL" || row.source === sourceFilter) &&
        (!q || (row.label + " " + row.sub).toLowerCase().includes(q))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [az, period, sourceFilter, search]);

  // Daily net chart: server-er daily series (shob row diye hisab, ledger
  // truncated na). Chart aj porjonto — masher bhabishyot pending summary-te
  // thakleo chart-e nei, tai chart-er jogfol summary net-er cheye kom hote pare.
  const chart = useMemo(() => az?.daily?.[period] || [], [az, period]);

  if (loading) return <div className="p-10 text-center text-slate-500">{T("Loading earnings...")}</div>;
  if (error || !az)
    return (
      <div className="p-6 max-w-md mx-auto mt-10 text-center bg-red-50 border border-red-200 text-red-700 rounded-2xl">
        {error || "No data"}
      </div>
    );

  const p = az.periods[period];
  const b = az.balances;
  // Pending breakdown (future + awaiting) covers appointment earnings only;
  // any remainder is other locked pending (e.g. unpaid referral commission).
  const pendingOther = Math.max(
    0,
    Math.round(((b.pending || 0) - (az.pendingBreakdown?.future?.net || 0) - (az.pendingBreakdown?.awaiting?.net || 0)) * 100) / 100
  );
  const maxChart = Math.max(1, ...chart.map((c: any) => Math.abs(c.net)));
  const chartTotal = chart.reduce((a: number, c: any) => a + c.net, 0);
  const periodLabel =
    period === "today" ? T("Today") : period === "week" ? T("Week") : period === "month" ? T("Month") : T("All");
  const rangeLabel = period === "all"
    ? `${T("All")} (আসন্ন বুকিংসহ)`
    : range?.from === range?.to ? range.to : `${range?.from} → ${range?.to}`;

  const downloadCsv = () => {
    const esc = (v: any) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
    const lines = [
      ["Date", "Source", "Details", "Fee (BDT)", "Commission (BDT)", "Net (BDT)", "Status"].join(","),
      ...ledger.map((r: any) =>
        [r.dateKey, T(SOURCE_META[r.source]?.key || r.source), esc(r.label + (r.sub ? " — " + r.sub : "")),
         r.fee, r.commission, r.net, r.status].join(",")
      ),
      ["", "", esc("TOTAL (" + periodLabel + " " + rangeLabel + ")"), p.fee, p.commission, p.net, ""].join(","),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tshastho-earnings-${period}-${az.today}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const statusCls = (s: string) =>
    s === "AVAILABLE" ? "bg-green-100 text-green-700"
    : s === "PAID" || s === "RECEIVED" || s === "COMMISSION_PAID" ? "bg-blue-100 text-blue-700"
    : s === "COMMISSION_DUE" ? "bg-red-100 text-red-700"
    : "bg-amber-100 text-amber-700";

  const card = "bg-white p-4 rounded-2xl border border-slate-100 shadow-sm";

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto pb-24">
      {/* Header (print-e lukano) */}
      <div className="flex items-center justify-between mb-4 print:hidden">
        <div className="flex items-center gap-2">
          <Wallet className="text-green-600" size={24} />
          <div>
            <h1 className="text-xl font-bold text-slate-800 leading-tight">{T("Earnings A-Z")}</h1>
            <p className="text-xs text-slate-500">{rangeLabel} · Asia/Dhaka</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={downloadCsv} className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50">
            <Download size={15} /> <span className="hidden sm:inline">{T("Download CSV")}</span>
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 bg-white border border-slate-200 text-slate-700 px-3 py-2 rounded-xl text-sm font-semibold hover:bg-slate-50">
            <Printer size={15} /> <span className="hidden sm:inline">{T("Print statement")}</span>
          </button>
          <Link href="/doctor/payouts" className="flex items-center gap-1 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold">
            {T("Payouts")} <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* Statement header (shudhu print-e) */}
      <div className="hidden print:block mb-4 border-b-2 border-slate-800 pb-3">
        <div className="text-lg font-black">Tshastho — {T("Statement")}</div>
        <div className="text-sm">
          Dr. {String(az.doctor.name).replace(/^(dr\.?|doctor)\s+/i, "")}
          {az.doctor.specialty ? ` · ${az.doctor.specialty}` : ""}
        </div>
        <div className="text-xs text-slate-600">{periodLabel}: {rangeLabel} (Asia/Dhaka)</div>
      </div>

      {/* Period tabs */}
      <div className="grid grid-cols-4 gap-2 mb-4 print:hidden">
        {(["today", "week", "month", "all"] as Period[]).map((k) => (
          <button
            key={k}
            onClick={() => setPeriod(k)}
            className={`py-2.5 rounded-xl text-sm font-bold transition ${
              period === k ? "bg-green-600 text-white shadow-md shadow-green-200" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {k === "today" ? T("Today") : k === "week" ? T("Week") : k === "month" ? T("Month") : T("All")}
          </button>
        ))}
      </div>

      {/* Available balance hero */}
      <div className="bg-gradient-to-br from-green-600 to-emerald-700 rounded-3xl p-5 text-white mb-4 shadow-lg">
        <div className="text-xs text-green-100 mb-1 flex items-center gap-1">
          <CheckCircle size={13} /> {T("Available for Payout")}
        </div>
        <div className="text-4xl font-black mb-3">{money(b.availableForPayout)}</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
            <div className="text-[10px] text-green-100 font-semibold">{T("Payout in progress")}</div>
            <div className="font-bold">{money(b.payoutInFlight)}</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
            <div className="text-[10px] text-green-100 font-semibold">{T("Paid out")}</div>
            <div className="font-bold">{money(b.paidOut)}</div>
          </div>
          <div className="bg-white/10 rounded-2xl p-2.5 border border-white/10">
            <div className="text-[10px] text-green-100 font-semibold flex items-center justify-center gap-1"><Lock size={10} /> {T("Pending")} · লক করা</div>
            <div className="font-bold">{money(b.pending)}</div>
          </div>
        </div>
        {b.overRequested > 0 && (
          <div className="mt-3 text-xs bg-red-500/25 border border-red-200/30 rounded-xl px-3 py-2 font-semibold">
            সতর্কতা: চলমান পেআউট অনুরোধ available ব্যালেন্সের চেয়ে {money(b.overRequested)} বেশি — নতুন অনুরোধের আগে আগেরটির নিষ্পত্তি পর্যন্ত অপেক্ষা করুন।
          </div>
        )}
        {b.commissionDue > 0 && (
          <div className="mt-3 text-xs bg-red-500/25 border border-red-200/30 rounded-xl px-3 py-2 font-semibold">
            {T("Commission due to agents")}: {money(b.commissionDue)}{" "}
            <Link href="/doctor/visits" className="underline print:hidden">{T("Visits & Commission")}</Link>
          </div>
        )}
      </div>

      {/* Period reconciliation: fee - commission = net = pending + available + received */}
      <div className={`${card} mb-4`}>
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <TrendingUp size={14} /> {periodLabel} · {rangeLabel}
        </h2>
        <div className="grid grid-cols-3 gap-3 text-center mb-3">
          <div>
            <div className="text-[11px] text-slate-500 font-semibold">{T("Total fee")}</div>
            <div className="text-lg md:text-xl font-black text-slate-800">{money(p.fee)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-semibold">− {T("Commission")}</div>
            <div className="text-lg md:text-xl font-black text-red-600">{money(p.commission)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-semibold">= {T("Net")}</div>
            <div className="text-lg md:text-xl font-black text-green-700">{money(p.net)}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center border-t border-slate-100 pt-3">
          <div className="bg-amber-50 rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-amber-700 flex items-center justify-center gap-1"><Lock size={11} /> {T("Pending")} · লক করা</div>
            <div className="font-black text-amber-700">{money(p.pending)}</div>
          </div>
          <div className="bg-green-50 rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-green-700">{T("Available")}</div>
            <div className="font-black text-green-700">{money(p.available)}</div>
          </div>
          <div className="bg-blue-50 rounded-xl p-2.5">
            <div className="text-[10px] font-bold text-blue-700">{T("Received")}</div>
            <div className="font-black text-blue-700">{money(p.received)}</div>
          </div>
        </div>
        {b.pending > 0 && (
          <div className="text-[11px] leading-relaxed text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 mt-3 space-y-1">
            <h3 className="text-xs font-black">সব সময়ের লক করা (পেন্ডিং) টাকার নোট</h3>
            <p>
              এই নোটের হিসাব <strong>সব সময়ের</strong> (মোট লক করা {money(b.pending)}); উপরের কার্ডে নির্বাচিত সময়ের ({periodLabel} · {rangeLabel}) লক করা টাকা {money(p.pending)}।
            </p>
            <p>
              <strong>পেন্ডিং মানে লক করা টাকা</strong> — হিসাবের মধ্যে আছে, কিন্তু পেআউটের জন্য এখনো ছাড়া হয়নি, তাই পেআউট অনুরোধে এই টাকা যোগ করা যাবে না।
              {az.pendingBreakdown?.future?.count > 0 && (
                <> সব সময়ের মোট আসন্ন অ্যাপয়েন্টমেন্ট {az.pendingBreakdown.future.count}টি ({money(az.pendingBreakdown.future.net)}) সম্পন্ন ও পেমেন্ট নিশ্চিত হলেই ছাড়া হয়ে উপলব্ধ হবে।</>
              )}
              {az.pendingBreakdown?.awaiting?.count > 0 && (
                <> আর {az.pendingBreakdown.awaiting.count}টি ({money(az.pendingBreakdown.awaiting.net)})-এর পেমেন্ট/ক্যাশ সংগ্রহ এবং অ্যাপয়েন্টমেন্ট সম্পন্ন করা — দুটোই শেষ হলেই ছাড়া হবে।</>
              )}
              {pendingOther > 0 && (
                <> এ ছাড়া আরও {money(pendingOther)} অন্যান্য পেন্ডিং (যেমন রেফারেল কমিশন) লক আছে — সংশ্লিষ্ট পেমেন্ট অনুমোদিত/পরিশোধ হলেই তা ছাড়া হবে।</>
              )}
            </p>
            <p>
              অ্যাপয়েন্টমেন্ট সম্পন্ন ও পেমেন্ট সংগ্রহের পরও কোনো এন্ট্রি পেন্ডিং (লক) থেকে গেলে সেটি নিজে থেকে ছাড়ানো যাবে না — লেজারের তারিখ ও রোগীর নামসহ Tshastho অ্যাডমিন/সাপোর্টে জানান। অ্যাডমিন যাচাই করে টাকাটি উপলব্ধ করবেন, অথবা বাতিল/সংশোধন হলে তার কারণ জানাবেন। নিষ্পত্তি না হওয়া পর্যন্ত টাকাটি পেন্ডিং হিসাবেই দেখানো থাকবে।
            </p>
          </div>
        )}
        {az.dataIssues?.zeroFee > 0 && (
          <p className="text-[11px] text-slate-500 bg-slate-50 rounded-lg px-3 py-2 mt-2">
            ফি ৳০-এর {az.dataIssues.zeroFee}টি এন্ট্রি আছে — এগুলো ফ্রি ভিজিট অথবা বুকিংয়ের সময় ফি সেট ছিল না বলে আয় ৳০ ধরা হয়েছে। ফি ভুল হলে প্রোফাইল/শিডিউলে ফি সেট করুন; পুরনো এন্ট্রি নিজে থেকে বদলাবে না।
          </p>
        )}
        <p className="text-[11px] text-slate-400 mt-2 text-center">
          {T("Net")} = {T("Pending")} + {T("Available")} + {T("Received")} · {p.count} {T("Count").toLowerCase()}
        </p>
      </div>

      {/* Source breakdown */}
      <div className={`${card} mb-4 overflow-x-auto`}>
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">{T("By source")}</h2>
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="text-left text-[11px] text-slate-400 uppercase">
              <th className="py-1.5 pr-2">{T("Source")}</th>
              <th className="py-1.5 px-2 text-right">{T("Count")}</th>
              <th className="py-1.5 px-2 text-right">{T("Fee")}</th>
              <th className="py-1.5 px-2 text-right">{T("Commission")}</th>
              <th className="py-1.5 px-2 text-right">{T("Net")}</th>
              <th className="py-1.5 pl-2 text-right">{T("Pending")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {Object.keys(SOURCE_META).map((src) => {
              const s = p.bySource[src] || { fee: 0, commission: 0, net: 0, count: 0, pending: 0 };
              const Icon = SOURCE_META[src].icon;
              return (
                <tr key={src} className={s.count === 0 ? "opacity-40" : ""}>
                  <td className="py-2 pr-2">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-bold ${SOURCE_META[src].cls}`}>
                      <Icon size={12} /> {T(SOURCE_META[src].key)}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right font-semibold">{s.count}</td>
                  <td className="py-2 px-2 text-right">{money(s.fee)}</td>
                  <td className="py-2 px-2 text-right text-red-600">{s.commission ? "−" + money(s.commission) : "—"}</td>
                  <td className="py-2 px-2 text-right font-black text-slate-800">{money(s.net)}</td>
                  <td className="py-2 pl-2 text-right text-amber-700 font-semibold">{s.pending ? money(s.pending) : "—"}</td>
                </tr>
              );
            })}
            <tr className="font-black text-slate-800 border-t-2 border-slate-100">
              <td className="py-2 pr-2">{T("All")}</td>
              <td className="py-2 px-2 text-right">{p.count}</td>
              <td className="py-2 px-2 text-right">{money(p.fee)}</td>
              <td className="py-2 px-2 text-right text-red-600">−{money(p.commission)}</td>
              <td className="py-2 px-2 text-right text-green-700">{money(p.net)}</td>
              <td className="py-2 pl-2 text-right text-amber-700">{money(p.pending)}</td>
            </tr>
          </tbody>
        </table>
        <div className="flex flex-wrap gap-2 mt-3 print:hidden">
          <Link href="/doctor/walk-in-earnings" className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">{T("Walk-in Earnings")} →</Link>
          <Link href="/doctor/visits" className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg">{T("Visits & Commission")} →</Link>
          <Link href="/doctor/referral" className="text-xs font-bold text-pink-700 bg-pink-50 px-3 py-1.5 rounded-lg">{T("My Code")} →</Link>
          <Link href="/doctor/payout-methods" className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">{T("Payout Methods")} →</Link>
        </div>
      </div>

      {/* Daily chart */}
      {chart.length > 1 && (
        <div className={`${card} mb-4 print:hidden`}>
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-3">
            {T("Daily net")}{period === "all" ? " (30d)" : ""} · {money(chartTotal)} (আজ পর্যন্ত)
          </h2>
          <div className="flex items-end gap-[3px] h-28">
            {chart.map((c: any) => (
              <div key={c.key} className="flex-1 flex flex-col items-center justify-end h-full min-w-0" title={`${c.key}: ${money(c.net)}`}>
                <div
                  className={`w-full rounded-t-md ${c.net > 0 ? "bg-gradient-to-t from-green-600 to-emerald-400" : c.net < 0 ? "bg-red-400" : "bg-slate-100"}`}
                  style={{ height: `${Math.max(3, (Math.abs(c.net) / maxChart) * 100)}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
            <span>{chart[0]?.key}</span>
            <span>{money(maxChart)}</span>
            <span>{chart[chart.length - 1]?.key}</span>
          </div>
        </div>
      )}

      {/* Ledger */}
      <div className={`${card} mb-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide">
            {T("Ledger")} · {ledger.length}
          </h2>
          <div className="flex gap-2 print:hidden">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
            >
              <option value="ALL">{T("All")}</option>
              {Object.keys(SOURCE_META).map((s) => (
                <option key={s} value={s}>{T(SOURCE_META[s].key)}</option>
              ))}
            </select>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={T("Search ledger...")}
                className="pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs w-40"
              />
            </div>
          </div>
        </div>

        {ledger.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">{T("No earnings in this period")}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[620px]">
              <thead>
                <tr className="text-left text-[11px] text-slate-400 uppercase">
                  <th className="py-1.5 pr-2">{T("Date")}</th>
                  <th className="py-1.5 px-2">{T("Details")}</th>
                  <th className="py-1.5 px-2 text-right">{T("Fee")}</th>
                  <th className="py-1.5 px-2 text-right">{T("Commission")}</th>
                  <th className="py-1.5 px-2 text-right">{T("Net")}</th>
                  <th className="py-1.5 pl-2">{T("Status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {ledger.map((r: any) => {
                  const Icon = SOURCE_META[r.source]?.icon || DollarSign;
                  return (
                    <tr key={r.id}>
                      <td className="py-2 pr-2 whitespace-nowrap text-slate-500 text-xs font-semibold">{r.dateKey}</td>
                      <td className="py-2 px-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`p-1.5 rounded-lg shrink-0 ${SOURCE_META[r.source]?.cls || "bg-slate-100"}`}><Icon size={13} /></span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-800 truncate">{r.label}</div>
                            {r.sub && <div className="text-[11px] text-slate-400 truncate">{r.sub}</div>}
                            {r.note && <div className="text-[11px] text-amber-600">{r.note}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right">{money(r.fee)}</td>
                      <td className="py-2 px-2 text-right text-red-600">{r.commission ? "−" + money(r.commission) : "—"}</td>
                      <td className="py-2 px-2 text-right font-black text-slate-800">{money(r.net)}</td>
                      <td className="py-2 pl-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${statusCls(r.status)}`}>
                          {r.status === "PENDING" && <Lock size={10} />}
                          {r.status.replace(/_/g, " ")}
                          {r.status === "PENDING" ? " · লক করা" : ""}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {az.ledgerTruncated && (
          <p className="text-[11px] text-slate-400 mt-2">
            Ledger-e shesh 1500 row dekhano hocche (mot {az.ledgerTotal}). Total hisab shob row diyei kora.
          </p>
        )}
      </div>

      {/* Payout history */}
      <div className={`${card} mb-4`}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wide">{T("Payout history")}</h2>
          <Link href="/doctor/payouts" className="text-xs font-bold text-blue-600 print:hidden">
            {T("Request payout")} →
          </Link>
        </div>
        {az.payouts.length === 0 ? (
          <p className="text-sm text-slate-500">—</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {az.payouts.map((po: any) => (
              <div key={po.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-800">
                    {po.payoutNumber}
                    {po.method ? <span className="text-slate-400 font-semibold"> · {po.method}{po.accountMasked ? " " + po.accountMasked : ""}</span> : null}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {new Date(po.requestedAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}
                    {po.completedAt ? ` · সম্পন্ন ${new Date(po.completedAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}` : ""}
                    {po.rejectionReason ? ` · ${po.rejectionReason}` : ""}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-black text-slate-800">{money(po.amount)}</div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    po.status === "COMPLETED" ? "bg-green-100 text-green-700"
                    : po.status === "REJECTED" ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-700"
                  }`}>{po.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="text-[11px] leading-relaxed text-slate-400 space-y-1">
        <h3 className="text-xs font-black text-slate-600">হিসাবের নোট (সব সময়ের হিসাব)</h3>
        {az.duplicatesExcluded?.count > 0 && (
          <p>একই অ্যাপয়েন্টমেন্টের {az.duplicatesExcluded.count}টি ডুপ্লিকেট আয় এন্ট্রি ({money(az.duplicatesExcluded.net)}) দ্বিগুণ হিসাব এড়াতে বাদ দেওয়া হয়েছে — মোট হিসাবে একবারই ধরা হয়েছে।</p>
        )}
        {az.excluded.count > 0 && (
          <p>বাতিল / অনুপস্থিত অ্যাপয়েন্টমেন্টের {az.excluded.count}টি আয় ({money(az.excluded.net)}) হিসাবে ধরা হয়নি।</p>
        )}
        <p>ডায়াগনস্টিক কমিশন এখানে নেই — ডায়াগনস্টিকের রেফারার তালিকার সাথে ডাক্তার অ্যাকাউন্টের সরাসরি যোগ এখনো তৈরি হয়নি, তাই অনুমান করে হিসাব ধরা হয়নি।</p>
        <p>ওয়াক-ইন ক্যাশ হাতে পাওয়া টাকা, তাই “পাওয়া গেছে”-তে ধরা। ভিজিটের নিট থেকে এজেন্ট কমিশন আগেই কাটা; বাকি কমিশন উপরে আলাদা দেখানো হয়েছে।</p>
      </div>
    </div>
  );
}
