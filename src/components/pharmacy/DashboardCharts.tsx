"use client";

import { useEffect, useState } from "react";
import { useBranch } from "@/context/BranchContext";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, ShoppingBag, Loader2, Calendar, DollarSign } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ChartsProps {
  profileView: string;
  appliedStart: string;
  appliedEnd: string;
}

export default function DashboardCharts({ profileView, appliedStart, appliedEnd }: ChartsProps) {
  const { t: tr } = useLanguage();
  const { activeBranch } = useBranch();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    const abortController = new AbortController();

    const loadData = async () => {
      setLoading(true);
      try {
        let url = `/api/pharmacy/charts?branchId=${activeBranch?.id || 'ALL'}&period=${profileView}`;
        if (profileView === "custom" && appliedStart && appliedEnd) {
          url += `&startDate=${appliedStart}&endDate=${appliedEnd}`;
        }
        
        const res = await fetch(url, { credentials: "include", signal: abortController.signal });
        const d = await res.json();
        if (isCurrent) {
          if (d && !d.error) setData(d);
          else setData(null);
        }
      } catch (e: any) {
        if (e.name !== "AbortError") console.error("Chart load error:", e);
        if (isCurrent) setData(null);
      } finally {
        if (isCurrent) setLoading(false);
      }
    };
    
    loadData();
    return () => { isCurrent = false; abortController.abort(); };
  }, [profileView, appliedStart, appliedEnd, activeBranch?.id]);


  // Fill missing calendar days with 0 so x-axis never skips a date (e.g. 16/12).
  const fillDaily = (rows: any[]) => {
    if (!rows.length) return rows;
    const byDate = new Map(rows.map((r: any) => [String(r.date).slice(0, 10), r]));
    const start = new Date(String(rows[0].date).slice(0, 10) + "T00:00:00Z");
    const end = new Date(String(rows[rows.length - 1].date).slice(0, 10) + "T00:00:00Z");
    const out: any[] = [];
    for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
      const key = d.toISOString().slice(0, 10);
      out.push(byDate.get(key) || { date: key, sales: 0 });
    }
    return out;
  };
  const formatDay = (date: string) => {
    const d = new Date(date);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  const formatTaka = (n: number) => {
    if (!n && n !== 0) return "৳0";
    if (n >= 100000) return "৳" + (n / 100000).toFixed(1) + "L";
    if (n >= 1000) return "৳" + (n / 1000).toFixed(1) + "k";
    return "৳" + n.toFixed(0);
  };

  if (loading) {
    return (
      <div className="p-16 flex flex-col items-center justify-center space-y-3">
        <Loader2 size={32} className="animate-spin text-indigo-500" />
        <p className="text-slate-400 text-sm font-medium animate-pulse">{tr("px.404cc527", "Loading Analytics...")}</p>
      </div>
    );
  }

  if (!data) return <div className="p-8 text-center text-slate-400">{tr("px.b0675e71", "No data available for this period.")}</div>;

  return (
    <div className="space-y-6 p-4">
      {/* Summary Cards Grid - Now synced with parent filter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 text-white rounded-2xl p-4 shadow-lg shadow-slate-900/10">
          <div className="flex items-center gap-1.5 mb-2 opacity-70">
            <DollarSign size={14} /><span className="text-[10px] font-bold uppercase tracking-wider">{tr("px.24345a14", "Today")}</span>
          </div>
          <p className="text-lg font-black">{formatTaka(data.summary?.todaySales || 0)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2 text-indigo-500">
            <Calendar size={14} /><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tr("px.4e68dca8", "This Week")}</span>
          </div>
          <p className="text-lg font-black text-slate-800">{formatTaka(data.summary?.weekSales || 0)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2 text-emerald-500">
            <TrendingUp size={14} /><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tr("px.0f6cc3a8", "This Month")}</span>
          </div>
          <p className="text-lg font-black text-slate-800">{formatTaka(data.summary?.monthSales || 0)}</p>
        </div>
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-1.5 mb-2 text-amber-500">
            <ShoppingBag size={14} /><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tr("px.cded0933", "Orders")}</span>
          </div>
          <p className="text-lg font-black text-slate-800">{data.summary?.totalOrders || 0}</p>
        </div>
      </div>

      {/* Area Chart: Daily Sales */}
      <div className="pt-4 border-t border-slate-100">
        <h3 className="font-bold text-slate-800 text-sm mb-4">{tr("px.9644346d", "Sales Trend")}</h3>
        <div style={{ width: "100%", height: 250 }}>
          <ResponsiveContainer>
            <AreaChart data={fillDaily(data.dailySales || [])} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="date" tickFormatter={formatDay} interval="preserveStartEnd" minTickGap={24} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={(v) => formatTaka(Number(v))} width={52} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v: any) => ["৳" + Number(v).toFixed(0), "Sales"]}
                labelFormatter={(l: any) => new Date(l as string).toDateString()}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
              <Area type="monotone" dataKey="sales" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bar Chart: Top Medicines */}
      <div className="pt-6 border-t border-slate-100">
        <h3 className="font-bold text-slate-800 text-sm mb-4">{tr("px.70f5d66e", "Top Selling Medicines")}</h3>
        {(!data.topMedicines || data.topMedicines.length === 0) ? (
          <div className="h-[200px] flex flex-col items-center justify-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <ShoppingBag size={32} className="text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-400">{tr("px.c099be7f", "No sales data available yet")}</p>
          </div>
        ) : (
          <div style={{ width: "100%", height: 200 }}>
            <ResponsiveContainer>
              <BarChart data={data.topMedicines} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1}/>
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.8}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [v, "Qty Sold"]} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} cursor={{fill: '#f8fafc'}} />
                <Bar dataKey="qty" fill="url(#colorBar)" radius={[6, 0, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
