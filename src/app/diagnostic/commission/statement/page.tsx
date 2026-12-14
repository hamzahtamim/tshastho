"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { FileText, Printer } from "lucide-react";

const money = (x: number) => "৳" + (Math.round(x * 100) / 100).toLocaleString("en-IN");
const dt = (x: any) => new Date(x).toLocaleDateString("en-GB");

export default function CommissionStatement() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const today = new Date().toISOString().slice(0, 10);
  const [rid, setRid] = useState("");
  const [from, setFrom] = useState(today.slice(0, 8) + "01");
  const [to, setTo] = useState(today);
  const [refs, setRefs] = useState<any[]>([]);
  const [data, setData] = useState<any>(null);
  const [pay, setPay] = useState<any>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("referrerId");
    if (q) setRid(q);
  }, []);
  useEffect(() => {
    (async () => {
      const r = await fetch(`/api/diagnostic/commission/orders?from=${from}&to=${to}&referrerId=${rid}`);
      const j = await r.json().catch(() => ({}));
      setData(j);
      if (j.referrers) setRefs(j.referrers);
      if (rid) {
        const p = await fetch(`/api/diagnostic/commission?referrerId=${rid}`);
        setPay(await p.json().catch(() => null));
      } else setPay(null);
    })();
  }, [rid, from, to]);

  const rows: any[] = data?.rows || [];
  const t = data?.totals || {};
  const payouts: any[] = (pay?.payouts || []).filter((p: any) => !p.voidedAt && p.paidAt.slice(0, 10) >= from && p.paidAt.slice(0, 10) <= to);

  if (loading || !user) return null;
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="print:hidden">
        <PageHead title="Commission Statement" sub="Referrer-er statement, print korte parben" icon={FileText}>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#0a2a78] shadow-lg"><Printer size={15} /> Print</button>
        </PageHead>
      </div>
      <div className={CARD + " flex flex-wrap gap-2 print:hidden"}>
        <select className={ui.field + " min-[900px]:!w-auto min-[900px]:flex-1"} value={rid} onChange={(e) => setRid(e.target.value)}>
          <option value="">— Referrer —</option>
          {refs.map((r: any) => <option key={r.id} value={r.id}>{r.name} ({r.type})</option>)}
        </select>
        <input type="date" className={ui.field + " !w-auto flex-1"} value={from} onChange={(e) => setFrom(e.target.value)} />
        <input type="date" className={ui.field + " !w-auto flex-1"} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>

      <div className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <div className="mb-4 border-b border-slate-200 pb-3">
          <h1 className="text-lg font-black text-slate-900">Commission Statement</h1>
          <p className="text-sm text-slate-600">
            {pay?.referrer ? `${pay.referrer.name} (${pay.referrer.type})${pay.referrer.phone ? " · " + pay.referrer.phone : ""}` : "Sob referrer"} · {dt(from)} — {dt(to)}
          </p>
        </div>
        <div className="mb-4 grid grid-cols-2 gap-2 text-sm min-[900px]:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Order</div><b>{t.orders ?? 0}</b></div>
          <div className="rounded-2xl bg-slate-50 p-3"><div className="text-xs text-slate-500">Commission</div><b>{money(t.commission || 0)}</b></div>
          <div className="rounded-2xl bg-emerald-50 p-3"><div className="text-xs text-slate-500">Paid</div><b className="text-emerald-700">{money(t.paid || 0)}</b></div>
          <div className="rounded-2xl bg-rose-50 p-3"><div className="text-xs text-slate-500">Due</div><b className="text-rose-600">{money(t.due || 0)}</b></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left text-slate-500"><th className="py-1">Memo</th><th>Date</th><th>Patient</th><th className="text-right">Bill</th><th className="text-right">Comm.</th><th className="text-right">Paid</th><th className="text-right">Due</th></tr>
            </thead>
            <tbody>
              {rows.map((r: any) => (
                <tr key={r.orderId} className="border-b">
                  <td className="py-1.5">#{r.orderNo}</td><td>{r.date}</td><td>{r.patient || "-"}</td>
                  <td className="text-right">{money(r.total)}</td><td className="text-right">{money(r.commission)}</td>
                  <td className="text-right text-emerald-700">{money(r.commissionPaid)}</td>
                  <td className="text-right text-rose-600">{money(r.commissionDue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rid && payouts.length > 0 && (
          <div className="mt-5">
            <h2 className="mb-1 text-sm font-semibold">Payment-er history</h2>
            <table className="w-full text-xs">
              <tbody>
                {payouts.map((p: any) => (
                  <tr key={p.id} className="border-b"><td className="py-1">{dt(p.paidAt)}</td><td>{p.method}</td><td>{p.reference || ""}</td><td className="text-right">{money(p.amount)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
