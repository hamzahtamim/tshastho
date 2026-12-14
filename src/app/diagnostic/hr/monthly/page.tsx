"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Download, CalendarDays } from "lucide-react";

const CODE: Record<string, [string, string]> = {
  P: ["bg-emerald-500 text-white", "Present"], L: ["bg-amber-400 text-white", "Late"], H: ["bg-orange-400 text-white", "Half"],
  A: ["bg-red-500 text-white", "Absent"], V: ["bg-sky-400 text-white", "Paid leave"], U: ["bg-purple-400 text-white", "Unpaid leave"],
  O: ["bg-slate-300 text-slate-700", "Off"], D: ["bg-violet-300 text-violet-800", "Holiday"],
};
const thisMonth = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);
const n1 = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export default function MonthlyPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [month, setMonth] = useState(thisMonth());
  const [branch, setBranch] = useState("");
  const [branches, setBranches] = useState<any[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState("");
  const [busy, setBusy] = useState(false);
  const J = { credentials: "include" as const };

  const load = useCallback(async () => {
    setBusy(true);
    const r = await fetch(`/api/diagnostic/hr/attendance/monthly?month=${month}${branch ? `&branchId=${branch}` : ""}`, J);
    if (r.ok) setRows((await r.json()).rows);
    setBusy(false);
  }, [month, branch]);
  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => { if (user) fetch("/api/diagnostic/hr/geo", J).then((r) => r.json()).then((b) => Array.isArray(b) && setBranches(b)); }, [user]);

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const tot = rows.reduce((a, r) => ({ p: a.p + r.present, a: a.a + r.absent, l: a.l + r.paidLeave + r.unpaidLeave, ot: a.ot + r.overtimeMin }), { p: 0, a: 0, l: 0, ot: 0 });
  const csv = `/api/diagnostic/hr/attendance/monthly?month=${month}${branch ? `&branchId=${branch}` : ""}&format=csv`;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHead title="Monthly Attendance" sub="Payroll-er hishab ei sheet theke ashe" icon={CalendarDays}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white backdrop-blur hover:bg-white/25"><ArrowLeft size={15} /> Staff HR</Link>
        <a href={csv} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><Download size={14} /> Excel</a>
      </PageHead>
      <div className="flex gap-2">
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={ui.field} />
        {branches.length > 0 && (
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className={ui.field}>
            <option value="">Shob branch</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name || b.id}</option>)}
          </select>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 text-center min-[900px]:grid-cols-4">
        {[["Present", n1(tot.p), "text-emerald-600"], ["Absent", n1(tot.a), "text-red-600"], ["Leave", n1(tot.l), "text-sky-600"], ["OT ghonta", (tot.ot / 60).toFixed(1), "text-blue-600"]].map(([l, v, c]) => (
          <div key={l} className={CARD + " !p-3"}><div className="text-[11px] text-slate-500">{l}</div><div className={"text-xl font-black " + c}>{v}</div></div>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
        {Object.entries(CODE).map(([k, [c, l]]) => <span key={k} className={"rounded px-1.5 py-0.5 " + c}>{k} {l}</span>)}
      </div>
      <div className={CARD + " overflow-x-auto !p-0"}>
        <table className="min-w-full text-xs">
          <thead><tr className="bg-slate-50 text-left">
            {["Staff", "P", "Late", "A", "Leave", "Off", "OT h"].map((h, i) => <th key={h} className={"p-2 font-bold " + (i ? "text-center" : "")}>{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <Fragment key={r.staffId}>
                <tr onClick={() => setOpen(open === r.staffId ? "" : r.staffId)} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50">
                  <td className="whitespace-nowrap p-2 font-bold">{r.name}{!r.isActive && <span className="ml-1 text-[10px] text-slate-400">(inactive)</span>}</td>
                  <td className="p-2 text-center font-bold text-emerald-600">{n1(r.present)}</td>
                  <td className="p-2 text-center text-amber-600">{r.lateCount}</td>
                  <td className="p-2 text-center font-bold text-red-600">{n1(r.absent)}</td>
                  <td className="p-2 text-center text-sky-600">{n1(r.paidLeave + r.unpaidLeave)}</td>
                  <td className="p-2 text-center text-slate-500">{r.off + r.holiday}</td>
                  <td className="p-2 text-center">{(r.overtimeMin / 60).toFixed(1)}</td>
                </tr>
                {open === r.staffId && (
                  <tr className="bg-slate-50/60"><td colSpan={7} className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {r.days.map((c: string, i: number) => (
                        <div key={i} className={"flex h-7 w-7 items-center justify-center rounded text-[10px] font-bold " + (c ? CODE[c][0] : "bg-white text-slate-300 border border-slate-100")}>
                          {c || i + 1}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 text-[11px] text-slate-500">Scheduled {r.scheduledDays} din · kaj {(r.workedMin / 60).toFixed(1)} ghonta{r.offDayWorked ? ` · off day-te kaj ${r.offDayWorked} din` : ""}</div>
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {!busy && rows.length === 0 && <div className="p-6 text-center text-slate-500">No data</div>}
      </div>
    </div>
  );
}
