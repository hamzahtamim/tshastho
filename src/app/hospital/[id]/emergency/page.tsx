"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import NewCaseForm, { TRIAGE } from "./NewCaseForm";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const LABEL: Record<string, string> = {
  WAITING: "Waiting", IN_TREATMENT: "In treatment", ADMITTED: "Admitted",
  DISCHARGED: "Discharged", REFERRED: "Referred", DECEASED: "Deceased",
};
const mins = (a: string) => Math.max(0, Math.floor((Date.now() - new Date(a).getTime()) / 60000));
const ago = (a: string) => { const m = mins(a); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`; };

export default function EmergencyPage() {
  const { id } = useParams<{ id: string }>();
  const [cases, setCases] = useState<any[]>([]);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [tab, setTab] = useState<"active" | "closed">("active");
  const [branch, setBranch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (tab === "closed") p.set("status", "closed");
      if (branch) p.set("branch", branch);
      const res = await fetch(`/api/hospitals/${id}/emergency?${p.toString()}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) setError(d.error || d.message || "Could not load");
      else { setError(""); setCases(d.cases || []); }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }, [id, tab, branch]);

  useEffect(() => {
    setLoading(true);
    load();
    if (tab !== "active") return;
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load, tab]);

  useEffect(() => {
    fetch(`/api/hospitals/${id}/branches`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setBranches((d.branches || []).map((b: any) => ({ id: b.id, name: b.name }))))
      .catch(() => {});
  }, [id]);

  async function act(caseId: string, action: string, triage?: string) {
    if (action === "DECEASED" && !window.confirm("Record this patient as deceased?")) return;
    setBusyId(caseId);
    try {
      const res = await fetch(`/api/hospitals/${id}/emergency/${caseId}`, {
        method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, triage }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error || d.message || "Update failed");
      await load();
    } catch {
      setError("Network error");
    } finally {
      setBusyId("");
    }
  }

  const btn = "rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-50";

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Emergency</h1>
        <button onClick={() => setShowForm((v) => !v)} className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-semibold text-white">
          {showForm ? "Close" : "+ New patient"}
        </button>
      </div>
      {showForm && branches.length > 0 && (
        <NewCaseForm hospitalId={id} branches={branches} onCreated={() => { setShowForm(false); load(); }} />
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {(["active", "closed"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold ${tab === t ? "bg-blue-600 text-white" : "bg-white text-slate-700"}`}>
            {t === "active" ? "Live board" : "Closed"}
          </button>
        ))}
        {branches.length > 1 && (
          <select className={input} value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">All branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        )}
      </div>
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {!loading && cases.length === 0 && <p className="mt-6 text-sm text-slate-500">No cases.</p>}
      <div className="mt-4 space-y-3">
        {cases.map((c) => {
          const t = TRIAGE.find((x) => x.k === c.triage);
          const v = c.vitals || {};
          return (
            <div key={c.id} className={`${card} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${t?.cls}`}>{c.triage}</span>
                    <span className="text-xs font-semibold text-slate-500">{c.caseNo}</span>
                <Link href={`/hospital/${id}/emergency/${c.id}/print`} className="text-xs font-semibold text-blue-700 underline">Print slip</Link>
                  </div>
                  <p className="mt-1 text-base font-bold text-slate-900">
                    {c.patientName}{c.age != null ? `, ${c.age}` : ""}{c.gender ? ` · ${c.gender[0]}` : ""}
                  </p>
                  <p className="text-sm text-slate-700">{c.complaint}</p>
                  {(v.bp || v.pulse || v.temp || v.spo2) && (
                    <p className="mt-1 text-xs text-slate-500">
                      {v.bp ? `BP ${v.bp} ` : ""}{v.pulse ? `· HR ${v.pulse} ` : ""}{v.temp ? `· T ${v.temp} ` : ""}{v.spo2 ? `· SpO2 ${v.spo2}%` : ""}
                    </p>
                  )}
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold text-slate-700">{LABEL[c.status]}</p>
                  {tab === "active" && <p className="text-slate-500">waiting {ago(c.arrivedAt)}</p>}
                </div>
              </div>
              {tab === "active" && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {c.status === "WAITING" && (
                    <button disabled={busyId === c.id} onClick={() => act(c.id, "START")} className={`${btn} bg-blue-600 text-white`}>Start treatment</button>
                  )}
                  {c.status === "IN_TREATMENT" && (
                    <>
                      <button disabled={busyId === c.id} onClick={() => act(c.id, "ADMIT")} className={`${btn} bg-indigo-600 text-white`}>Admit</button>
                      <button disabled={busyId === c.id} onClick={() => act(c.id, "DISCHARGE")} className={`${btn} bg-emerald-600 text-white`}>Discharge</button>
                      <button disabled={busyId === c.id} onClick={() => act(c.id, "REFER")} className={`${btn} bg-amber-500 text-white`}>Refer</button>
                      <button disabled={busyId === c.id} onClick={() => act(c.id, "DECEASED")} className={`${btn} bg-slate-700 text-white`}>Deceased</button>
                    </>
                  )}
                  <select className={`${input} !py-1.5 text-xs`} value={c.triage} disabled={busyId === c.id} onChange={(e) => act(c.id, "TRIAGE", e.target.value)}>
                    {TRIAGE.map((x) => <option key={x.k} value={x.k}>{x.k}</option>)}
                  </select>
                </div>
              )}
              {c.status === "ADMITTED" && (
                <Link href={`/hospital/${id}/beds`} className="mt-2 inline-block text-xs font-semibold text-blue-700">Assign a bed →</Link>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
