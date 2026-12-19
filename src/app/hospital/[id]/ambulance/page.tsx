"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AddAmbulanceForm, NewTripForm } from "./AmbForms";

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const CHIP: Record<string, string> = {
  AVAILABLE: "bg-emerald-100 text-emerald-700", ON_TRIP: "bg-blue-100 text-blue-700", MAINTENANCE: "bg-amber-100 text-amber-700",
  REQUESTED: "bg-amber-100 text-amber-700", DISPATCHED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700", CANCELLED: "bg-slate-200 text-slate-600",
};
const btn = "rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-50";

export default function AmbulancePage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<"trips" | "history" | "fleet">("trips");
  const [trips, setTrips] = useState<any[]>([]);
  const [ambs, setAmbs] = useState<any[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      const [t, a] = await Promise.all([
        fetch(`/api/hospitals/${id}/ambulance-trips${tab === "history" ? "?status=closed" : ""}`, { credentials: "include" }).then((r) => r.json()),
        fetch(`/api/hospitals/${id}/ambulances?all=1`, { credentials: "include" }).then((r) => r.json()),
      ]);
      if (t.error) setError(t.error); else { setError(""); setTrips(t.trips || []); }
      setAmbs(a.ambulances || []);
      setCanManage(!!a.canManage);
    } catch {
      setError("Network error");
    }
  }, [id, tab]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    fetch(`/api/hospitals/${id}/branches`, { credentials: "include" }).then((r) => r.json())
      .then((d) => setBranches((d.branches || []).map((b: any) => ({ id: b.id, name: b.name })))).catch(() => {});
  }, [id]);

  async function call(url: string, method: string, body: any, key: string) {
    setBusy(key);
    try {
      const res = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await res.json();
      setError(res.ok ? "" : d.error || d.message || "Failed");
      await load();
    } catch {
      setError("Network error");
    } finally {
      setBusy("");
    }
  }

  function trip(t: any, action: string) {
    let body: any = { action };
    if (action === "COMPLETE") {
      const f = window.prompt("Final fare (BDT)", String(t.fare || 0));
      if (f === null) return;
      if (f.trim() !== "" && !isNaN(Number(f))) body.fare = Number(f);
    }
    if (action === "CANCEL" && !window.confirm("Cancel this trip?")) return;
    call(`/api/hospitals/${id}/ambulance-trips/${t.id}`, "PATCH", body, t.id);
  }

  const active = ambs.filter((a) => a.isActive);

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Ambulance</h1>
        {tab !== "history" && (tab === "trips" || canManage) && (
          <button onClick={() => setShow((v) => !v)} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
            {show ? "Close" : tab === "trips" ? "+ New request" : "+ Add ambulance"}
          </button>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        {([["trips", "Live trips"], ["history", "History"], ["fleet", "Fleet"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => { setTab(k); setShow(false); }}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold ${tab === k ? "bg-blue-600 text-white" : "bg-white text-slate-700"}`}>{l}</button>
        ))}
      </div>
      {show && tab === "trips" && <NewTripForm hospitalId={id} ambulances={active} onCreated={() => { setShow(false); load(); }} />}
      {show && tab === "fleet" && branches.length > 0 && <AddAmbulanceForm hospitalId={id} branches={branches} onCreated={() => { setShow(false); load(); }} />}
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}

      {tab !== "fleet" && (
        <div className="mt-4 space-y-3">
          {trips.length === 0 && <div className={`${card} p-6 text-center`}><p className="text-sm text-slate-600">No trips yet.</p>{active.length===0 ? <button onClick={()=>{setTab("fleet");setShow(true)}} className="mt-3 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Add an ambulance first</button> : <button onClick={()=>setShow(true)} className="mt-3 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">+ New request</button>}</div>}
          {trips.map((t) => (
            <div key={t.id} className={`${card} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">{t.tripNo} · {t.ambulance?.regNo} ({t.ambulance?.type})</p>
          <Link href={`/hospital/${id}/ambulance/${t.id}/print`} className="text-xs font-semibold text-blue-700 underline">Print slip</Link>
                  <p className="text-base font-bold text-slate-900">{t.patientName}</p>
                  <p className="text-sm text-slate-700">{t.pickup} → {t.destination}</p>
                  <p className="text-xs text-slate-500">Driver: {t.ambulance?.driverName}{t.ambulance?.driverPhone ? ` · ${t.ambulance.driverPhone}` : ""}</p>
                </div>
                <div className="text-right">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CHIP[t.status]}`}>{t.status}</span>
                  <p className="mt-1 text-sm font-bold text-slate-900">৳{Number(t.fare).toFixed(0)}</p>
                </div>
              </div>
              {tab === "trips" && (
                <div className="mt-3 flex gap-2">
                  {t.status === "REQUESTED" && <button disabled={busy === t.id} onClick={() => trip(t, "DISPATCH")} className={`${btn} bg-blue-600 text-white`}>Dispatch</button>}
                  {t.status === "DISPATCHED" && <button disabled={busy === t.id} onClick={() => trip(t, "COMPLETE")} className={`${btn} bg-emerald-600 text-white`}>Complete</button>}
                  <button disabled={busy === t.id} onClick={() => trip(t, "CANCEL")} className={`${btn} bg-slate-200 text-slate-700`}>Cancel</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "fleet" && (
        <div className="mt-4 space-y-3">
          {ambs.length === 0 && <div className={`${card} p-6 text-center`}><p className="text-sm text-slate-600">No ambulances yet.</p>{canManage && <button onClick={()=>setShow(true)} className="mt-3 rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">+ Add ambulance</button>}</div>}
          {ambs.map((a) => (
            <div key={a.id} className={`${card} p-4 ${a.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-base font-bold text-slate-900">{a.regNo} <span className="text-xs font-semibold text-slate-500">· {a.type}</span></p>
                  <p className="text-sm text-slate-700">{a.driverName}{a.driverPhone ? ` · ${a.driverPhone}` : ""}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${CHIP[a.status]}`}>{a.isActive ? a.status : "INACTIVE"}</span>
              </div>
              {canManage && a.status !== "ON_TRIP" && (
                <div className="mt-3 flex gap-2">
                  {a.isActive && (
                    <button disabled={busy === a.id} className={`${btn} bg-amber-500 text-white`}
                      onClick={() => call(`/api/hospitals/${id}/ambulances/${a.id}`, "PATCH", { status: a.status === "MAINTENANCE" ? "AVAILABLE" : "MAINTENANCE" }, a.id)}>
                      {a.status === "MAINTENANCE" ? "Mark available" : "Maintenance"}
                    </button>
                  )}
                  <button disabled={busy === a.id} className={`${btn} bg-slate-200 text-slate-700`}
                    onClick={() => call(`/api/hospitals/${id}/ambulances/${a.id}`, "PATCH", { isActive: !a.isActive }, a.id)}>
                    {a.isActive ? "Deactivate" : "Activate"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
