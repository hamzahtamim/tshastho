"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Users, CalendarOff, Wallet, AlertTriangle, Cake, Award, TrendingUp } from "lucide-react";

const money = (v: any) => "৳" + Number(v || 0).toLocaleString("en-BD");
const T = [
  ["present", "Present", "text-emerald-600", "bg-emerald-50"], ["late", "Late", "text-amber-600", "bg-amber-50"],
  ["absent", "Absent", "text-red-600", "bg-red-50"], ["leave", "Leave", "text-sky-600", "bg-sky-50"],
  ["off", "Off / Holiday", "text-slate-600", "bg-slate-100"], ["notIn", "Ekhono ashen ni", "text-violet-600", "bg-violet-50"],
] as const;
const PS: Record<string, string> = { DRAFT: "Draft", APPROVED: "Approved", LOCKED: "Locked" };

export default function HrDashboard() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/hr/dashboard", { credentials: "include" })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message || "Hoyni"); setD(j); })
      .catch((e) => setErr(e.message));
  }, [user]);
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  if (err) return <div className="p-8 text-center text-red-600">{err}</div>;
  if (!d) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  const maxBar = Math.max(1, ...d.trend.map((t: any) => t.present + t.absent + t.leave));
  const alertTotal = d.alerts.license + d.alerts.documents + d.alerts.probation;
  const lk = CARD + " !p-4 block hover:border-blue-200";
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="HR Dashboard" sub={<>{d.todayCnt.present + d.todayCnt.late + d.todayCnt.half} / {d.totalStaff} ajke duty-te</>} icon={Users}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>

      <div className="grid grid-cols-3 gap-2">
        {T.map(([k, l, c, bg]) => (
          <div key={k} className={"rounded-3xl p-3 text-center shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] " + bg}><div className={"text-2xl font-black " + c}>{d.todayCnt[k]}</div><div className="text-[11px] font-semibold text-slate-600">{l}</div></div>
        ))}
      </div>

      <div className={CARD}>
        <div className="mb-3 text-sm font-bold">Last 7 din</div>
        <div className="flex h-28 gap-2">
          {d.trend.map((t: any) => (
            <div key={t.date} className="flex h-full flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-1 items-end">
                <div className="flex w-full flex-col-reverse overflow-hidden rounded-md" style={{ height: `${((t.present + t.absent + t.leave) / maxBar) * 100}%`, minHeight: 4 }}>
                  <div className="bg-emerald-500" style={{ flex: t.present }} /><div className="bg-sky-400" style={{ flex: t.leave }} /><div className="bg-red-500" style={{ flex: t.absent }} />
                </div>
              </div>
              <div className="text-[10px] text-slate-500">{t.date.slice(8)}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-3 text-[10px] font-semibold text-slate-500"><span>🟩 Present</span><span>🟦 Leave</span><span>🟥 Absent</span></div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/diagnostic/hr/payroll" className={lk}>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Wallet size={14} /> Payroll baki</div>
          <div className="mt-1 text-xl font-black">{money(d.payroll.due)}</div>
          <div className="text-[11px] text-slate-500">{d.payroll.month}: {d.payroll.status ? PS[d.payroll.status] : "generate hoyni"}</div>
        </Link>
        <Link href="/diagnostic/hr/payroll" className={lk}>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><Wallet size={14} /> Advance / loan baki</div>
          <div className="mt-1 text-xl font-black">{money(d.payroll.advanceOutstanding)}</div>
        </Link>
        <Link href="/diagnostic/hr" className={lk}>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><CalendarOff size={14} /> Pending leave</div>
          <div className={"mt-1 text-xl font-black " + (d.pendingLeaves ? "text-amber-600" : "")}>{d.pendingLeaves}</div>
        </Link>
        <Link href="/diagnostic/hr" className={lk}>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500"><AlertTriangle size={14} /> 30 dine expiry</div>
          <div className={"mt-1 text-xl font-black " + (alertTotal ? "text-red-600" : "")}>{alertTotal}</div>
          <div className="text-[11px] text-slate-500">license {d.alerts.license} · doc {d.alerts.documents} · probation {d.alerts.probation}</div>
        </Link>
      </div>

      <div className={CARD + " space-y-2"}>
        <div className="flex items-center gap-2 text-sm font-bold"><TrendingUp size={16} /> Staff cost vs Revenue ({d.payroll.month})</div>
        <div className="flex justify-between text-sm"><span>Staff cost{d.cost.estimate ? " (estimate)" : ""}</span><b>{money(d.cost.staffCost)}</b></div>
        <div className="flex justify-between text-sm"><span>Collection (revenue)</span><b>{money(d.cost.revenue)}</b></div>
        {d.cost.pct != null ? (
          <>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className={"h-full " + (d.cost.pct > 40 ? "bg-red-500" : d.cost.pct > 30 ? "bg-amber-400" : "bg-emerald-500")} style={{ width: `${Math.min(100, d.cost.pct)}%` }} /></div>
            <div className="text-xs text-slate-500">Revenue-er <b>{d.cost.pct}%</b> staff cost-e jachche</div>
          </>
        ) : <div className="text-xs text-slate-500">No collections this month yet</div>}
      </div>

      <div className={CARD + " space-y-2"}>
        <div className="flex items-center gap-2 text-sm font-bold"><Cake size={16} /> Agami 14 dine</div>
        {d.events.map((e: any, i: number) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">{e.type === "BIRTHDAY" ? <Cake size={14} className="text-pink-500" /> : <Award size={14} className="text-amber-500" />}{e.name} <span className="text-xs text-slate-500">{e.type === "BIRTHDAY" ? "Jonmodin" : `${e.years} bochor purno`}</span></span>
            <span className="text-xs font-semibold text-slate-500">{e.date.slice(5)}</span>
          </div>
        ))}
        {d.events.length === 0 && <div className="text-sm text-slate-400">No birthdays/anniversaries</div>}
      </div>
    </div>
  );
}
