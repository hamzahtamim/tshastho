"use client";

import { useState } from "react";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

async function post(url: string, body: any): Promise<string> {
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

export function NewTripForm({ hospitalId, ambulances, onCreated }: {
  hospitalId: string; ambulances: any[]; onCreated: () => void;
}) {
  const free = ambulances.filter((a) => a.status === "AVAILABLE");
  const [ambulanceId, setAmb] = useState(free[0]?.id || "");
  const [patientName, setName] = useState("");
  const [patientPhone, setPhone] = useState("");
  const [pickup, setPickup] = useState("");
  const [destination, setDest] = useState("");
  const [fare, setFare] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await post(`/api/hospitals/${hospitalId}/ambulance-trips`, {
      ambulanceId, patientName, patientPhone: patientPhone || undefined, pickup, destination,
      fare: fare ? Number(fare) : undefined,
    });
    setBusy(false);
    setError(err);
    if (!err) { setName(""); setPhone(""); setPickup(""); setDest(""); setFare(""); onCreated(); }
  }

  return (
    <form onSubmit={submit} className={`${card} mt-4 space-y-2 p-4`}>
      <h2 className="text-base font-bold text-slate-900">New ambulance request</h2>
      {free.length === 0 && <p className="text-sm font-semibold text-amber-700">No ambulance is free right now.</p>}
      <select className={`${input} w-full`} value={ambulanceId} onChange={(e) => setAmb(e.target.value)} required>
        <option value="">Choose ambulance</option>
        {free.map((a) => <option key={a.id} value={a.id}>{a.regNo} · {a.type} · {a.driverName}</option>)}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input className={input} placeholder="Patient name *" value={patientName} onChange={(e) => setName(e.target.value)} required />
        <input className={input} placeholder="Phone" value={patientPhone} onChange={(e) => setPhone(e.target.value)} />
        <input className={input} placeholder="Pickup *" value={pickup} onChange={(e) => setPickup(e.target.value)} required />
        <input className={input} placeholder="Destination *" value={destination} onChange={(e) => setDest(e.target.value)} required />
        <input className={`${input} col-span-2`} placeholder="Fare (BDT, optional)" type="number" min={0} value={fare} onChange={(e) => setFare(e.target.value)} />
      </div>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={busy || !ambulanceId || patientName.trim().length<2 || !pickup.trim() || !destination.trim()} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Create request"}
      </button>
    </form>
  );
}

export function AddAmbulanceForm({ hospitalId, branches, onCreated }: {
  hospitalId: string; branches: { id: string; name: string }[]; onCreated: () => void;
}) {
  const [branchId, setBranch] = useState(branches[0]?.id || "");
  const [regNo, setReg] = useState("");
  const [type, setType] = useState("BASIC");
  const [driverName, setDriver] = useState("");
  const [driverPhone, setDPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const err = await post(`/api/hospitals/${hospitalId}/ambulances`, {
      branchId, regNo, type, driverName, driverPhone: driverPhone || undefined,
    });
    setBusy(false);
    setError(err);
    if (!err) { setReg(""); setDriver(""); setDPhone(""); onCreated(); }
  }

  return (
    <form onSubmit={submit} className={`${card} mt-4 space-y-2 p-4`}>
      <h2 className="text-base font-bold text-slate-900">Add ambulance</h2>
      {branches.length > 1 && (
        <select className={`${input} w-full`} value={branchId} onChange={(e) => setBranch(e.target.value)}>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      )}
      <div className="grid grid-cols-2 gap-2">
        <input className={input} placeholder="Reg. no *" value={regNo} onChange={(e) => setReg(e.target.value)} required />
        <select className={input} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="BASIC">Basic</option><option value="ICU">ICU</option><option value="FREEZER">Freezer</option>
        </select>
        <input className={input} placeholder="Driver name *" value={driverName} onChange={(e) => setDriver(e.target.value)} required />
        <input className={input} placeholder="Driver phone" value={driverPhone} onChange={(e) => setDPhone(e.target.value)} />
      </div>
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <button disabled={busy || regNo.trim().length<3 || driverName.trim().length<2} className="w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-50">
        {busy ? "Saving…" : "Add ambulance"}
      </button>
    </form>
  );
}
