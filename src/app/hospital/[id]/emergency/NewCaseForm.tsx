"use client";

import { useState } from "react";

export const TRIAGE = [
  { k: "RED", label: "Red · Critical", cls: "bg-red-600 text-white" },
  { k: "ORANGE", label: "Orange · Urgent", cls: "bg-orange-500 text-white" },
  { k: "YELLOW", label: "Yellow · Semi-urgent", cls: "bg-yellow-400 text-slate-900" },
  { k: "GREEN", label: "Green · Minor", cls: "bg-emerald-500 text-white" },
];

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

export default function NewCaseForm({
  hospitalId,
  branches,
  onCreated,
}: {
  hospitalId: string;
  branches: { id: string; name: string }[];
  onCreated: () => void;
}) {
  const [branchId, setBranchId] = useState(branches[0]?.id || "");
  const [patientName, setName] = useState("");
  const [patientPhone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [complaint, setComplaint] = useState("");
  const [triage, setTriage] = useState(""); const [unknown,setUnknown]=useState(false); const [allergy,setAllergy]=useState("");
  const [bp, setBp] = useState("");
  const [pulse, setPulse] = useState("");
  const [temp, setTemp] = useState("");
  const [spo2, setSpo2] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const vitals: any = {};
    if (bp.trim()) vitals.bp = bp.trim();
    if (pulse) vitals.pulse = Number(pulse);
    if (temp) vitals.temp = Number(temp);
    if (spo2) vitals.spo2 = Number(spo2);
    try {
      const res = await fetch(`/api/hospitals/${hospitalId}/emergency`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          patientName: unknown ? "Unknown patient" : patientName,
          patientPhone: patientPhone || undefined,
          age: age ? Number(age) : undefined,
          gender: gender || undefined,
          complaint: allergy.trim() ? `${complaint} | Allergy: ${allergy.trim()}` : complaint,
          triage,
          vitals: Object.keys(vitals).length ? vitals : undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error || d.message || "Could not register");
      else {
        setName(""); setPhone(""); setAge(""); setGender(""); setComplaint("");
        setBp(""); setPulse(""); setTemp(""); setSpo2(""); setTriage(""); setUnknown(false); setAllergy("");
        onCreated();
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${card} mt-4 space-y-3 p-4`}>
      <h2 className="text-base font-bold text-slate-900">Register emergency patient</h2>
      {branches.length > 1 && (
        <select className={`${input} w-full`} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      )}
      <div className="grid grid-cols-2 gap-2">
        <input className={`${input} col-span-2`} placeholder="Patient name *" value={unknown?"Unknown patient":patientName} disabled={unknown} onChange={(e) => setName(e.target.value)} required />
        <label className="col-span-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={unknown} onChange={e=>setUnknown(e.target.checked)}/> Unknown / unidentified patient</label><input className={input} placeholder="Phone" aria-label="Phone" value={patientPhone} onChange={(e) => setPhone(e.target.value)} />
        <input className={input} placeholder="Age" type="number" min={0} value={age} onChange={(e) => setAge(e.target.value)} />
        <select className={input} value={gender} onChange={(e) => setGender(e.target.value)}>
          <option value="">Gender</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
        </select>
        <input className={`${input} col-span-2`} placeholder="Complaint *" aria-label="Complaint" value={complaint} onChange={(e) => setComplaint(e.target.value)} required />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {TRIAGE.map((t) => (
          <button type="button" key={t.k} onClick={() => setTriage(t.k)}
            className={`rounded-2xl px-3 py-2 text-xs font-bold ${t.cls} ${triage === t.k ? "ring-4 ring-blue-300" : "opacity-60"}`}>
            {t.label}
          </button>
        ))}
      </div>
      <input className={`${input} w-full`} placeholder="Allergy (optional)" aria-label="Allergy" value={allergy} onChange={e=>setAllergy(e.target.value)} /><p className="text-xs font-bold text-slate-600">Triage * — select one</p><div className="grid grid-cols-4 gap-2">
        <input className={input} placeholder="BP (mmHg)" aria-label="Blood pressure mmHg" value={bp} onChange={(e) => setBp(e.target.value)} />
        <input className={input} placeholder="Pulse /min" aria-label="Pulse per minute" type="number" value={pulse} onChange={(e) => setPulse(e.target.value)} />
        <input className={input} placeholder="Temp °F" aria-label="Temperature Fahrenheit" type="number" step="0.1" value={temp} onChange={(e) => setTemp(e.target.value)} />
        <input className={input} placeholder="SpO2 %" aria-label="SpO2 percent" type="number" value={spo2} onChange={(e) => setSpo2(e.target.value)} />
      </div>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={busy || !branchId || !triage || !complaint.trim() || (!unknown && patientName.trim().length<2)} className="w-full rounded-2xl bg-red-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Register & add to queue"}
      </button>
    </form>
  );
}
