"use client";

import { useEffect, useState } from "react";
import { card, input, post } from "./InsForms";

export default function ClaimForm({ hospitalId, insurers, onCreated }: { hospitalId: string; insurers: any[]; onCreated: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [inv, setInv] = useState<any>(null);
  const [insurerId, setIns] = useState(insurers[0]?.id || "");
  const [policies, setPolicies] = useState<any[]>([]);
  const [policyId, setPolicy] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    if (!q.trim()) return;
    try {
      const res = await fetch(`/api/hospitals/${hospitalId}/invoices?q=${encodeURIComponent(q.trim())}`, { credentials: "include" });
      const d = await res.json();
      setResults((d.invoices || []).filter((i: any) => i.status !== "VOID" && Number(i.total) - Number(i.paidAmount) > 0));
    } catch {
      setError("Network error");
    }
  }

  useEffect(() => {
    setPolicy("");
    if (!insurerId) { setPolicies([]); return; }
    fetch(`/api/hospitals/${hospitalId}/insurance-policies?insurerId=${insurerId}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setPolicies((d.policies || []).filter((p: any) => p.isActive)))
      .catch(() => setPolicies([]));
  }, [hospitalId, insurerId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!inv) { setError("Choose an invoice"); return; }
    setBusy(true);
    const err = await post(`/api/hospitals/${hospitalId}/claims`, {
      invoiceId: inv.id, insurerId, policyId: policyId || undefined, claimAmount: amount ? Number(amount) : undefined,
    });
    setBusy(false);
    setError(err);
    if (!err) { setInv(null); setResults([]); setQ(""); setAmount(""); setPolicy(""); onCreated(); }
  }

  const due = inv ? Number(inv.total) - Number(inv.paidAmount) : 0;

  return (
    <form onSubmit={submit} className={`${card} mt-4 space-y-2 p-4`}>
      <h2 className="text-base font-bold text-slate-900">New claim</h2>
      <div className="flex gap-2">
        <input className={`${input} flex-1`} placeholder="Search invoice no." value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" onClick={search} className="rounded-2xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white">Find</button>
      </div>
      {!inv && results.map((i) => (
        <button type="button" key={i.id} onClick={() => setInv(i)}
          className="flex w-full items-center justify-between rounded-2xl border border-blue-100 bg-white px-3 py-2 text-left text-sm text-slate-900">
          <span>{i.invoiceNo} · {i.patientName}</span>
          <span className="font-bold">due ৳{(Number(i.total) - Number(i.paidAmount)).toFixed(0)}</span>
        </button>
      ))}
      {inv && (
        <div className="flex items-center justify-between rounded-2xl bg-blue-50 px-3 py-2 text-sm text-slate-900">
          <span>{inv.invoiceNo} · {inv.patientName} · due ৳{due.toFixed(0)}</span>
          <button type="button" onClick={() => setInv(null)} className="text-xs font-bold text-blue-700">Change</button>
        </div>
      )}
      {insurers.length === 0 && <p className="text-sm font-semibold text-amber-700">Add a company first.</p>}
      <select className={`${input} w-full`} value={insurerId} onChange={(e) => setIns(e.target.value)} required>
        <option value="">Choose company</option>
        {insurers.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
      <select className={`${input} w-full`} value={policyId} onChange={(e) => setPolicy(e.target.value)}>
        <option value="">Policy (optional)</option>
        {policies.map((p) => <option key={p.id} value={p.id}>{p.policyNo} · {p.patientName} · {p.coveragePercent}%</option>)}
      </select>
      <input className={`${input} w-full`} type="number" min={0} step="0.01" placeholder="Claim amount (blank = policy coverage %)" value={amount} onChange={(e) => setAmount(e.target.value)} />
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={busy || !inv || !insurerId} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Submit claim"}
      </button>
    </form>
  );
}
