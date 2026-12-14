"use client";
import { useEffect, useMemo, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Wallet, Printer, Loader2 } from "lucide-react";

const money = (x: number) => "৳" + (Math.round(x * 100) / 100).toLocaleString("en-IN");

export default function CommissionOrderPay() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [refs, setRefs] = useState<any[]>([]);
  const [rid, setRid] = useState("");
  const [rows, setRows] = useState<any[]>([]);
  const [sel, setSel] = useState<Record<string, string>>({});
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const to = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  async function load(id: string) {
    setRid(id); setSel({}); setRows([]);
    const r = await fetch(`/api/diagnostic/commission/orders?status=due&from=2020-01-01&to=${to}&referrerId=${id}`);
    const j = await r.json().catch(() => ({}));
    if (j.referrers) setRefs(j.referrers);
    if (id) setRows(j.rows || []);
  }
  useEffect(() => { load(""); }, []); // eslint-disable-line

  const items = useMemo(
    () =>
      rows
        .flatMap((r: any) =>
          (r.parties || []).filter((p: any) => p.due > 0).map((p: any) => ({ ...p, orderNo: r.orderNo, date: r.date, patient: r.patient, orderDue: r.orderDue, total: r.total })),
        )
        .sort((a: any, b: any) => +new Date(a.date) - +new Date(b.date)),
    [rows],
  );
  const picked = items.filter((i: any) => sel[i.id] !== undefined);
  const total = Math.round(picked.reduce((s: number, i: any) => s + (Number(sel[i.id]) || 0), 0) * 100) / 100;
  const held = picked.filter((i: any) => i.orderDue > 0);
  const bad = picked.some((i: any) => !(Number(sel[i.id]) > 0) || Number(sel[i.id]) > i.due + 0.001);
  const dueAll = Math.round(items.reduce((s: number, i: any) => s + i.due, 0) * 100) / 100;

  function toggle(i: any) {
    setSel((s) => {
      const c = { ...s };
      if (c[i.id] !== undefined) delete c[i.id]; else c[i.id] = String(i.due);
      return c;
    });
  }
  function all() {
    const c: Record<string, string> = {};
    if (picked.length !== items.length) items.forEach((i: any) => (c[i.id] = String(i.due)));
    setSel(c);
  }
  async function pay() {
    if (!rid || !picked.length || bad) return;
    if (held.length && !confirm(`${held.length} order(s) still have an unpaid patient balance. Pay commission anyway?`)) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/commission", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referrerId: rid, amount: total, method,
        reference: reference || undefined, note: note || undefined,
        allowHeld: held.length > 0,
        allocations: picked.map((i: any) => ({ commissionId: i.id, amount: Number(sel[i.id]) })),
      }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setMsg("✅ Payment recorded: " + money(total));
    setReference(""); setNote(""); load(rid);
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHead title="Order-wise Commission Pay" sub="Tick the orders whose commission you want to pay, then enter the amount" icon={Wallet} />

      <div className={CARD}>
        <select className={ui.field} value={rid} onChange={(e) => load(e.target.value)}>
          <option value="">— Referrer (doctor/agent) bachai koro —</option>
          {refs.map((r: any) => <option key={r.id} value={r.id}>{r.name} ({r.type})</option>)}
        </select>
        {rid && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <span>Mot baki: <b className="text-rose-600">{money(dueAll)}</b> · {items.length} ta order</span>
            <a className="inline-flex items-center gap-1.5 rounded-full border border-teal-500 px-4 py-1.5 font-semibold text-teal-700" href={`/diagnostic/commission/statement?referrerId=${rid}`}><Printer size={14} /> Print statement</a>
          </div>
        )}
      </div>

      {rid && (
        <div className={CARD + " space-y-2"}>
          <button onClick={all} className="rounded-full bg-slate-100 px-4 py-1.5 text-sm font-semibold">
            {picked.length === items.length && items.length ? "Sob uncheck" : "Sob select (purono age)"}
          </button>
          {items.length === 0 && <p className="py-4 text-center text-sm text-slate-500">No pending commission 🎉</p>}
          {items.map((i: any) => (
            <div key={i.id} className={"flex flex-wrap items-center gap-2 rounded-2xl border p-3 text-sm " + (sel[i.id] !== undefined ? "border-teal-500 bg-teal-50" : "border-slate-200")}>
              <input type="checkbox" checked={sel[i.id] !== undefined} onChange={() => toggle(i)} className="h-5 w-5" />
              <div className="min-w-0 flex-1 basis-[140px]">
                <div className="font-semibold">#{i.orderNo} · {i.patient || "-"}</div>
                <div className="text-xs text-slate-500">
                  {new Date(i.date).toLocaleDateString("en-GB")} · Bill {money(i.total)} · {i.role}
                  {i.orderDue > 0 && <span className="ml-1 rounded bg-amber-100 px-1 text-amber-700">patient baki {money(i.orderDue)}</span>}
                </div>
              </div>
              <div className="text-right text-xs text-slate-500">Due<br /><b className="text-sm text-rose-600">{money(i.due)}</b></div>
              {sel[i.id] !== undefined && (
                <input type="number" inputMode="decimal" className="w-24 rounded-lg border bg-white px-2 py-1 text-right" value={sel[i.id]} onChange={(e) => setSel((s) => ({ ...s, [i.id]: e.target.value }))} />
              )}
            </div>
          ))}
        </div>
      )}

      {rid && picked.length > 0 && (
        <div className={CARD + " space-y-3"}>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600">{picked.length} ta order select</span>
            <span className="text-xl font-bold text-teal-700">{money(total)}</span>
          </div>
          {held.length > 0 && <div className="rounded-xl bg-amber-50 p-2 text-xs text-amber-800">⚠ {held.length} ta order-e patient ekhono taka dayni.</div>}
          {bad && <div className="rounded-xl bg-rose-50 p-2 text-xs text-rose-700">No amount can be 0 or exceed the due.</div>}
          <div className="grid gap-2 min-[900px]:grid-cols-3">
            <select className={ui.field} value={method} onChange={(e) => setMethod(e.target.value)}>
              {["CASH", "BKASH", "NAGAD", "ROCKET", "BANK", "CHEQUE", "OTHER"].map((m) => <option key={m}>{m}</option>)}
            </select>
            <input className={ui.field} placeholder="Reference / TrxID" value={reference} onChange={(e) => setReference(e.target.value)} />
            <input className={ui.field} placeholder="Note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <button disabled={busy || bad} onClick={pay} className="w-full rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] py-3 font-black text-white shadow-lg shadow-blue-500/25 disabled:opacity-50">
            {busy ? "Wait..." : `Pay ${money(total)}`}
          </button>
        </div>
      )}
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}
    </div>
  );
}
