"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead } from "@/components/diagnostic/dashboard/PageKit";
import { Wallet, ChevronRight } from "lucide-react";

const money = (v: any) => "৳" + Number(v || 0).toLocaleString("en-BD");

export default function MyPayslips() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF"]);
  const [rows, setRows] = useState<any[] | null>(null);
  useEffect(() => { if (user) fetch("/api/diagnostic/hr/payslips", { credentials: "include" }).then((r) => r.json()).then((d) => setRows(Array.isArray(d) ? d : [])); }, [user]);
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <PageHead title="Amar Payslip" sub="Payslips will appear here once payroll is locked" icon={Wallet} />
      {rows?.map((r) => (
        <Link key={r.lineId} href={`/diagnostic/hr/payslip/${r.lineId}`} className="flex items-center justify-between rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] hover:border-blue-200">
          <div><div className="font-bold">{r.month}</div><div className="text-xs text-slate-500">Paid {money(r.paidAmount)}</div></div>
          <div className="flex items-center gap-2"><span className="font-black">{money(r.netPay)}</span><ChevronRight size={16} className="text-slate-400" /></div>
        </Link>
      ))}
      {rows && rows.length === 0 && <div className={ui.card + " text-center text-slate-500"}>No payslips yet</div>}
    </div>
  );
}
