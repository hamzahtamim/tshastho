"use client";
import { use, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageHead, Tiles } from "@/components/diagnostic/dashboard/PageKit";
import { FileText, Printer, Users, Stethoscope, Banknote, Clock } from "lucide-react";

const bd = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");

export default function DoctorStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [month, setMonth] = useState(new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7));
  const [d, setD] = useState<any>(null);
  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/doctors/${id}/statement?month=${month}`).then((r) => r.json()).then((j) => j.success && setD(j)).catch(() => {});
  }, [user, id, month]);
  if (loading || !user) return null;
  const t = d?.totals;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="print:hidden">
        <PageHead title="Doctor Statement" sub="Mashik statement, print korte parben" icon={FileText}>
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-full border border-white/40 bg-white/15 px-4 py-2 text-sm font-semibold text-white backdrop-blur [color-scheme:dark]" />
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#0a2a78] shadow-lg"><Printer size={15} /> Print</button>
        </PageHead>
      </div>
      {d && (
        <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <div>
            <div className="text-lg font-black text-slate-900">{d.doctor.name}</div>
            <div className="text-sm text-slate-500">{[d.doctor.degrees, d.doctor.specialty].filter(Boolean).join(" · ")} {d.doctor.room ? `· Room ${d.doctor.room}` : ""}</div>
            <div className="text-sm text-slate-500">Month: {d.month}</div>
          </div>
          <div className="print:hidden">
            <Tiles items={[
              { l: "Sessions", v: t.sessions, ic: Stethoscope, tone: "blue" },
              { l: "Patients", v: t.patients, ic: Users, tone: "violet" },
              { l: "Fee collected (doctor-er)", v: bd(t.collected), ic: Banknote, tone: "green" },
              { l: "Fee pending", v: bd(t.pending), ic: Clock, tone: "amber" },
            ]} />
          </div>
          <div className="hidden grid-cols-4 gap-2 text-center print:grid">
            {[["Sessions", t.sessions], ["Patients", t.patients], ["Fee collected (doctor-er)", bd(t.collected)], ["Fee pending", bd(t.pending)]].map(([l, v]: any) => (
              <div key={l} className="rounded-xl bg-slate-50 p-2"><div className="text-[11px] text-slate-500">{l}</div><div className="font-bold text-blue-700">{v}</div></div>
            ))}
          </div>
          <div className="text-xs text-slate-500">No-show: {t.noShow} · Cancelled: {t.cancelled} · (Visit fee doctor-er nijer, center-er income noy)</div>
          <table className="w-full text-sm">
            <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-1">Date</th><th>Patients</th><th>Collected</th><th>Pending</th></tr></thead>
            <tbody>{d.days.map((x: any) => <tr key={x.date} className="border-b"><td className="py-1.5">{x.date}</td><td>{x.patients}</td><td>{bd(x.collected)}</td><td>{bd(x.pending)}</td></tr>)}</tbody>
          </table>
          <div>
            <div className="mb-1 font-semibold">Chamber rent ({d.doctor.rentType === "FREE" ? "Free" : d.doctor.rentType === "MONTHLY" ? "Monthly" : "Per session"})</div>
            {d.rent.rows.map((r: any) => <div key={r.periodKey + r.kind} className="flex justify-between border-b py-1 text-sm"><span>{r.kind === "MONTHLY" ? "Monthly" : r.periodKey}</span><span>{bd(r.paid)} / {bd(r.amount)} · {r.status}</span></div>)}
            <div className="mt-2 flex justify-between font-semibold"><span>Rent due</span><span>{bd(Math.max(0, d.rent.total - d.rent.paid))}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
