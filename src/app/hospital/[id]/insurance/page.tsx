"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AddInsurerForm, AddPolicyForm, card, input } from "./InsForms";
import ClaimForm from "./ClaimForm";

const CHIP: Record<string, string> = {
  SUBMITTED: "bg-amber-100 text-amber-700", APPROVED: "bg-blue-100 text-blue-700",
  REJECTED: "bg-red-100 text-red-700", SETTLED: "bg-emerald-100 text-emerald-700",
};
const btn = "rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-50";
const METHODS = ["BANK", "CASH", "BKASH", "NAGAD", "CARD", "OTHER"];

export default function InsurancePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<"claims" | "companies" | "policies">("claims");
  const [claims, setClaims] = useState<any[]>([]);
  const [insurers, setInsurers] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [loading,setLoading]=useState(true);

  const load = useCallback(async () => {
    try {
      const get = (u: string) => fetch(`/api/hospitals/${id}/${u}`, { credentials: "include" }).then((r) => r.json());
      const [c, i, p] = await Promise.all([
        get(`claims${status ? `?status=${status}` : ""}`),
        get("insurers?all=1"),
        get(`insurance-policies${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`),
      ]);
      setError(c.error || i.error || p.error || "");
      setClaims(c.claims || []);
      setInsurers(i.insurers || []);
      setCanManage(!!(c.canManage || i.canManage));
      setPolicies(p.policies || []);
    } catch {
      setError("Network error");
    } finally { setLoading(false); }
  }, [id, status, q]);

  useEffect(() => { load(); }, [load]);

  async function patch(url: string, body: any, key: string) {
    setBusy(key);
    try {
      const res = await fetch(`/api/hospitals/${id}/${url}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json();
      setError(res.ok ? "" : d.error || d.message || "Failed");
      await load();
    } catch {
      setError("Network error");
    } finally {
      setBusy("");
    }
  }

  function claimAct(c: any, action: string) {
    const body: any = { action };
    if (action === "APPROVE") {
      const a = window.prompt("Approved amount (BDT)", String(c.claimAmount));
      if (a === null) return;
      if (a.trim() && !isNaN(Number(a))) body.approvedAmount = Number(a);
    } else if (action === "REJECT") {
      const n = window.prompt("Reason for rejection (optional)");
      if (n === null) return;
      if (n.trim()) body.notes = n.trim();
    } else {
      const m = (window.prompt(`Payment method received from company (${METHODS.join("/")})`, "BANK") || "").toUpperCase();
      if (!m) return;
      if (!METHODS.includes(m)) { setError("Invalid method"); return; }
      const ref = window.prompt("Reference / cheque no. (optional)");
      body.method = m;
      if (ref && ref.trim()) body.reference = ref.trim();
    }
    patch(`claims/${c.id}`, body, c.id);
  }

  const tabs = [["claims", "Claims"], ["companies", "Companies"], ["policies", "Policies"]] as const;
  const canAdd = true;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Insurance &amp; Corporate</h1>
        {canAdd && (
          <button onClick={() => setShow((v) => !v)} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
            {show ? "Close" : tab === "claims" ? "+ New claim" : tab === "companies" ? "+ Company" : "+ Policy"}
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); setShow(false); }}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "bg-white text-slate-700"}`}>{l}</button>
        ))}
      </div>
      {show && tab === "claims" && <ClaimForm hospitalId={id} insurers={insurers.filter((i) => i.isActive)} onCreated={() => { setShow(false); load(); }} />}
      {show && tab === "companies" && <AddInsurerForm hospitalId={id} onCreated={() => { setShow(false); load(); }} />}
      {show && tab === "policies" && <AddPolicyForm hospitalId={id} insurers={insurers.filter((i) => i.isActive)} onCreated={() => { setShow(false); load(); }} />}
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}

      {tab === "claims" && (
        <div className="mt-4 space-y-3">
          <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.keys(CHIP).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {claims.length === 0 && <p className="text-sm text-slate-500">No claims.</p>}
          {claims.map((c) => {
            const patientPays = c.invoice ? c.invoice.total - (c.approvedAmount ?? c.claimAmount) : null;
            return (
              <div key={c.id} className={`${card} p-4`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">{c.claimNo} · {c.insurer?.name}</p>
                    <p className="text-base font-bold text-slate-900">{c.invoice?.patientName || "—"} <span className="text-xs font-semibold text-slate-500">{c.invoice?.invoiceNo}</span></p>
                    <p className="text-sm text-slate-700">
                      Claim ৳{c.claimAmount.toFixed(0)}{c.approvedAmount != null ? ` · Approved ৳${c.approvedAmount.toFixed(0)}` : ""}
                      {patientPays != null ? ` · Patient pays ৳${Math.max(patientPays, 0).toFixed(0)}` : ""}
                    </p>
                    {c.notes && <p className="text-xs text-slate-500">{c.notes}</p>}
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CHIP[c.status]}`}>{c.status}</span>
                </div>
                {canManage && (c.status === "SUBMITTED" || c.status === "APPROVED") && (
                  <div className="mt-3 flex gap-2">
                    {c.status === "SUBMITTED" && <button disabled={busy === c.id} onClick={() => claimAct(c, "APPROVE")} className={`${btn} bg-blue-600 text-white`}>Approve</button>}
                    {c.status === "APPROVED" && <button disabled={busy === c.id} onClick={() => claimAct(c, "SETTLE")} className={`${btn} bg-emerald-600 text-white`}>Settle (received)</button>}
                    <button disabled={busy === c.id} onClick={() => claimAct(c, "REJECT")} className={`${btn} bg-slate-200 text-slate-700`}>Reject</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "companies" && (
        <div className="mt-4 space-y-3">
          {loading && <div className={`${card} animate-pulse p-6 text-sm text-slate-500`}>Loading companies…</div>}{!loading && insurers.length === 0 && <div className={`${card} p-6 text-center`}><p className="text-sm text-slate-600">No insurance / corporate companies yet. Add the first company to create policies and claims.</p>{<button onClick={()=>setShow(true)} className="mt-3 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">+ Add company</button>}</div>}
          {insurers.map((i) => (
            <div key={i.id} className={`${card} p-4 ${i.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-base font-bold text-slate-900">{i.name} <span className="text-xs font-semibold text-slate-500">· {i.type}</span></p>
                  <p className="text-sm text-slate-700">{[i.contactName, i.phone, i.email].filter(Boolean).join(" · ") || "No contact"}</p>
                  <p className="text-xs text-slate-500">{i._count?.policies ?? 0} policies · {i._count?.claims ?? 0} claims</p>
                </div>
                {canManage && (
                  <button disabled={busy === i.id} onClick={() => patch(`insurers/${i.id}`, { isActive: !i.isActive }, i.id)} className={`${btn} bg-slate-200 text-slate-700`}>
                    {i.isActive ? "Deactivate" : "Activate"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "policies" && (
        <div className="mt-4 space-y-3">
          <input className={`${input} w-full`} placeholder="Search name, policy no or phone" value={q} onChange={(e) => setQ(e.target.value)} />
          {policies.length === 0 && <p className="text-sm text-slate-500">No policies.</p>}
          {policies.map((p) => (
            <div key={p.id} className={`${card} p-4 ${p.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-base font-bold text-slate-900">{p.patientName}</p>
                  <p className="text-sm text-slate-700">{p.insurer?.name} · {p.policyNo} · {p.coveragePercent}%</p>
                  <p className="text-xs text-slate-500">{p.validTill ? `Valid till ${String(p.validTill).slice(0, 10)}` : "No expiry"}{p.patientPhone ? ` · ${p.patientPhone}` : ""}</p>
                </div>
                <button disabled={busy === p.id} onClick={() => patch(`insurance-policies/${p.id}`, { isActive: !p.isActive }, p.id)} className={`${btn} bg-slate-200 text-slate-700`}>
                  {p.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
