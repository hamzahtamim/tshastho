"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type Branch = { id: string; name: string; city: string | null };
type Row = { description: string; qty: string; unitPrice: string };

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const money = (n: number) => "৳" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });

export default function NewInvoicePage() {
  const id = useParams().id as string;
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]); const [catalogue,setCatalogue]=useState<string[]>([]);
  const [branch, setBranch] = useState("");
  const [appt, setAppt] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [rows, setRows] = useState<Row[]>([{ description: "", qty: "1", unitPrice: "" }]);
  const [discount, setDiscount] = useState("");
  const [notes, setNotes] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [payRef, setPayRef] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setBranch(q.get("branch") || "");
    setAppt(q.get("appt") || "");
    setName(q.get("name") || "");
    const desc = q.get("desc");
    const fee = q.get("fee");
    if (desc) setRows([{ description: desc, qty: "1", unitPrice: fee && Number(fee) > 0 ? fee : "" }]);
    fetch(`/api/hospitals/${id}/invoices?page=1`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const list: Branch[] = d.branches || [];
        setBranches(list);
        setBranch((cur) => (cur && list.some((b) => b.id === cur) ? cur : list[0]?.id || ""));
      })
      .catch(() => {});
  }, [id]);
  useEffect(()=>{ if(!branch) return; fetch(`/api/hospitals/${id}/branches/${branch}/services`,{credentials:"include"}).then(r=>r.json()).then(d=>setCatalogue((d.services||d.items||[]).map((s:any)=>s.name).filter(Boolean))).catch(()=>{}); },[id,branch]);

  const sub = rows.reduce((s, r) => s + (Number(r.unitPrice) || 0) * (Number(r.qty) || 0), 0);
  const disc = Number(discount) || 0;
  const total = Math.max(0, sub - disc);

  function setRow(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  }

  async function submit() {
    setError("");
    const items = rows
      .filter((r) => r.description.trim())
      .map((r) => ({ description: r.description.trim(), qty: Number(r.qty) || 1, unitPrice: Number(r.unitPrice) || 0 }));
    if (name.trim().length < 2) return setError("Enter the patient name");
    if (items.length === 0) return setError("Add at least one item");
    if (disc > sub) return setError("Discount is more than subtotal");
    const pay = Number(payAmount) || 0;
    if (pay > total) return setError("Payment is more than total");
    setBusy(true);
    try {
      const res = await fetch(`/api/hospitals/${id}/invoices`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          branchId: branch,
          hospitalAppointmentId: appt || undefined,
          patientName: name,
          patientPhone: phone || undefined,
          items,
          discount: disc,
          notes: notes || undefined,
          payment: pay > 0 ? { amount: pay, method: payMethod, reference: payRef || undefined } : undefined,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.message || d.error || "Could not create invoice");
      else router.push(`/hospital/${id}/billing/${d.invoice.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 pb-20">
      <Link href={`/hospital/${id}/billing`} className="text-sm font-semibold text-blue-700">
        ← Billing
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">New invoice</h1>

      <div className={`${card} mt-4 grid gap-2 p-4 sm:grid-cols-2`}>
        <label className="text-xs font-bold text-slate-600 sm:col-span-2">Branch<select value={branch} onChange={(e) => setBranch(e.target.value)} className={`${input} sm:col-span-2`}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.city ? `, ${b.city}` : ""}
            </option>
          ))}
        </select></label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Patient name" aria-label="Patient name" className={input} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" aria-label="Patient phone" className={input} />
      </div>

      <div className={`${card} mt-3 p-4`}>
        <h2 className="font-semibold text-slate-900">Items</h2><datalist id="hosp-services">{catalogue.map(s=><option key={s} value={s}/>)}</datalist>
        <div className="mt-2 space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-[1fr_64px_96px_32px] gap-2">
              <input value={r.description} onChange={(e) => setRow(i, { description: e.target.value })} placeholder="Service / item" aria-label="Service or item" list="hosp-services" className={input} />
              <input value={r.qty} inputMode="numeric" onChange={(e) => setRow(i, { qty: e.target.value })} className={input} />
              <input value={r.unitPrice} inputMode="decimal" onChange={(e) => setRow(i, { unitPrice: e.target.value })} placeholder="Price" aria-label="Unit price BDT" className={input} />
              <button onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((_, k) => k !== i) : rs))} className="text-lg text-slate-400">
                ×
              </button>
            </div>
          ))}
        </div>
        <button onClick={() => setRows((rs) => [...rs, { description: "", qty: "1", unitPrice: "" }])} className="mt-2 text-sm font-semibold text-blue-700">
          + Add item
        </button>
      </div>

      <div className={`${card} mt-3 space-y-2 p-4 text-sm`}>
        <div className="flex justify-between text-slate-700">
          <span>Subtotal</span>
          <span>{money(sub)}</span>
        </div>
        <div className="flex items-center justify-between gap-3 text-slate-700">
          <span>Discount (BDT amount)</span>
          <input value={discount} inputMode="decimal" onChange={(e) => setDiscount(e.target.value)} placeholder="0" className={`${input} !w-32 text-right`} />
        </div>
        <div className="flex justify-between border-t border-blue-100 pt-2 text-base font-bold text-slate-900">
          <span>Total</span>
          <span>{money(total)}</span>
        </div>
      </div>

      <div className={`${card} mt-3 grid gap-2 p-4 sm:grid-cols-3`}>
        <p className="font-semibold text-slate-900 sm:col-span-3">Payment now (optional)</p>
        <input value={payAmount} inputMode="decimal" onChange={(e) => setPayAmount(e.target.value)} placeholder="Amount received" aria-label="Amount received BDT" className={input} />
        <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={input}>
          {["CASH", "BKASH", "NAGAD", "CARD", "BANK", "OTHER"].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="Trx / reference" aria-label="Payment reference" className={input} />
      </div>

      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" aria-label="Notes" rows={2} className={`${input} mt-3`} />

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      <Link href={`/hospital/${id}/billing`} className="mt-4 block rounded-2xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700">Cancel</Link>
      <button disabled={busy || !branch || name.trim().length<2 || rows.every(r=>!r.description.trim() || !(Number(r.unitPrice)>0)) || disc>sub || (Number(payAmount)||0)>total} onClick={submit} className="mt-4 w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Create invoice"}
      </button>
    </main>
  );
}
