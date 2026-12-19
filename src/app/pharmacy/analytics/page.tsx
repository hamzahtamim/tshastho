"use client";
import PharmacyNav from "@/components/pharmacy/PharmacyNav";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { BarChart3, TrendingUp, Users, Package, AlertTriangle, Loader2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function AnalyticsPage() {
  const { t: tr } = useLanguage();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [days, setDays] = useState(90);
  const [tab, setTab] = useState<"overview" | "top" | "dead" | "categories" | "margins" | "customers">("overview");
  const reqRef = useRef(0);

  // days (not a rolling from-timestamp) so the API can build the exact
  // Dhaka calendar range and caption it. Previous data stays on screen
  // with a spinner while reloading — the page never blanks out.
  const load = async () => {
    const req = ++reqRef.current;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/pharmacy/analytics?days=${days}`, { credentials: "include" });
      const d = await res.json().catch(() => null);
      if (req !== reqRef.current) return; // stale response for an older range
      if (!res.ok || !d || !Array.isArray(d.trend)) {
        throw new Error(d?.message || "Analytics load hoyni");
      }
      setData(d);
    } catch (e: any) {
      if (req === reqRef.current) setError(e?.message || "Analytics load hoyni");
    } finally {
      if (req === reqRef.current) setLoading(false);
    }
  };

  useEffect(() => { load(); }, [days]);

  if (loading && !data) return (
    <div className="p-4 max-w-5xl mx-auto pb-24"><PharmacyNav pendingOrders={0} />
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
        <Loader2 size={36} className="animate-spin text-blue-600" />
        <p className="text-sm">Analytics load hocche… last {days} days</p>
      </div>
    </div>
  );
  if (!data) return (
    <div className="p-4 max-w-5xl mx-auto pb-24"><PharmacyNav pendingOrders={0} />
      <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center">
        <AlertTriangle size={36} className="mx-auto text-amber-500 mb-3" />
        <p className="text-sm text-slate-600 mb-4">{error || tr("px.d802d232", "No data")}</p>
        <button onClick={load} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium">Abar try koro</button>
      </div>
    </div>
  );

  const trend = data.trend || [];
  const topSelling = data.topSelling || [];
  const deadStock = data.deadStock || [];
  const categories = data.categories || [];
  const margins = data.margins || [];
  const segments = data.segments || {};
  const totalSales = trend.reduce((s: number, d: any) => s + Number(d.sales || 0), 0);
  const totalProfit = trend.reduce((s: number, d: any) => s + Number(d.profit || 0), 0);
  const maxDaySale = Math.max(...trend.map((d: any) => Number(d.sales || 0)), 1);
  const fmtDay = (key?: string) => key
    ? new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" })
    : "";
  const fromDate = data.range?.fromDate || trend[0]?.date;
  const toDate = data.range?.toDate || trend[trend.length - 1]?.date;
  const rangeCaption = `Last ${data.range?.days || days} days · ${fmtDay(fromDate)} – ${fmtDay(toDate)} (Asia/Dhaka)`;

  const tabs = [
    { k: "overview", l: "Overview", i: BarChart3 },
    { k: "top", l: "Top Selling", i: TrendingUp },
    { k: "dead", l: "Dead Stock", i: AlertTriangle },
    { k: "categories", l: "Category / Generic", i: Package },
    { k: "margins", l: "Margins", i: TrendingUp },
    { k: "customers", l: "Customers", i: Users },
  ];

  return (
    <div className="p-4 max-w-5xl mx-auto pb-24"><PharmacyNav pendingOrders={0} />
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="text-blue-600" size={22} />
          <div><h1 className="text-xl font-bold text-slate-800">{tr("px.25bc9629", "Analytics")}</h1><p className="text-xs text-slate-500">{rangeCaption}{totalSales===0 ? " — ei period e sales nai, 90 days / Last year diye dekho" : ""}</p></div>
          {loading && <Loader2 size={18} className="animate-spin text-blue-600" />}
        </div>
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}
          className="px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white">
          <option value={7}>{tr("px.df833fe8", "Last 7 days")}</option>
          <option value={30}>{tr("px.6b329852", "Last 30 days")}</option>
          <option value={90}>{tr("px.c328508b", "Last 90 days")}</option>
          <option value={365}>{tr("px.3cf4d8d7", "Last year")}</option>
        </select>
      </div>

      {error && <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-2xl p-3 mb-4">{error} — ager data-i dekhacche. <button onClick={load} className="font-bold underline">Abar try koro</button></div>}

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-green-50 border border-green-100 p-3 rounded-2xl">
          <div className="text-xs text-green-700 mb-1">{tr("px.6f9d99c8", "Total Sales")}</div>
          <div className="text-lg font-bold text-green-700">৳{totalSales.toFixed(2)}</div>
        </div>
        <div className="bg-blue-50 border border-blue-100 p-3 rounded-2xl">
          <div className="text-xs text-blue-700 mb-1">{tr("px.8544a477", "Profit")}</div>
          <div className="text-lg font-bold text-blue-700">৳{totalProfit.toFixed(2)}</div>
        </div>
        <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl">
          <div className="text-xs text-slate-500 mb-1">{tr("px.44d25b5d", "Items")}</div>
          <div className="text-lg font-bold text-slate-700">{data.itemsSold ?? topSelling.reduce((s: number, x: any) => s + Number(x.quantity || 0), 0)}</div>
        </div>
        <div className="bg-red-50 border border-red-100 p-3 rounded-2xl">
          <div className="text-xs text-red-700 mb-1">{tr("px.093fc9f4", "Dead Stock")}</div>
          <div className="text-lg font-bold text-red-700">{deadStock.length}</div>
        </div>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.i;
          return (
            <button key={t.k} onClick={() => setTab(t.k as any)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap ${
                tab === t.k ? "bg-blue-600 text-white" : "bg-white border border-slate-200"
              }`}>
              <Icon size={12} /> {t.l}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <div className="bg-white rounded-2xl border border-slate-100 p-4">
          <h3 className="text-sm font-bold text-slate-800 mb-3">{tr("px.8a97085c", "Daily Sales Trend (")}{data.range?.days || days}d · {fmtDay(fromDate)} – {fmtDay(toDate)})</h3>
          <div className="flex items-end gap-1 h-40">
            {trend.map((d: any, i: number) => {
              const h = (d.sales / maxDaySale) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group">
                  <div className="w-full bg-blue-500 rounded-t hover:bg-blue-600 transition"
                    style={{ height: `${h}%`, minHeight: d.sales > 0 ? "4px" : "0" }}
                    title={`${d.date}: ৳${d.sales.toFixed(0)} (${d.count} sales)`} />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] text-slate-500 mt-2">
            <span>{fmtDay(trend[0]?.date)}</span>
            <span>{fmtDay(trend[trend.length - 1]?.date)}</span>
          </div>
        </div>
      )}

      {tab === "top" && (
        <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
          {topSelling.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">{tr("px.a39f7607", "No sales data")}</div>
          ) : (
            topSelling.map((s: any, i: number) => (
              <div key={s.medicineId} className="p-3 flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                  i < 3 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
                }`}>{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 truncate">{s.medicine?.name}</div>
                  <div className="text-xs text-slate-500">{s.saleCount}{" "}{tr("px.59248c4d", "sales")}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-800">{s.quantity}{" "}{tr("px.853268f8", "pcs")}</div>
                  <div className="text-xs text-green-600">৳{s.revenue.toFixed(0)}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "dead" && (
        <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
          {deadStock.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-sm">{tr("px.49cee965", "No dead stock 🎉")}</div>
          ) : (
            deadStock.map((m: any) => (
              <div key={m.id} className="p-3">
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">{m.name}</div>
                    <div className="text-xs text-slate-500">{m.category || tr("px.4ef7d73c", "Uncategorized")}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">{tr("px.de3ee61a", "Stock:")}{" "}{m.stock}</div>
                    <div className="text-xs text-red-600 font-medium">৳{m.tiedCapital.toFixed(0)}{" "}{tr("px.e4928b42", "tied")}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "categories" && (
        <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
          {categories.length === 0 ? <div className="p-6 text-center text-slate-500 text-sm">No category sales in this period</div> : categories.map((c: any) => (
            <div key={c.category} className="p-3 flex justify-between items-center">
              <div>
                <div className="text-sm font-medium text-slate-800">{c.category}</div>
                <div className="text-xs text-slate-500">{c.kind ? `${c.kind} · ` : ""}{c.qty}{" "}{tr("px.91762531", "units")}</div>
              </div>
              <div className="font-bold text-green-600">৳{c.revenue.toFixed(0)}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "margins" && (
        <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
          {margins.length === 0 ? <div className="p-6 text-center text-slate-500 text-sm">No margin data in this period</div> : margins.map((m: any) => (
            <div key={m.medicineId} className="p-3 flex justify-between items-center">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-800 truncate">{m.name}</div>
                <div className="text-xs text-slate-500">{m.quantity}{" "}{tr("px.147f6d85", "sold")}</div>
              </div>
              <div className="text-right">
                <div className={`font-bold text-sm ${m.margin > 30 ? "text-green-600" : m.margin > 15 ? "text-amber-600" : "text-red-600"}`}>
                  {m.margin.toFixed(1)}%
                </div>
                <div className="text-[10px] text-slate-500">৳{m.profit.toFixed(0)}{" "}{tr("px.ecb5ba70", "profit")}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "customers" && (
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(segments).map(([seg, count]: any) => (
            <div key={seg} className="bg-white p-4 rounded-2xl border border-slate-100">
              <div className="text-xs text-slate-500 mb-1">{seg}</div>
              <div className="text-2xl font-bold text-slate-800">{count}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
