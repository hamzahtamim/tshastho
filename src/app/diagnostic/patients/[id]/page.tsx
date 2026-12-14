"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { User, Receipt, Banknote, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const COL: Record<string, string> = { ORDER: "bg-blue-500", PAYMENT: "bg-emerald-500", REFUND: "bg-rose-500", REPORT: "bg-teal-500", CANCEL: "bg-slate-400" };
const when = (s: string) => new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function PatientTimeline() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/patients/${id}/timeline`, { credentials: "include" })
      .then((r) => r.json())
      .then((j) => (j.success ? setD(j) : setErr(j.message || "Error")))
      .catch(() => setErr("Load hoyni"));
  }, [user, id]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!d) return <p className="p-6 text-slate-500">Loading...</p>;
  const p = d.patient, s = d.summary;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/diagnostic/patients" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"><ArrowLeft size={14} /> Patients</Link>
      <PageHead title={p.name} icon={User}
        sub={<>{p.patientNo} · {p.age != null ? `${p.age}${p.ageUnit}` : ""} {p.gender || ""} · {p.phone || "no phone"}{p.address && <span className="mt-0.5 block text-xs text-blue-200">{p.address}</span>}</>} />
      <Tiles items={[
        { l: "Order", v: s.orders, ic: Receipt, tone: "blue" },
        { l: "Billed", v: taka(s.billed), ic: Banknote, tone: "violet" },
        { l: "Paid", v: taka(s.paid), ic: CheckCircle2, tone: "green" },
        { l: "Due", v: taka(s.due), ic: AlertCircle, tone: s.due > 0 ? "rose" : "green" },
      ]} />
      <div className={CARD + " space-y-1"}>
        <div className="mb-2 text-sm font-black text-slate-800">History</div>
        {d.events.length === 0 && <div className="text-sm text-slate-500">No history</div>}
        {d.events.map((e: any, i: number) => (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center"><span className={`mt-1 h-2.5 w-2.5 rounded-full ${COL[e.type] || "bg-slate-400"}`} /><span className="w-px flex-1 bg-slate-200" /></div>
            <div className="min-w-0 flex-1 pb-3">
              <div className="flex justify-between gap-2 text-sm">
                <Link href={`/diagnostic/orders/${e.orderId}`} className="font-semibold text-slate-800 hover:text-blue-700">{e.title}</Link>
                {e.amount != null && <span className={e.type === "REFUND" ? "font-bold text-rose-600" : "font-bold text-slate-700"}>{e.type === "REFUND" ? "-" : ""}{taka(e.amount)}</span>}
              </div>
              <div className="truncate text-xs text-slate-500">{e.sub}</div>
              <div className="text-[11px] text-slate-400">{when(e.at)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
