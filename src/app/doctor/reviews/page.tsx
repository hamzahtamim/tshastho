"use client";

// /doctor/reviews — rogider review ek jaygay: gar rating, star distribution,
// search/filter, ar bhul review admin-ke report. Rating shudhu ashol
// public review thekei — banano rating na.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Star, Search, Flag, RefreshCw, MessageSquare, ShieldCheck } from "lucide-react";

const bn = (n: number) => n.toLocaleString("bn-BD");

export default function DoctorReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [star, setStar] = useState(0);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const params = new URLSearchParams();
      if (star) params.set("star", String(star));
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/doctor/reviews?${params}`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || "Review load hoyni");
      setReviews(data.reviews || []);
      setSummary(data.summary || null);
    } catch (e: any) {
      setError(e?.message || "ইন্টারনেট সমস্যা — আবার চেষ্টা করুন");
    } finally { setLoading(false); }
  }, [star, q]);

  useEffect(() => { const id = setTimeout(load, q ? 350 : 0); return () => clearTimeout(id); }, [load, q]);

  const report = async (r: any) => {
    const reason = window.prompt("কেন report করছেন? (admin দেখবে — review আপনি নিজে মুছতে পারবেন না)");
    if (!reason || reason.trim().length < 3) return;
    const res = await fetch("/api/doctor/reviews", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ reviewId: r.id, reason: reason.trim() }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? "✅ Report পাঠানো হয়েছে। Admin যাচাই করে সিদ্ধান্ত নেবে।" : `❌ ${data.message || "Report hoyni"}`);
    if (res.ok) load();
  };

  const maxDist = Math.max(1, ...(summary?.distribution || []).map((d: any) => d.count));

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto min-h-[80vh] pb-24">
      <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-teal-500 text-white p-6 shadow-lg shadow-blue-200 mb-5">
        <h1 className="text-2xl font-black flex items-center gap-2"><Star className="fill-amber-300 text-amber-300" /> রোগীদের Review</h1>
        <p className="text-sm text-blue-100 mt-1">আপনার public profile-এ রোগীরা যা লিখেছেন — সব এখানে। ভালো review মানেই Google-এও আস্থা।</p>
        {summary && (
          <div className="mt-5 flex flex-wrap items-center gap-6">
            <div>
              <div className="text-4xl font-black">{summary.total ? summary.average.toFixed(1) : "—"}</div>
              <div className="flex gap-0.5 mt-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={16} className={s <= Math.round(summary.average) ? "fill-amber-300 text-amber-300" : "text-white/40"} />
                ))}
              </div>
              <p className="text-xs text-blue-100 mt-1">{bn(summary.total)}টি public review</p>
            </div>
            <div className="flex-1 min-w-[200px] space-y-1.5">
              {(summary.distribution || []).map((d: any) => (
                <button key={d.star} onClick={() => setStar(star === d.star ? 0 : d.star)} className="w-full flex items-center gap-2 text-xs font-bold">
                  <span className="w-6">{bn(d.star)}★</span>
                  <span className="flex-1 h-2 rounded-full bg-white/20 overflow-hidden">
                    <span className="block h-full bg-amber-300 rounded-full" style={{ width: `${(d.count / maxDist) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right">{bn(d.count)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="রোগীর নাম বা review খুঁজুন…"
            className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm shadow-sm focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>
        <div className="flex gap-1.5">
          {[0, 5, 4, 3, 2, 1].map((s) => (
            <button key={s} onClick={() => setStar(s)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${star === s ? "bg-blue-600 text-white border-transparent" : "bg-white text-slate-600 border-slate-200"}`}>
              {s === 0 ? "সব" : `${bn(s)}★`}
            </button>
          ))}
        </div>
      </div>

      {msg && <div className="mb-4 p-3 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 text-sm font-semibold text-center">{msg}</div>}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-white border border-slate-100" />)}
        </div>
      ) : error ? (
        <div className="bg-white rounded-3xl border border-red-100 p-10 text-center">
          <p className="font-bold text-red-600">{error}</p>
          <button onClick={load} className="mt-4 inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold"><RefreshCw size={16} /> আবার চেষ্টা করুন</button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center">
          <div className="mx-auto w-20 h-20 bg-amber-50 text-amber-500 rounded-full grid place-items-center mb-4"><Star size={36} /></div>
          <h3 className="font-bold text-slate-800 text-lg">{star || q ? "এই filter-এ কোনো review নেই" : "এখনও কোনো review আসেনি"}</h3>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            Appointment complete হওয়ার পর রোগী আপনার public profile থেকে review দিতে পারবেন।
            সেবা ভালো হলে রোগীকে review দিতে বলুন — এটাই Google search-এ এগিয়ে থাকার আসল উপায়।
          </p>
          <Link href="/doctor/appointments" className="mt-5 inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold">
            <MessageSquare size={16} /> Appointment দেখুন
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-white grid place-items-center font-bold overflow-hidden shrink-0">
                  {r.patient?.avatarUrl ? <img src={r.patient.avatarUrl} alt="" className="w-full h-full object-cover" /> : (r.patient?.name?.charAt(0)?.toUpperCase() || "P")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-800">{r.patient?.name || "রোগী"}</p>
                    <span className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={14} className={s <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} />)}
                    </span>
                    {!r.isPublic && <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">Public নয়</span>}
                    {r.isReported && <span className="text-[10px] font-bold bg-red-50 text-red-600 px-2 py-0.5 rounded-full flex items-center gap-1"><ShieldCheck size={10} /> Report করা হয়েছে</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">{new Date(r.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" })}</p>
                  {r.comment && <p className="text-sm text-slate-600 bg-slate-50 rounded-2xl p-3 mt-2 leading-relaxed">{r.comment}</p>}
                </div>
                {!r.isReported && (
                  <button onClick={() => report(r)} title="Admin-কে report করুন"
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition shrink-0"><Flag size={16} /></button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
