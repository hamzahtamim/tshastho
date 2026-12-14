"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { HandCoins, Search, MessageCircle, Send, CreditCard, Loader2, ListChecks, Clock, AlertTriangle } from "lucide-react";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const wa = (p: string) => { let x = (p || "").replace(/\D/g, ""); if (x.startsWith("0")) x = "88" + x; return x; };
const BK = [["all", "Sob"], ["0-7", "0-7 din"], ["8-30", "8-30 din"], ["30+", "30+ din"]];

export default function Dues() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[]>([]);
  const [bk, setBk] = useState("all");
  const [q, setQ] = useState("");
  const [st, setSt] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/orders?due=1", { credentials: "include" })
      .then((r) => r.json())
      .then((j) => (j.success ? setRows(j.orders || []) : setErr(j.message || "Error")))
      .catch(() => setErr("Load hoyni"));
  }, [user]);

  const list = useMemo(() => {
    const now = Date.now();
    return rows
      .map((o) => ({ ...o, days: Math.floor((now - new Date(o.createdAt).getTime()) / 86400000) }))
      .filter((o) => (bk === "all" ? true : bk === "0-7" ? o.days <= 7 : bk === "8-30" ? o.days > 7 && o.days <= 30 : o.days > 30))
      .filter((o) => !q || (o.patient?.name || "").toLowerCase().includes(q.toLowerCase()) || (o.patient?.phone || "").includes(q) || o.orderNo.includes(q))
      .sort((a, b) => b.days - a.days);
  }, [rows, bk, q]);
  const total = list.reduce((s, o) => s + Number(o.due), 0);
  const aged = useMemo(() => { const now = Date.now(); return rows.filter((o) => Math.floor((now - new Date(o.createdAt).getTime()) / 86400000) > 30).length; }, [rows]);

  const msg = (o: any) => `আসসালামু আলাইকুম ${o.patient?.name || ""}, আপনার ${o.orderNo} নম্বর অর্ডারে ${taka(o.due)} বকেয়া আছে। অনুগ্রহ করে পরিশোধ করুন। ধন্যবাদ।`;

  async function sms(o: any) {
    const r: any = await fetch("/api/diagnostic/sms", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: o.patient?.phone || "", text: msg(o) }) })
      .then((x) => x.json()).catch(() => ({ mode: "error" }));
    if (r.mode === "disabled") { window.location.href = `sms:${o.patient?.phone}?body=${encodeURIComponent(msg(o))}`; return; }
    setSt((s) => ({ ...s, [o.id]: r.success ? "✓ SMS gelo" : "❌ " + (r.message || "Hoyni") }));
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;

  const tiles = [
    { l: "Dues orders", v: list.length, ic: ListChecks, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Total baki", v: taka(total), ic: HandCoins, c: "from-rose-400 to-pink-500", bg: "from-rose-50 to-white" },
    { l: "30+ din (sob)", v: aged, ic: AlertTriangle, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white" },
  ];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <HandCoins size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Baki (Due) &amp; Reminder</h1>
          <p className="mt-1 text-sm text-blue-100">{list.length} ta order · mot baki {taka(total)}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex flex-col items-start gap-2 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[19px] font-black leading-tight text-slate-900 min-[900px]:text-[24px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {BK.map(([k, l]) => (
          <button key={k} onClick={() => setBk(k)}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${bk === k ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{l}</button>
        ))}
        <div className="relative min-w-[160px] flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / phone / order" className={ui.field + " pl-10"} />
        </div>
      </div>

      {err && <div className="text-sm text-red-600">{err}</div>}
      {list.length === 0 && !err && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No dues 🎉</div>}

      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {list.map((o) => (
          <div key={o.id} className="space-y-2 rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                {o.patient?.id ? <Link href={`/diagnostic/patients/${o.patientId}`} className="font-black text-blue-700">{o.patient?.name}</Link> : <b>{o.patient?.name}</b>}
                <div className="text-xs text-slate-500">{o.patient?.phone || "no phone"} · <Link href={`/diagnostic/orders/${o.id}`} className="font-semibold text-teal-700">{o.orderNo}</Link></div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-lg font-black text-rose-600">{taka(o.due)}</div>
                <div className={"flex items-center justify-end gap-1 text-[11px] " + (o.days > 30 ? "font-bold text-rose-600" : "text-slate-500")}><Clock size={11} />{o.days} din age</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button disabled={!o.patient?.phone} onClick={() => window.open(`https://wa.me/${wa(o.patient?.phone)}?text=${encodeURIComponent(msg(o))}`, "_blank")} className="inline-flex items-center gap-1 rounded-full border border-emerald-500 px-3 py-1 text-xs font-bold text-emerald-700 disabled:opacity-40"><MessageCircle size={13} /> WhatsApp</button>
              <button disabled={!o.patient?.phone} onClick={() => sms(o)} className="inline-flex items-center gap-1 rounded-full border border-blue-500 px-3 py-1 text-xs font-bold text-blue-700 disabled:opacity-40"><Send size={13} /> SMS</button>
              <Link href={`/diagnostic/orders/${o.id}`} className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-3 py-1 text-xs font-bold text-white shadow"><CreditCard size={13} /> Payment nao</Link>
              {st[o.id] && <span className="text-xs text-slate-600">{st[o.id]}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
