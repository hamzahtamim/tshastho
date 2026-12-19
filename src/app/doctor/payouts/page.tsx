"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CreditCard, Plus, X, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function DoctorPayoutsPage() {
  const { t: tr } = useLanguage();
  const { user } = useAuth();
  const [payouts, setPayouts] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ amount: "", method: "BKASH", accountNumber: "", payoutMethodId: "" });
  const [methods, setMethods] = useState<any[]>([]);
  const [balances, setBalances] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pRes, eRes, mRes] = await Promise.all([
        fetch('/api/doctor/payouts', { credentials: 'include' }).then(r => r.json()),
        fetch('/api/doctor/earnings', { credentials: 'include' }).then(r => r.json()),
        fetch('/api/doctor/payout-methods', { credentials: 'include' }).then(r => r.json()),
      ]);
      if (pRes.success) { setPayouts(pRes.payouts); setBalances(pRes.balances); }
      if (eRes.success) setEarnings(eRes.summary.available);
      if (mRes.success) {
        setMethods(mRes.methods || []);
        const def = (mRes.methods || []).find((m: any) => m.isDefault) || (mRes.methods || [])[0];
        if (def) setForm((f) => ({ ...f, payoutMethodId: f.payoutMethodId || def.id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (user) loadData(); }, [user]);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      const res = await fetch('/api/doctor/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form.payoutMethodId ? { amount: Number(form.amount), payoutMethodId: form.payoutMethodId } : { amount: Number(form.amount), method: form.method, accountNumber: form.accountNumber }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowModal(false);
        setForm((f) => ({ ...f, amount: "", accountNumber: "" }));
        setMessage(tr("px.12e66e40", "✅ Payout requested successfully!"));
        setTimeout(() => setMessage(""), 3000);
        loadData();
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch (err) {
      setMessage(tr("px.5f79d824", "❌ Network error."));
    } finally {
      setSubmitting(false);
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case "REQUESTED": case "PENDING": return "bg-amber-100 text-amber-700";
      case "PROCESSING": return "bg-blue-100 text-blue-700";
      case "COMPLETED": return "bg-green-100 text-green-700";
      case "APPROVED": return "bg-teal-100 text-teal-700";
      case "REJECTED": return "bg-red-100 text-red-700";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  if (loading) return <div className="p-10 text-center">{tr("px.b04ba49f", "Loading...")}</div>;

  const availableAmount = balances?.availableForPayout ?? earnings?.amount ?? 0;

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto min-h-[80vh]">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/doctor/earnings" className="p-2 bg-white rounded-full shadow-sm hover:bg-slate-100">
          <ArrowLeft size={20} className="text-slate-600" />
        </Link>
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-slate-800">{tr("px.b5a27e52", "My Payouts")}</h1>
          <Link href="/doctor/payout-methods" className="text-sm font-bold text-blue-600 hover:underline bg-blue-50 px-3 py-1.5 rounded-lg">
            {tr("px.af4708d8", "Manage Payment Methods")}
          </Link>
        </div>
      </div>

      {message && <div className="mb-4 p-3 rounded-xl bg-blue-50 text-blue-700 text-sm font-medium text-center">{message}</div>}

      {/* Available Balance Card */}
      <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl p-6 text-white mb-8 shadow-lg flex justify-between items-center">
        <div>
          <p className="text-emerald-100 text-sm mb-1">{tr("px.e7bd7a03", "Available to Withdraw")}</p>
          <p className="text-3xl font-bold">৳ {Number(availableAmount).toFixed(2)}</p>
          {balances && <p className="text-xs text-emerald-100 mt-1">Available ৳{Number(balances.availableGross).toFixed(2)} − চলমান অনুরোধ ৳{Number(balances.payoutInFlight).toFixed(2)} · মোট পেআউট ৳{Number(balances.paidOut).toFixed(2)}</p>}
          {availableAmount < 100 && <p className="text-xs text-emerald-100 mt-1">সর্বনিম্ন পেআউট ৳১০০ — pending টাকা available হলে অনুরোধ করা যাবে।</p>}
        </div>
        <button 
          onClick={() => setShowModal(true)}
          disabled={availableAmount < 100}
          className="bg-white text-emerald-700 px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {tr("px.34d13ee7", "Request Payout")}
        </button>
      </div>

      {/* Payout History */}
      <h2 className="text-lg font-bold text-slate-800 mb-4">{tr("px.877b60ef", "Payout History")}</h2>
      
      {payouts.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center flex flex-col items-center">
          <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-4">
            <CreditCard size={32} />
          </div>
          <p className="text-slate-500 font-medium">{tr("px.6c6baaf2", "No payout requests yet.")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {payouts.map((payout) => (
            <div key={payout.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center">
                  <CreditCard size={20} />
                </div>
                <div>
                  <p className="font-bold text-slate-800">৳ {Number(payout.amount).toFixed(2)}</p>
                  <p className="text-xs text-slate-500">{payout.method} • {payout.accountNumber}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{new Date(payout.requestedAt || payout.createdAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}{payout.completedAt ? ` · সম্পন্ন ${new Date(payout.completedAt).toLocaleDateString("en-BD", { timeZone: "Asia/Dhaka" })}` : ""}{payout.rejectionReason ? ` · ${payout.rejectionReason}` : ""}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${statusColor(payout.status)}`}>
                {payout.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Request Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl relative">
            <button onClick={() => setShowModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-slate-800 mb-1">{tr("px.34d13ee7", "Request Payout")}</h3>
            <p className="text-sm text-slate-500 mb-6">{tr("px.c43d3208", "Withdraw your available earnings.")}</p>
            
            <form onSubmit={handleRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">{tr("px.f7748ee2", "Amount (৳)")}</label>
                <input 
                  type="number" 
                  required
                  min="100" step="0.01"
                  max={availableAmount}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder={tr("px.d136220a", "Min 100 BDT")}
                />
              </div>
              {methods.length > 0 && (
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Saved method</label>
                  <select value={form.payoutMethodId} onChange={(e) => setForm({ ...form, payoutMethodId: e.target.value })}
                    className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none">
                    <option value="">— Manual number —</option>
                    {methods.map((m: any) => (
                      <option key={m.id} value={m.id}>{m.methodType} ••{String(m.accountNumber).slice(-4)} ({m.accountName}){m.isDefault ? " · Default" : ""}</option>
                    ))}
                  </select>
                </div>
              )}
              {!form.payoutMethodId && (<>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">{tr("px.88306943", "Method")}</label>
                <select 
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="BKASH">{tr("px.2404ba07", "bKash")}</option>
                  <option value="NAGAD">{tr("px.76e3e880", "Nagad")}</option>
                  <option value="ROCKET">Rocket</option>
                  <option value="BANK">{tr("px.17ef50d8", "Bank Transfer")}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">{tr("px.0bd62e3d", "Account Number")}</label>
                <input 
                  type="text" 
                  required
                  value={form.accountNumber}
                  onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                  className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder={tr("px.6d278798", "e.g. 017XXXXXXXX")}
                />
              </div>
              </>)}
              <button type="submit" disabled={submitting} className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-700 transition disabled:opacity-50 mt-2">
                {submitting ? tr("px.272bc02e", "Processing...") : tr("px.d0015743", "Submit Request")}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
