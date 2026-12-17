"use client";
import PharmacyNav from "@/components/pharmacy/PharmacyNav";

import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import {
  Wallet, TrendingUp, TrendingDown, DollarSign, Receipt,
  ShoppingCart, Package, Clock, ArrowRight, PiggyBank
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function FinancePage() {
  const { t: tr } = useLanguage();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch("/api/pharmacy/finance/overview", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="p-6 text-center text-slate-500">{tr("px.b04ba49f", "Loading...")}</div>;
  if (!data) return <div className="p-6 text-center text-slate-500">{tr("px.d802d232", "No data")}</div>;

  return (
    <div className="p-4 max-w-5xl mx-auto pb-24"><PharmacyNav pendingOrders={0} />
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="text-blue-600" size={24} />
        <h1 className="text-xl font-bold text-slate-800">{tr("px.1b48d3f0", "Finance")}</h1>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl p-5 text-white mb-4 shadow-lg">
        <div className="flex items-center gap-2 mb-1">
          <PiggyBank size={16} />
          <span className="text-xs text-blue-100">{data.balanceLabel || "Net collected balance"}</span>
        </div>
        <div className="text-3xl font-bold mb-3">৳ {Number(data.balance || 0).toFixed(2)}</div><p className="text-xs text-blue-100">Gross collected ৳{Number(data.grossSalesAllTime || 0).toFixed(2)} − platform commission ৳{Number(data.commissionAllTime || 0).toFixed(2)}</p>
        {data.pendingSettlements?.count > 0 && (
          <div className="bg-white/10 rounded-xl p-2 text-xs flex justify-between items-center">
            <span>{tr("px.cf4f34c2", "Pending Settlements (")}{data.pendingSettlements.count})</span>
            <span className="font-bold">৳ {Number(data.pendingSettlements.total).toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* Today's Stats */}
      <h2 className="text-sm font-bold text-slate-600 mb-2 mt-4">{tr("px.24345a14", "Today")}</h2>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white p-3 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
            <TrendingUp size={12} />{" "}{tr("px.d0edfb6e", "Sales")}
          </div>
          <div className="text-lg font-bold text-slate-800">৳ {Number(data.today?.sales || 0).toFixed(0)}</div>
          <div className="text-xs text-slate-500">{data.today?.orderCount + data.today?.posCount}{" "}{tr("px.60858ae3", "transactions")}</div>
        </div>
        <div className="bg-white p-3 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-1 text-xs text-slate-500 mb-1">
            <TrendingDown size={12} />{" "}{tr("px.8d437dbf", "Expenses")}
          </div>
          <div className="text-lg font-bold text-red-600">৳ {Number(data.today?.expenses || 0).toFixed(0)}</div>
          <div className="text-xs text-slate-500">{tr("px.25fdd97d", "Today's spend")}</div>
        </div>
      </div>

      {/* This Month */}
      <h2 className="text-sm font-bold text-slate-600 mb-2">{tr("px.0f6cc3a8", "This Month")}</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-white p-3 rounded-2xl border border-slate-100">
          <div className="text-xs text-slate-500 mb-1">{tr("px.6f9d99c8", "Total Sales")}</div>
          <div className="text-base font-bold text-slate-800">৳ {Number(data.month?.sales || 0).toFixed(0)}</div>
        </div>
        <div className="bg-green-50 p-3 rounded-2xl border border-green-100">
          <div className="text-xs text-green-700 mb-1">Net Profit (after Platform commission 5%)</div>
          <div className="text-base font-bold text-green-700">৳ {Number(data.month?.profit ?? data.month?.posProfit ?? 0).toFixed(0)}</div>
        </div>
        <div className="bg-white p-3 rounded-2xl border border-slate-100">
          <div className="text-xs text-slate-500 mb-1">{tr("px.8d437dbf", "Expenses")}</div>
          <div className="text-base font-bold text-red-600">৳ {Number(data.month?.expenses || 0).toFixed(0)}</div>
        </div>
        <div className="bg-white p-3 rounded-2xl border border-slate-100">
          <div className="text-xs text-slate-500 mb-1">{tr("px.6c4e94f1", "Purchases")}</div>
          <div className="text-base font-bold text-slate-800">৳ {Number(data.month?.purchases || 0).toFixed(0)}</div>
        </div>
      </div>


      {/* Quick Actions */}
      <h2 className="text-sm font-bold text-slate-600 mb-2">{tr("px.c40810f5", "Quick Actions")}</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4">
        <Link href="/pharmacy/finance/expenses"
          className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition flex items-center gap-3">
          <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
            <Receipt className="text-red-600" size={18} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800">{tr("px.8d437dbf", "Expenses")}</div>
            <div className="text-xs text-slate-500">{tr("px.bf58d17e", "Manage")}</div>
          </div>
        </Link>

        <Link href="/pharmacy/finance/ledger"
          className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
            <Wallet className="text-blue-600" size={18} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800">{tr("px.1aa2f31e", "Ledger")}</div>
            <div className="text-xs text-slate-500">{tr("px.f8b99195", "All entries")}</div>
          </div>
        </Link>

        <Link href="/pharmacy/finance/daily-closing"
          className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition flex items-center gap-3">
          <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
            <DollarSign className="text-green-600" size={18} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800">{tr("px.0555bde8", "Daily Close")}</div>
            <div className="text-xs text-slate-500">{tr("px.315b3aec", "Cash count")}</div>
          </div>
        </Link>

        <Link href="/pharmacy/finance/settlements"
          className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
            <PiggyBank className="text-purple-600" size={18} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800">{tr("px.45eaad8b", "Settlement")}</div>
            <div className="text-xs text-slate-500">{tr("px.47e56419", "Withdraw")}</div>
          </div>
        </Link>

        <Link href="/pharmacy/pos/sales"
          className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
            <ShoppingCart className="text-amber-600" size={18} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800">{tr("px.450223da", "POS Sales")}</div>
            <div className="text-xs text-slate-500">{tr("px.69bd4ef9", "View")}</div>
          </div>
        </Link>

        <Link href="/pharmacy/orders"
          className="bg-white p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-50 rounded-xl flex items-center justify-center">
            <Package className="text-teal-600" size={18} />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800">{tr("px.cded0933", "Orders")}</div>
            <div className="text-xs text-slate-500">{tr("px.c3e839df", "Online")}</div>
          </div>
        </Link>
      </div>


      {/* Recent Closings */}
      {data.recentClosings?.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-slate-600 mb-2 mt-4">{tr("px.2f72138e", "Recent Daily Closings")}</h2>
          <div className="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
            {data.recentClosings.map((c: any) => (
              <div key={c.id} className="p-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-slate-800">
                    {new Date(c.closingDate).toLocaleDateString()}
                  </div>
                  <div className="text-xs text-slate-500">
                    {tr("px.75b40fe9", "Sales: ৳")}{Number(c.totalSales + c.totalPosSales).toFixed(0)}{" "}{tr("px.e09cc09d", "• Expected cash: ৳")}{Number(c.expectedCash).toFixed(0)}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    c.status === 'VERIFIED' ? 'bg-green-100 text-green-700' :
                    c.status === 'SUBMITTED' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {c.status}
                  </span>
                  {Number(c.difference) !== 0 && (
                    <div className={`text-xs font-medium mt-0.5 ${
                      Number(c.difference) > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {Number(c.difference) > 0 ? '+' : ''}৳{Number(c.difference).toFixed(0)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
