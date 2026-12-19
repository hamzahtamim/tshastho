"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search, Plus, Receipt, CircleDollarSign, Coins, Hourglass, Printer, Eye, HandCoins, X, Phone, FlaskConical, TrendingUp, Wallet, Gauge } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";

const money = (v: any) => `৳${Math.round(Number(v) || 0).toLocaleString("en-IN")}`;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 6 * 3600 * 1000);
  const h = d.getUTCHours();
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} · ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");
const ST: Record<string, string> = {
  REGISTERED: "bg-slate-100 text-slate-700", SAMPLE_COLLECTED: "bg-sky-50 text-sky-700", IN_PROGRESS: "bg-amber-50 text-amber-700",
  COMPLETED: "bg-emerald-50 text-emerald-700", PARTIALLY_COMPLETED: "bg-teal-50 text-teal-700 ring-1 ring-teal-200", DELIVERED: "bg-teal-50 text-teal-700", CANCELLED: "bg-rose-50 text-rose-700",
};
// Order.status is NOT updated when lab items move (collect/result/verify only touch the
// item), so a fully-verified order still reads REGISTERED. Derive the real status from the
// lab items when the API provides them (items[].status); fall back to the stored status.
const itemStatuses = (o: any): string[] => {
  const raw = o?.items ?? o?.labItems ?? o?.itemStatuses ?? o?.labStatuses;
  if (Array.isArray(raw)) return raw.map((x: any) => String(typeof x === "string" ? x : x?.status || "")).filter(Boolean);
  const total = Number(o?._count?.items ?? o?.itemCount ?? o?.totalItems);
  const done = Number(o?.verifiedCount ?? o?.completedItems ?? o?.doneItems);
  if (Number.isFinite(total) && total > 0 && Number.isFinite(done)) return [...Array(Math.min(done, total)).fill("VERIFIED"), ...Array(Math.max(total - done, 0)).fill("PENDING")];
  return [];
};
const deriveStatus = (o: any): { status: string; done: number; total: number } => {
  const sts = itemStatuses(o), total = sts.length;
  const done = sts.filter((s) => s === "VERIFIED" || s === "APPROVED").length;
  if (o?.status === "CANCELLED" || o?.status === "DELIVERED" || !total) return { status: o?.status || "REGISTERED", done, total };
  if (done === total) return { status: "COMPLETED", done, total };
  if (done > 0) return { status: "PARTIALLY_COMPLETED", done, total };
  if (sts.every((s) => s === "SAMPLE_COLLECTED")) return { status: "SAMPLE_COLLECTED", done, total };
  if (sts.some((s) => s !== "PENDING")) return { status: "IN_PROGRESS", done, total };
  return { status: o?.status || "REGISTERED", done, total };
};
const KpiVal = ({ ready, children }: { ready: boolean; children: any }) =>
  ready ? <>{children}</> : <span className="inline-block h-[22px] w-16 animate-pulse rounded-full bg-white/30 align-middle" aria-label="Loading" />;
const PS: Record<string, string> = { PAID: "bg-emerald-50 text-emerald-700", PARTIAL: "bg-amber-50 text-amber-700", UNPAID: "bg-rose-50 text-rose-700", REFUNDED: "bg-slate-100 text-slate-600" };
const METHODS = [["CASH", "Cash"], ["BKASH", "bKash"], ["NAGAD", "Nagad"], ["CARD", "Card"], ["BANK", "Bank"], ["OTHER", "Other"]];

const Actions = memo(function Actions({ o, onPay }: { o: any; onPay: (o: any) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <Link prefetch href={`/diagnostic/orders/${o.id}/memo`} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"><Printer size={13} />Memo</Link>
      <Link prefetch href={`/diagnostic/orders/${o.id}`} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200"><Eye size={13} />Details</Link>
      {Number(o.due) > 0 && o.status !== "CANCELLED" && (
        <button onClick={() => onPay(o)} className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1.5 text-xs font-black text-white shadow-sm transition hover:brightness-110"><HandCoins size={13} />Collect Due</button>
      )}
    </div>
  );
});
const OrdersSkeleton = memo(function OrdersSkeleton() {
  return (
    <div className="space-y-2" aria-label="Loading orders">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex animate-pulse items-center gap-3 rounded-2xl border border-slate-50 p-3">
          <div className="h-10 w-10 shrink-0 rounded-xl bg-violet-100" />
          <div className="flex-1 space-y-2"><div className="h-3.5 w-1/3 rounded-full bg-slate-200" /><div className="h-3 w-1/2 rounded-full bg-slate-100" /></div>
          <div className="h-6 w-16 rounded-full bg-emerald-100" /><div className="hidden h-8 w-24 rounded-full bg-slate-100 min-[900px]:block" />
        </div>
      ))}
    </div>
  );
});

export default function Orders() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  // Cached datasets: "today" and "all" (latest 100 each), fetched once per scope.
  // Search / due / status filtering is client-side over the cache — typing never refetches.
  const [cache, setCache] = useState<Record<string, any[]>>({});
  const [loadErr, setLoadErr] = useState("");
  const [q, setQ] = useState("");
  const [dueOnly, setDueOnly] = useState(false);
  const [allTime, setAllTime] = useState(false);
  const [status, setStatus] = useState("ALL");
  const [payFor, setPayFor] = useState<any>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [limit, setLimit] = useState(50);
  const searchRef = useRef<HTMLInputElement>(null);

  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  // Search and due-only look across all time (as the old server search did), so they use
  // the "all" cache; plain browsing uses the selected Today / All-time cache.
  const scopeKey = allTime || dueOnly || q.trim() ? "all" : "today";
  const orders = cache[scopeKey];
  const ready = orders !== undefined;

  const load = useCallback(async (key: string, force = false) => {
    if (!force && cache[key] !== undefined) return;
    const seq = ++seqRef.current;
    abortRef.current?.abort();
    const ac = new AbortController(); abortRef.current = ac;
    try {
      const r = await fetch(`/api/diagnostic/orders${key === "all" ? "?all=1" : ""}`, { credentials: "include", signal: ac.signal });
      const d = await r.json();
      if (seq !== seqRef.current) return; // a newer scope load superseded this one
      if (d.success) { setCache((c) => ({ ...c, [key]: d.orders })); setLoadErr(""); }
      else setLoadErr(d.message || "Orders load hoyni");
    } catch (e: any) { if (e?.name !== "AbortError" && seq === seqRef.current) setLoadErr("Orders load hoyni — connection check kore retry korun"); }
  }, [cache]);

  useEffect(() => { if (user) load(scopeKey); }, [user, scopeKey, load]);

  const pay = async () => {
    setMsg(""); setSaving(true);
    const r = await fetch(`/api/diagnostic/orders/${payFor.id}/pay`, {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ amount: Number(amount), method }),
    });
    const d = await r.json();
    setSaving(false);
    if (r.ok) {
      const amt = Number(amount);
      setCache((c) => Object.fromEntries(Object.entries(c).map(([k, list]) => [k, list.map((x: any) => x.id === payFor.id
        ? { ...x, paid: Number(x.paid) + amt, due: Math.max(Number(x.due) - amt, 0), payStatus: Number(x.due) - amt <= 0 ? "PAID" : "PARTIAL" } : x)])));
      setPayFor(null); setAmount("");
    } else setMsg(d.message || "Failed");
  };
  const openPay = useCallback((o: any) => { setPayFor(o); setAmount(String(Number(o.due))); setMethod("CASH"); setMsg(""); }, []);
  useEffect(() => { setLimit(50); }, [q, status, dueOnly, allTime]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const withStatus = useMemo(() => (orders ?? []).map((o) => ({ ...o, _derived: deriveStatus(o) })), [orders]);
  // Scope for tiles/KPIs: search + due + Today/All filters applied, status chip NOT applied.
  const scoped = useMemo(() => {
    const needle = q.trim().toLowerCase(), digits = needle.replace(/\D/g, "");
    return withStatus.filter((o) =>
      (!dueOnly || (Number(o.due) > 0 && o.status !== "CANCELLED")) &&
      (!needle || String(o.orderNo || "").toLowerCase().includes(needle) ||
        String(o.patient?.name || "").toLowerCase().includes(needle) ||
        (digits.length >= 3 && String(o.patient?.phone || "").replace(/\D/g, "").includes(digits))));
  }, [withStatus, q, dueOnly]);
  const totals = useMemo(() => ({
    count: scoped.length,
    total: scoped.reduce((s, o) => s + (Number(o.total) || 0), 0),
    paid: scoped.reduce((s, o) => s + (Number(o.paid) || 0), 0),
    due: scoped.reduce((s, o) => s + (Number(o.due) || 0), 0),
  }), [scoped]);
  const statuses = useMemo(() => ["ALL", ...Array.from(new Set(scoped.map((o) => o._derived.status)))], [scoped]);
  const statusCounts = useMemo(() => { const m: Record<string, number> = {}; for (const o of scoped) m[o._derived.status] = (m[o._derived.status] || 0) + 1; return m; }, [scoped]);
  const shown = useMemo(() => (status === "ALL" ? scoped : scoped.filter((o) => o._derived.status === status)), [scoped, status]);
  const visible = useMemo(() => shown.slice(0, limit), [shown, limit]);
  const kpi = useMemo(() => ({
    rate: totals.total > 0 ? Math.round((totals.paid / totals.total) * 100) : 0,
    dueOrders: scoped.filter((o) => Number(o.due) > 0 && o.status !== "CANCELLED").length,
    avg: totals.count > 0 ? totals.total / totals.count : 0,
    completed: scoped.filter((o) => o._derived.status === "COMPLETED" || o._derived.status === "DELIVERED").length,
    partial: scoped.filter((o) => o._derived.status === "PARTIALLY_COMPLETED").length,
  }), [scoped, totals]);
  const capped = (orders?.length ?? 0) >= 100;
  const scopeLabel = q.trim() ? `search results${dueOnly ? " with dues" : ""} · all time${capped ? " · latest 100 loaded" : ""}`
    : dueOnly ? `orders with dues · all time${capped ? " · latest 100 loaded" : ""}`
    : allTime ? `all time${capped ? " · latest 100 loaded" : ""}` : "today";

  if (loading || !user) return <div className="space-y-5"><div className="h-36 animate-pulse rounded-3xl bg-gradient-to-r from-blue-100 to-cyan-50" /><div className="rounded-3xl border border-slate-100 bg-white p-5"><OrdersSkeleton /></div></div>;

  const tiles = [
    { l: "Orders", v: String(totals.count), ic: Receipt, c: "from-violet-500 to-purple-600", bg: "from-violet-50 to-white" },
    { l: "Total Billed", v: money(totals.total), ic: CircleDollarSign, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Paid", v: money(totals.paid), ic: Coins, c: "from-emerald-500 to-green-600", bg: "from-emerald-50 to-white" },
    { l: "Due", v: money(totals.due), ic: Hourglass, c: "from-orange-400 to-orange-500", bg: "from-orange-50 to-white" },
  ];

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-8 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <Receipt size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div><p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p><h1 className="mt-1 text-[30px] font-black tracking-tight">Orders</h1><p className="mt-1 text-sm text-blue-100">{"Scope: " + scopeLabel} — memo, details and due collection.</p></div>
          <Link prefetch href="/diagnostic/reception" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50"><Plus size={16} />New Order</Link>
        </div>
        <div className="relative mt-5 grid grid-cols-2 gap-2.5 min-[900px]:grid-cols-4">
          {[
            { l: "Collection rate", v: `${kpi.rate}%`, ic: TrendingUp, sub: `paid / billed · ${scopeLabel}` },
            { l: "Orders with due", v: kpi.dueOrders, ic: Wallet, sub: scopeLabel },
            { l: "Avg order value", v: money(kpi.avg), ic: Gauge, sub: `per order · ${scopeLabel}` },
            { l: "Completed", v: kpi.completed, ic: FlaskConical, sub: kpi.partial ? `+${kpi.partial} partially · ${scopeLabel}` : scopeLabel },
          ].map((k) => (
            <div key={k.l} className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-cyan-100"><k.ic size={13} />{k.l}</p>
              <p className="mt-0.5 text-[22px] font-black leading-tight"><KpiVal ready={ready}>{k.v}</KpiVal> {ready && <span className="text-[11px] font-semibold text-blue-100">{k.sub}</span>}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex items-center gap-3 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)]`}>
            <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${t.c}`}><t.ic size={24} /></span>
            <div className="min-w-0"><p className="truncate text-[13px] font-bold text-slate-700">{t.l}</p>{ready ? <><p className="truncate text-[22px] font-black leading-tight text-slate-900">{t.v}</p><p className="truncate text-[11px] text-slate-500">{scopeLabel}</p></> : <p className="mt-1 h-[22px] w-20 animate-pulse rounded-full bg-slate-200" aria-label="Loading" />}</div>
          </div>
        ))}
      </div>

      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="sticky top-3 z-30 mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-100 bg-white/95 p-3 shadow-[0_16px_45px_-18px_rgba(15,23,42,.25)] backdrop-blur">
          <div className="relative min-w-[240px] flex-1">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Memo no, patient name or phone (searches all time)" className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-20 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 [color-scheme:light]" />
            {q ? <button type="button" aria-label="Clear search" onClick={() => { setQ(""); searchRef.current?.focus(); }} className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 transition hover:bg-slate-300"><X size={14} /></button>
              : <kbd className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-black text-slate-400">/</kbd>}
          </div>
          <div className="flex rounded-full bg-slate-50 p-1">
            {[[false, "Today"], [true, "All time"]].map(([k, l]: any) => (
              <button key={l} onClick={() => setAllTime(k)} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${allTime === k ? "bg-blue-600 text-white shadow" : "text-slate-600"}`}>{l}</button>
            ))}
          </div>
          <button onClick={() => setDueOnly(!dueOnly)} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${dueOnly ? "border-amber-300 bg-amber-50 text-amber-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}><Hourglass size={14} />Only with dues</button>
        </div>

        {statuses.length > 2 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {statuses.map((s) => (
              <button key={s} onClick={() => setStatus(s)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${status === s ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>{s === "ALL" ? "All" : label(s)}{s !== "ALL" && <span className="ml-1.5 opacity-60">{statusCounts[s] || 0}</span>}</button>
            ))}
          </div>
        )}

        {loadErr && !ready && (
          <div className="rounded-3xl border border-rose-100 bg-rose-50 px-6 py-10 text-center">
            <p className="text-sm font-black text-rose-700">{loadErr}</p>
            <button onClick={() => load(scopeKey, true)} className="mt-3 rounded-full bg-slate-900 px-5 py-2 text-xs font-black text-white">Retry</button>
          </div>
        )}
        {ready && shown.length === 0 && (
          <div className="rounded-3xl border border-dashed border-slate-200 px-6 py-14 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-50 to-blue-50 text-violet-500"><Receipt size={26} /></span>
            <p className="mt-3 text-[15px] font-black text-slate-800">No orders found</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{q || dueOnly || status !== "ALL" ? "Try a different memo no, name or phone — or clear the filters." : allTime ? "No orders yet. Create the first one from Reception." : "No orders today yet. New orders will appear here."}</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {(q || dueOnly || status !== "ALL") && <button onClick={() => { setQ(""); setDueOnly(false); setStatus("ALL"); }} className="rounded-full bg-slate-900 px-5 py-2 text-xs font-black text-white transition hover:bg-slate-700">Clear filters</button>}
              <Link prefetch href="/diagnostic/reception" className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-xs font-black text-white transition hover:bg-blue-500"><Plus size={13} />New Order</Link>
            </div>
          </div>
        )}
        {!ready && <OrdersSkeleton />}

        {shown.length > 0 && (
          <>
            <div className="hidden overflow-x-auto min-[900px]:block">
              <table className="w-full text-left text-[13px]">
                <thead><tr className="text-[11px] font-black uppercase tracking-wider text-slate-400"><th className="pb-3 pl-2">Order</th><th className="pb-3">Patient</th><th className="pb-3 text-center">Tests</th><th className="pb-3">Status</th><th className="pb-3">Payment</th><th className="pb-3 text-right">Total</th><th className="pb-3 text-right">Due</th><th className="pb-3 pr-2 text-right">Actions</th></tr></thead>
                <tbody>
                  {visible.map((o) => (
                    <tr key={o.id} className="border-t border-slate-50 transition hover:bg-blue-50/40">
                      <td className="py-3 pl-2"><p className="font-black text-slate-900">{o.orderNo}</p><p className="text-[11px] text-slate-400">{o.createdAt ? when(o.createdAt) : ""}</p></td>
                      <td className="py-3"><p className="font-bold text-slate-800">{o.patient?.name}</p><p className="flex items-center gap-1 text-[11px] text-slate-400">{o.patient?.phone && <><Phone size={10} />{o.patient.phone}</>}</p></td>
                      <td className="py-3 text-center"><span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-black text-violet-700"><FlaskConical size={11} />{o._count?.items ?? 0}</span></td>
                      <td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${ST[o._derived.status] ?? "bg-slate-100 text-slate-600"}`}>{label(o._derived.status)}</span>{o._derived.total > 0 && o._derived.status !== "CANCELLED" && <p className="mt-1 text-[11px] text-slate-400">{o._derived.done}/{o._derived.total} verified</p>}</td>
                      <td className="py-3"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${PS[o.payStatus] ?? "bg-slate-100 text-slate-600"}`}>{o.payStatus ? label(o.payStatus) : Number(o.due) > 0 ? "Due" : "Paid"}</span></td>
                      <td className="py-3 text-right font-black text-slate-900">{money(o.total)}</td>
                      <td className={`py-3 text-right font-black ${Number(o.due) > 0 ? "text-rose-600" : "text-slate-300"}`}>{Number(o.due) > 0 ? money(o.due) : "—"}</td>
                      <td className="py-3 pr-2"><Actions o={o} onPay={openPay} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 min-[900px]:hidden">
              {visible.map((o) => (
                <div key={o.id} className="rounded-2xl border border-slate-100 p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate text-[15px] font-black text-slate-900">{o.patient?.name}</p><p className="text-xs text-slate-500">{o.orderNo} · {o._count?.items ?? 0} test{(o._count?.items ?? 0) === 1 ? "" : "s"}{o.patient?.phone ? ` · ${o.patient.phone}` : ""}</p><p className="mt-0.5 text-[11px] text-slate-400">{o.createdAt ? when(o.createdAt) : ""}</p></div>
                    <div className="shrink-0 text-right"><p className="text-[15px] font-black text-slate-900">{money(o.total)}</p><p className={`text-[11px] font-black ${Number(o.due) > 0 ? "text-rose-600" : "text-emerald-600"}`}>{Number(o.due) > 0 ? `DUE ${money(o.due)}` : "PAID"}</p></div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5"><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${ST[o._derived.status] ?? "bg-slate-100 text-slate-600"}`}>{label(o._derived.status)}</span>{o._derived.total > 0 && o._derived.status !== "CANCELLED" && <span className="text-[11px] text-slate-400">{o._derived.done}/{o._derived.total} verified</span>}</div>
                  <div className="mt-3 border-t border-slate-50 pt-3"><Actions o={o} onPay={openPay} /></div>
                </div>
              ))}
            </div>
          </>
        )}
        {shown.length > 0 && <p className="mt-3 text-center text-xs text-slate-400">Showing <b className="text-slate-600">{visible.length}</b> of {shown.length} order{shown.length === 1 ? "" : "s"}{capped ? ` — ${scopeLabel}; older orders beyond the latest 100 are not in this list` : ""}</p>}
        {shown.length > visible.length && <div className="mt-3 text-center"><button onClick={() => setLimit((v) => v + 50)} className="rounded-full bg-slate-900 px-6 py-2.5 text-xs font-black text-white shadow-lg transition hover:bg-slate-700">Show more ({shown.length - visible.length} remaining)</button></div>}
      </section>

      {payFor && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm min-[900px]:items-center" onClick={() => setPayFor(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-t-3xl bg-white p-6 text-slate-900 shadow-2xl [color-scheme:light] min-[900px]:rounded-3xl">
            <div className="flex items-start justify-between">
              <div><p className="text-[11px] font-black uppercase tracking-wider text-amber-600">Collect due</p><p className="text-xl font-black">{payFor.orderNo}</p><p className="text-sm text-slate-500">{payFor.patient?.name}</p></div>
              <button onClick={() => setPayFor(null)} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200"><X size={17} /></button>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-amber-50 px-4 py-3"><span className="text-sm font-bold text-amber-800">Outstanding</span><span className="text-xl font-black text-amber-700">{money(payFor.due)}</span></div>
            {msg && <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700">{msg}</p>}
            <label className="block"><span className="mb-1 block text-xs font-bold text-slate-600">Amount</span>
              <div className="flex gap-2"><input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg font-black text-slate-900 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100" />
                <button type="button" onClick={() => setAmount(String(Number(payFor.due)))} className="shrink-0 rounded-xl bg-blue-50 px-4 text-xs font-black text-blue-700 transition hover:bg-blue-100">Full due</button></div></label>
            <div><span className="mb-1.5 block text-xs font-bold text-slate-600">Method</span>
              <div className="flex flex-wrap gap-2">{METHODS.map(([k, l]) => <button key={k} type="button" onClick={() => setMethod(k)} className={`rounded-full px-4 py-2 text-xs font-bold transition ${method === k ? "bg-blue-600 text-white shadow-md shadow-blue-500/30" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{l}</button>)}</div></div>
            <button onClick={pay} disabled={saving || !Number(amount)} className="h-12 w-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 text-sm font-black text-white shadow-lg shadow-blue-500/25 transition hover:brightness-110 disabled:opacity-50">{saving ? "Saving…" : "Save Payment"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
