"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Landmark, Wallet, HandCoins, Receipt, Plus } from "lucide-react";

const bd = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const COLOR: Record<string, string> = { DUE: "bg-rose-50 text-rose-700", PARTIAL: "bg-amber-50 text-amber-700", PAID: "bg-emerald-50 text-emerald-700", WAIVED: "bg-slate-100 text-slate-500" };

export default function DoctorRentPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [month, setMonth] = useState(new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7));
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [amt, setAmt] = useState("");
  const [add, setAdd] = useState({ linkId: "", date: "" });

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/doctor-rent?month=${month}`);
    const j = await r.json().catch(() => ({}));
    if (j.success) setData(j);
  }, [month]);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return null;

  const call = async (body: any) => {
    const r = await fetch("/api/diagnostic/doctor-rent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Hoyeche" : j.message || "Hoyni");
    setTimeout(() => setMsg(""), 3000);
    if (r.ok) { setOpen(null); setAmt(""); load(); }
  };

  return (
    <div className="space-y-5">
      <PageHead title="Doctor Rent Ledger" sub="Chamber doctor der mashik / session bhara" icon={Landmark}>
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-800 shadow-lg outline-none" />
      </PageHead>
      {msg && <div className="rounded-2xl bg-teal-50 p-3 text-sm font-semibold text-teal-800">{msg}</div>}
      {data && (
        <Tiles items={[
          { l: "Total rent", v: bd(data.summary.total), ic: Receipt, tone: "blue" },
          { l: "Collected", v: bd(data.summary.paid), ic: Wallet, tone: "green" },
          { l: "Due", v: bd(data.summary.due), ic: HandCoins, tone: "rose" },
        ]} />
      )}

      <div className={CARD + " !p-4"}>
        <div className="mb-2 text-sm font-black text-slate-800">Manual session joro</div>
        <div className="flex flex-col gap-2 min-[900px]:flex-row">
          <select className={ui.field} value={add.linkId} onChange={(e) => setAdd({ ...add, linkId: e.target.value })}>
            <option value="">Doctor</option>{data?.links.map((l: any) => <option key={l.id} value={l.id}>{l.doctor}</option>)}
          </select>
          <input type="date" className={ui.field} value={add.date} onChange={(e) => setAdd({ ...add, date: e.target.value })} />
          <button disabled={!add.linkId || !add.date} onClick={() => call({ action: "addSession", ...add })} className={ui.btn + " inline-flex items-center justify-center gap-1.5"}><Plus size={15} /> Add</button>
        </div>
      </div>

      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {data?.rows.map((r: any) => (
          <div key={r.id} className={CARD + " !p-4"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-black text-slate-900">{r.doctor} <span className="text-xs font-normal text-slate-500">{r.kind === "MONTHLY" ? "Monthly" : `Session ${r.periodKey}`}</span></div>
                <div className="text-xs text-slate-500">Rent {bd(r.amount)} · Paid {bd(r.paid)}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${COLOR[r.status]}`}>{r.status}</span>
                {r.status !== "PAID" && r.status !== "WAIVED" && <button onClick={() => { setOpen(r.id); setAmt(String(r.amount - r.paid)); }} className="rounded-full bg-teal-600 px-3 py-1.5 text-xs font-bold text-white">Receive</button>}
                {r.status === "WAIVED"
                  ? <button onClick={() => call({ action: "unwaive", rentId: r.id })} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold">Un-waive</button>
                  : r.paid === 0 && <button onClick={() => { if (confirm("Waive korben?")) call({ action: "waive", rentId: r.id }); }} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold">Waive</button>}
              </div>
            </div>
            {open === r.id && (
              <div className="mt-2 flex gap-2"><input type="number" className={ui.field} value={amt} onChange={(e) => setAmt(e.target.value)} />
                <button onClick={() => call({ action: "pay", rentId: r.id, amount: Number(amt) })} className="rounded-xl bg-blue-600 px-4 text-sm font-bold text-white">Confirm</button></div>
            )}
            {r.payments.map((p: any) => (
              <div key={p.id} className={`mt-1.5 flex justify-between border-t border-slate-100 pt-1.5 text-xs ${p.voided ? "text-slate-400 line-through" : "text-slate-600"}`}>
                <span>{new Date(p.paidAt).toLocaleDateString("en-GB")} · {p.method} · {bd(p.amount)}</span>
                {!p.voided && <button onClick={() => { const reason = prompt("Void-er karon?"); if (reason) call({ action: "voidPayment", paymentId: p.id, reason }); }} className="font-bold text-rose-500">Void</button>}
              </div>
            ))}
          </div>
        ))}
        {data && data.rows.length === 0 && <div className="col-span-full rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No rent this month</div>}
      </div>
    </div>
  );
}
