"use client";

import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Share2, Copy, CheckCircle, Users, DollarSign, TrendingUp, Search, Wallet } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ReferralPage() {
  const { t: tr } = useLanguage();
  const { user } = useAuth();
  const [referral, setReferral] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [statusF, setStatusF] = useState("ALL");
  const [visible, setVisible] = useState(50);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim().toLowerCase()), 150); return () => clearTimeout(t); }, [q]);
  useEffect(() => { setVisible(50); }, [dq, statusF]);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/doctor/referral", { credentials: "include" });
    const data = await res.json();
    setReferral(data.referral);
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const copyCode = () => {
    if (!referral?.code) return;
    navigator.clipboard.writeText(referral.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const usages: any[] = referral?.usages || [];
  const statuses = useMemo(() => Array.from(new Set(usages.map((u: any) => u.status).filter(Boolean))), [referral]);
  const filtered = useMemo(() => usages.filter((u: any) => (statusF === "ALL" || u.status === statusF) && (!dq || (String(u.orderAmount) + " " + String(u.commissionAmount) + " " + new Date(u.createdAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })).toLowerCase().includes(dq))), [referral, dq, statusF]);
  const pending = Number(referral?.totalPending ?? ((Number(referral?.totalEarned) || 0) - (Number(referral?.totalPaid) || 0)));
  const paidPct = Number(referral?.totalEarned) > 0 ? Math.min(100, Math.round(((Number(referral.totalPaid) || 0) / Number(referral.totalEarned)) * 100)) : 0;
  const shareCode = async () => {
    if (!referral?.code) return;
    try { if ((navigator as any).share) { await (navigator as any).share({ title: "Tshastho", text: referral.code }); return; } } catch { return; }
    copyCode();
  };

  if (loading) return (
    <div className="p-4 max-w-3xl mx-auto pb-24 space-y-3">
      <div className="h-40 rounded-3xl bg-gradient-to-br from-blue-200 to-teal-100 animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[1, 2, 3, 4].map((i) => (<div key={i} className="h-20 bg-white rounded-3xl border border-slate-100 animate-pulse" />))}</div>
      {[1, 2, 3].map((i) => (<div key={i} className="h-16 bg-white rounded-3xl border border-slate-100 animate-pulse" />))}
    </div>
  );
  if (!referral) return (
    <div className="p-4 max-w-3xl mx-auto pb-24">
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-10 text-center mt-6">
        <Share2 size={40} className="mx-auto text-slate-300 mb-2" />
        <p className="text-sm font-semibold text-slate-500">{tr("px.607195ca", "No referral")}</p>
      </div>
    </div>
  );

  return (
    <div className="p-4 max-w-3xl mx-auto pb-24">
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-teal-500 text-white rounded-3xl px-5 py-4 shadow-lg mb-4 flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0"><Share2 size={20} /></div>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold leading-tight">{tr("px.0e72c99a", "My Referral Program")}</h1>
          <p className="text-xs text-blue-100 truncate">{Number(referral.commissionRate)}% · {referral.totalReferrals} {tr("px.2b0e3a3c", "Referrals")}</p>
        </div>
      </div>

      {/* Referral Code Card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl p-5 text-white mb-4 shadow-lg">
        <div className="text-xs text-blue-100 mb-1">{tr("px.81ff9803", "My Referral Code")}</div>
        <div className="flex items-center justify-between">
          <div className="text-3xl font-bold font-mono tracking-wider">{referral.code}</div>
          <div className="flex gap-2 shrink-0">
            <button onClick={copyCode}
              className="bg-white/20 hover:bg-white/30 px-3 py-2 rounded-xl flex items-center gap-1 text-sm font-bold">
              {copied ? <><CheckCircle size={14} />{" "}{tr("px.8e3df45a", "Copied")}</> : <><Copy size={14} />{" "}{tr("px.af74f7c5", "Copy")}</>}
            </button>
            <button onClick={shareCode} className="bg-white text-blue-700 px-3 py-2 rounded-xl flex items-center gap-1 text-sm font-extrabold shadow">
              <Share2 size={14} /> Share
            </button>
          </div>
        </div>
        <div className="text-xs text-blue-100 mt-3">
          {tr("px.ac048e68", "Commission Rate:")}{" "}<strong>{Number(referral.commissionRate)}%</strong>{" "}{tr("px.d664b778", "of every order")}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1"><Users size={12} />{" "}{tr("px.2b0e3a3c", "Referrals")}</div>
          <div className="text-lg font-bold text-slate-800">{referral.totalReferrals}</div>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1"><TrendingUp size={12} />{" "}{tr("px.d0edfb6e", "Sales")}</div>
          <div className="text-lg font-bold text-slate-800">৳{Number(referral.totalSales).toFixed(0)}</div>
        </div>
        <div className="bg-green-50 p-4 rounded-3xl border border-green-100 shadow-sm">
          <div className="flex items-center gap-1 text-xs text-green-700 mb-1"><DollarSign size={12} />{" "}{tr("px.257f305b", "Earned")}</div>
          <div className="text-lg font-bold text-green-700">৳{Number(referral.totalEarned).toFixed(0)}</div>
        </div>
        <div className="bg-blue-50 p-4 rounded-3xl border border-blue-100 shadow-sm">
          <div className="flex items-center gap-1 text-xs text-blue-700 mb-1">{tr("px.dc9d4584", "Paid")}</div>
          <div className="text-lg font-bold text-blue-700">৳{Number(referral.totalPaid).toFixed(0)}</div>
        </div>
      </div>

      {/* Pending Balance */}
      <div className="bg-amber-50 border border-amber-100 rounded-3xl p-4 mb-4 shadow-sm">
        <div className="text-xs text-amber-700 mb-1 flex items-center gap-1 font-bold"><Wallet size={13} /> {tr("px.486a3c0c", "Pending Payout")}</div>
        <div className="text-2xl font-extrabold text-amber-700">৳{pending.toFixed(2)}</div>
        <div className="mt-3 h-2 rounded-full bg-amber-100 overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all" style={{ width: paidPct + "%" }} /></div>
        <div className="text-[11px] text-amber-700 mt-1 font-semibold">{paidPct}% {tr("px.dc9d4584", "Paid")}</div>
      </div>

      {/* Recent Referral Usage */}
      <h2 className="text-sm font-bold text-slate-600 mb-2">{tr("px.efd472dd", "Recent Referrals")}</h2>
      {usages.length > 0 && (
        <div className="sticky top-0 z-30 bg-slate-50/95 backdrop-blur py-2 -mt-1 mb-2 space-y-2">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search amount / date..." className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm" />
          </div>
          {statuses.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {["ALL", ...statuses].map((st) => (
                <button key={st} onClick={() => setStatusF(st)} className={"px-3 py-1.5 rounded-full text-xs font-bold border shrink-0 transition " + (statusF === st ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white border-transparent shadow" : "bg-white text-slate-600 border-slate-200")}>{st === "ALL" ? "All" : st}</button>
              ))}
            </div>
          )}
        </div>
      )}
      {usages.length === 0 ? (
        <div className="bg-white p-8 text-center rounded-3xl border border-slate-100 shadow-sm text-slate-500 text-sm">
          <Users size={36} className="mx-auto text-slate-300 mb-2" />
          {tr("px.76c75398", "No referrals yet. Share your code to start earning!")}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-8 text-center rounded-3xl border border-slate-100 shadow-sm text-slate-500 text-sm">
          <Search size={32} className="mx-auto text-slate-300 mb-2" />
          <p className="font-semibold">No match found</p>
          <button onClick={() => { setQ(""); setStatusF("ALL"); }} className="mt-3 px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold">Clear filter</button>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
          {filtered.slice(0, visible).map((u: any) => (
            <div key={u.id} className="p-3 flex justify-between items-center">
              <div>
                <div className="text-sm text-slate-800">{tr("px.55f043bd", "Order: ৳")}{Number(u.orderAmount).toFixed(2)}</div>
                <div className="text-xs text-slate-500">
                  {new Date(u.createdAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-sm text-green-600">
                  +৳{Number(u.commissionAmount).toFixed(2)}
                </div>
                <div className={`text-xs ${
                  u.status === "PAID" ? "text-green-600" : "text-amber-600"
                }`}>{u.status}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {filtered.length > visible && (
        <button onClick={() => setVisible((v) => v + 50)} className="w-full mt-3 py-3 rounded-2xl bg-white border border-slate-200 text-sm font-bold text-blue-700 shadow-sm">Show more ({Math.min(visible + 50, filtered.length)}/{filtered.length})</button>
      )}
    </div>
  );
}
