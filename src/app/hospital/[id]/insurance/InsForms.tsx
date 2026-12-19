"use client";

import { useState } from "react";

export const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
export const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

export async function post(url: string, body: any): Promise<string> {
  try {
    const res = await fetch(url, {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await res.json();
    return res.ok ? "" : d.error || d.message || "Failed";
  } catch {
    return "Network error";
  }
}

export function AddInsurerForm({ hospitalId, onCreated }: { hospitalId: string; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("INSURANCE");
  const [contactName, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await post(`/api/hospitals/${hospitalId}/insurers`, {
      name, type, contactName: contactName || undefined, phone: phone || undefined, email: email || undefined,
    });
    setBusy(false);
    setError(err);
    if (!err) { setName(""); setContact(""); setPhone(""); setEmail(""); onCreated(); }
  }

  return (
    <form onSubmit={submit} className={`${card} mt-4 space-y-2 p-4`}>
      <h2 className="text-base font-bold text-slate-900">Add insurance / corporate company</h2>
      <div className="grid grid-cols-2 gap-2">
        <input className={`${input} col-span-2`} placeholder="Company name *" value={name} onChange={(e) => setName(e.target.value)} required />
        <select className={input} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="INSURANCE">Insurance</option><option value="CORPORATE">Corporate</option>
        </select>
        <input className={input} placeholder="Contact person" value={contactName} onChange={(e) => setContact(e.target.value)} />
        <input className={input} placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className={input} placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={busy || name.trim().length<2} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Add company"}
      </button>
    </form>
  );
}

export function AddPolicyForm({ hospitalId, insurers, onCreated }: { hospitalId: string; insurers: any[]; onCreated: () => void }) {
  const [insurerId, setIns] = useState(insurers[0]?.id || "");
  const [patientName, setName] = useState("");
  const [patientPhone, setPhone] = useState("");
  const [policyNo, setNo] = useState("");
  const [coveragePercent, setCov] = useState("100");
  const [validTill, setValid] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await post(`/api/hospitals/${hospitalId}/insurance-policies`, {
      insurerId, patientName, patientPhone: patientPhone || undefined, policyNo,
      coveragePercent: Number(coveragePercent) || 100, validTill: validTill || undefined,
    });
    setBusy(false);
    setError(err);
    if (!err) { setName(""); setPhone(""); setNo(""); setValid(""); onCreated(); }
  }

  return (
    <form onSubmit={submit} className={`${card} mt-4 space-y-2 p-4`}>
      <h2 className="text-base font-bold text-slate-900">Add patient policy</h2>
      {insurers.length === 0 && <p className="text-sm font-semibold text-amber-700">Add a company first.</p>}
      <select className={`${input} w-full`} value={insurerId} onChange={(e) => setIns(e.target.value)} required>
        <option value="">Choose company</option>
        {insurers.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input className={input} placeholder="Patient name *" value={patientName} onChange={(e) => setName(e.target.value)} required />
        <input className={input} placeholder="Phone" value={patientPhone} onChange={(e) => setPhone(e.target.value)} />
        <input className={input} placeholder="Policy / card no *" value={policyNo} onChange={(e) => setNo(e.target.value)} required />
        <input className={input} placeholder="Coverage %" type="number" min={1} max={100} value={coveragePercent} onChange={(e) => setCov(e.target.value)} />
        <input className={`${input} col-span-2`} type="date" value={validTill} onChange={(e) => setValid(e.target.value)} />
      </div>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={busy || !insurerId} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Add policy"}
      </button>
    </form>
  );
}
