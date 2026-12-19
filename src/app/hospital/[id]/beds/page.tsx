"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Branch = { id: string; name: string; city: string | null };
type Adm = { id: string; patientName: string; patientPhone: string | null; admittedAt: string; doctorId: string | null; diagnosis: string | null };
type Bed = { id: string; bedNo: string; status: "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE"; dailyRate: number; admission: Adm | null };
type Ward = { id: string; name: string; type: string; floor: string | null; beds: Bed[] };

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const tone: Record<string, string> = {
  AVAILABLE: "bg-emerald-50 border-emerald-300 text-emerald-800",
  OCCUPIED: "bg-red-50 border-red-300 text-red-800",
  CLEANING: "bg-amber-50 border-amber-300 text-amber-800",
  MAINTENANCE: "bg-slate-100 border-slate-300 text-slate-500",
};
const WARD_TYPES = ["GENERAL", "CABIN", "ICU", "CCU", "NICU", "HDU", "EMERGENCY", "MATERNITY", "PEDIATRIC", "SURGERY", "OTHER"];
const btn = "rounded-2xl px-4 py-2 text-sm font-semibold disabled:opacity-50";

export default function BedsPage() {
  const id = useParams().id as string;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState("");
  const [wards, setWards] = useState<Ward[]>([]);
  const [summary, setSummary] = useState({ total: 0, available: 0, occupied: 0, cleaning: 0, maintenance: 0 });
  const [canManage, setCanManage] = useState(false); const [loading,setLoading]=useState(true);
  const [docs, setDocs] = useState<{ id: string; name: string }[]>([]);
  const [selId, setSelId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bill, setBill] = useState<any>(null);
  const [showWard, setShowWard] = useState(false);
  const [wName, setWName] = useState("");
  const [wType, setWType] = useState("GENERAL");
  const [wFloor, setWFloor] = useState("");
  const [bedWard, setBedWard] = useState("");
  const [bPrefix, setBPrefix] = useState("B-");
  const [bFrom, setBFrom] = useState("1");
  const [bCount, setBCount] = useState("5");
  const [bRate, setBRate] = useState("");
  const [pName, setPName] = useState("");
  const [pPhone, setPPhone] = useState("");
  const [pAge, setPAge] = useState("");
  const [pGender, setPGender] = useState("");
  const [pDoc, setPDoc] = useState("");
  const [pDiag, setPDiag] = useState("");
  const [dNote, setDNote] = useState("");
  const [rate, setRate] = useState("");

  const load = useCallback(async () => {
    try {
      const q = branch ? `?branchId=${branch}` : "";
      const res = await fetch(`/api/hospitals/${id}/beds${q}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message || d.error || "Could not load beds");
        return;
      }
      setBranches(d.branches || []);
      setWards(d.wards || []);
      setSummary(d.summary);
      setCanManage(!!d.canManage); setLoading(false);
      if (!branch && d.branches?.length) setBranch(d.branches[0].id);
    } catch {
      setError("Network error"); setLoading(false);
    }
  }, [id, branch]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!branch) return;
    fetch(`/api/hospitals/${id}/doctors`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        setDocs(
          (d.doctors || [])
            .filter((x: any) => x.status === "ACTIVE" && x.branch?.id === branch)
            .map((x: any) => ({ id: x.doctor.id as string, name: (x.doctor.user?.name ?? "Doctor") as string }))
        );
      })
      .catch(() => {});
  }, [id, branch]);

  async function call(url: string, method: string, body: any, ok?: (d: any) => void) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.message || d.error || "Action failed");
        return;
      }
      ok?.(d);
      await load();
    } finally {
      setBusy(false);
    }
  }

  const allBeds = wards.flatMap((w) => w.beds.map((b) => ({ ...b, wardName: w.name })));
  const sel = allBeds.find((b) => b.id === selId) || null;
  const docName = (did: string | null) => docs.find((x) => x.id === did)?.name;

  function addWard() {
    call(`/api/hospitals/${id}/wards`, "POST", { branchId: branch, name: wName, type: wType, floor: wFloor || undefined }, () => {
      setWName("");
      setWFloor("");
      setShowWard(false);
    });
  }

  function addBeds() {
    const n = Math.min(100, Math.max(1, Number(bCount) || 1));
    const from = Number(bFrom) || 1;
    const bedNos = Array.from({ length: n }, (_, i) => `${bPrefix}${from + i}`);
    call(`/api/hospitals/${id}/beds`, "POST", { wardId: bedWard, bedNos, dailyRate: Number(bRate) || 0 }, () => setBedWard(""));
  }

  function setStatus(bedId: string, status: string) {
    call(`/api/hospitals/${id}/beds/${bedId}`, "PATCH", { status });
  }

  function saveRate() {
    if (sel) call(`/api/hospitals/${id}/beds/${sel.id}`, "PATCH", { dailyRate: Number(rate) || 0 });
  }

  function admit() {
    if (!sel) return;
    call(
      `/api/hospitals/${id}/admissions`,
      "POST",
      {
        bedId: sel.id,
        patientName: pName,
        patientPhone: pPhone || undefined,
        age: pAge ? Number(pAge) : undefined,
        gender: pGender || undefined,
        doctorId: pDoc || undefined,
        diagnosis: pDiag || undefined,
      },
      () => {
        setPName("");
        setPPhone("");
        setPAge("");
        setPGender("");
        setPDiag("");
        setSelId("");
      }
    );
  }

  function discharge() {
    if (!sel?.admission) return;
    call(`/api/hospitals/${id}/admissions/${sel.admission.id}/discharge`, "POST", { note: dNote || undefined }, (d) => {
      setBill({ ...d.bill, admissionId: sel?.admission?.id });
      setSelId("");
      setDNote("");
    });
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Beds &amp; wards</h1>

      <div className={`${card} mt-4 flex flex-wrap items-center gap-2 p-4`}>
        <select value={branch} onChange={(e) => { setBranch(e.target.value); setSelId(""); }} className={`${input} !w-auto flex-1`}>
          {loading && <option value="">Loading branches…</option>}{branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.city ? `, ${b.city}` : ""}
            </option>
          ))}
        </select>
        {canManage && (
          <button onClick={() => setShowWard((v) => !v)} className={`${btn} bg-blue-600 text-white`}>
            + Ward
          </button>
        )}
      </div>

      {showWard && (
        <div className={`${card} mt-3 grid gap-2 p-4 sm:grid-cols-3`}>
          <input value={wName} onChange={(e) => setWName(e.target.value)} placeholder="Ward name (e.g. ICU, Cabin A)" className={input} />
          <select value={wType} onChange={(e) => setWType(e.target.value)} className={input}>
            {WARD_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input value={wFloor} onChange={(e) => setWFloor(e.target.value)} placeholder="Floor (optional)" className={input} />
          <button disabled={busy || !branch || wName.trim().length<2} onClick={addWard} className={`${btn} bg-blue-600 text-white sm:col-span-3`}>
            Create ward
          </button><button onClick={()=>setShowWard(false)} className={`${btn} bg-slate-100 text-slate-700 sm:col-span-3`}>Cancel</button>
        </div>
      )}

      <div className="mt-3 grid grid-cols-5 gap-2 text-center text-xs">
        {[["Total", summary.total], ["Free", summary.available], ["Occupied", summary.occupied], ["Cleaning", summary.cleaning], ["Repair", summary.maintenance]].map(([l, n]) => (
          <div key={String(l)} className={`${card} p-2`}>
            <div className="text-lg font-bold text-slate-900">{loading ? "…" : n}</div>
            <div className="text-slate-600">{l}</div>
          </div>
        ))}
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {bill && (
        <div className="mt-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
          <p className="font-semibold">{bill.patientName} discharged.</p>
          <p>
            {bill.description} = ৳{bill.amount}
          </p>
          <div className="mt-2 flex gap-3">
            <Link
              href={`/hospital/${id}/billing/new?branch=${branch}&name=${encodeURIComponent(bill.patientName)}&desc=${encodeURIComponent(bill.description)}&fee=${bill.amount}`}
              className="font-semibold underline"
            >
              Create bill
            </Link>
            {bill.admissionId && (
              <Link href={`/hospital/${id}/admissions/${bill.admissionId}/summary`} className="font-semibold underline">
                Discharge summary
              </Link>
            )}
            <button onClick={() => setBill(null)} className="text-emerald-700">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {wards.length === 0 && !error && (
        <p className={`${card} mt-4 p-6 text-center text-sm text-slate-600`}>
          No wards yet. {canManage ? "Tap + Ward to add one." : "Ask a manager to add wards."}
        </p>
      )}

      {wards.map((w) => (
        <section key={w.id} className={`${card} mt-4 p-4`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">
              {w.name}{" "}
              <span className="text-xs font-normal text-slate-500">
                {w.type}
                {w.floor ? ` · Floor ${w.floor}` : ""}
              </span>
            </h2>
            {canManage && (
              <button onClick={() => setBedWard(bedWard === w.id ? "" : w.id)} className="text-sm font-semibold text-blue-700">
                + Beds
              </button>
            )}
          </div>

          {bedWard === w.id && (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <input value={bPrefix} onChange={(e) => setBPrefix(e.target.value)} placeholder="Prefix" className={input} />
              <input value={bFrom} inputMode="numeric" onChange={(e) => setBFrom(e.target.value)} placeholder="From no." className={input} />
              <input value={bCount} inputMode="numeric" onChange={(e) => setBCount(e.target.value)} placeholder="How many" className={input} />
              <input value={bRate} inputMode="decimal" onChange={(e) => setBRate(e.target.value)} placeholder="Rate/day" className={input} />
              <button disabled={busy || !bedWard} onClick={addBeds} className={`${btn} bg-blue-600 text-white`}>
                Add
              </button>
            </div>
          )}

          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {w.beds.map((b) => (
              <button
                key={b.id}
                onClick={() => {
                  setSelId(b.id);
                  setRate(String(b.dailyRate));
                }}
                className={`rounded-2xl border px-2 py-3 text-center text-xs font-semibold ${tone[b.status]} ${selId === b.id ? "ring-2 ring-blue-500" : ""}`}
              >
                <div className="text-sm">{b.bedNo}</div>
                <div className="mt-0.5 truncate font-normal">
                  {b.admission ? b.admission.patientName : b.status === "AVAILABLE" ? "Free" : b.status === "CLEANING" ? "Cleaning" : b.status === "OCCUPIED" ? "Occupied" : "Repair"}
                </div>
              </button>
            ))}
            {w.beds.length === 0 && <p className="col-span-full text-xs text-slate-500">No beds in this ward.</p>}
          </div>
        </section>
      ))}

      {sel && (
        <div className={`${card} mt-4 space-y-3 p-4`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="font-semibold text-slate-900">
                {sel.wardName} / {sel.bedNo}
              </p>
              <p className="text-xs text-slate-500">
                {sel.status} · ৳{sel.dailyRate}/day
              </p>
            </div>
            <button onClick={() => setSelId("")} className="text-xl text-slate-400">
              ×
            </button>
          </div>

          {sel.status === "AVAILABLE" && (
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Patient name" className={input} />
              <input value={pPhone} onChange={(e) => setPPhone(e.target.value)} placeholder="Phone (optional)" className={input} />
              <input value={pAge} inputMode="numeric" onChange={(e) => setPAge(e.target.value)} placeholder="Age" className={input} />
              <select value={pGender} onChange={(e) => setPGender(e.target.value)} className={input}>
                <option value="">Gender</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
              <select value={pDoc} onChange={(e) => setPDoc(e.target.value)} className={`${input} sm:col-span-2`}>
                <option value="">Doctor (optional)</option>
                {docs.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <input value={pDiag} onChange={(e) => setPDiag(e.target.value)} placeholder="Diagnosis / reason (optional)" className={`${input} sm:col-span-2`} />
              <button disabled={busy || pName.trim().length<2} onClick={admit} className={`${btn} bg-blue-600 text-white sm:col-span-2`}>
                {busy ? "Saving…" : "Admit patient"}
              </button>
            </div>
          )}

          {sel.status === "OCCUPIED" && sel.admission && (
            <div className="space-y-2 text-sm text-slate-800">
              <p className="font-semibold">{sel.admission.patientName}</p>
              {sel.admission.patientPhone && <p className="text-slate-500">{sel.admission.patientPhone}</p>}
              {docName(sel.admission.doctorId) && <p className="text-slate-500">Dr. {docName(sel.admission.doctorId)}</p>}
              {sel.admission.diagnosis && <p className="text-slate-500">{sel.admission.diagnosis}</p>}
              <p className="text-xs text-slate-500">Admitted {new Date(sel.admission.admittedAt).toLocaleString("en-GB")}</p>
              <input value={dNote} onChange={(e) => setDNote(e.target.value)} placeholder="Discharge note (optional)" className={input} />
              <button disabled={busy} onClick={discharge} className={`${btn} w-full bg-red-600 text-white`}>
                {busy ? "Saving…" : "Discharge patient"}
              </button>
        {sel?.admission && (
          <Link href={`/hospital/${id}/admissions/${sel.admission.id}/summary`} className="mt-2 block text-center text-sm font-semibold text-blue-700">
            Discharge summary (print) →
          </Link>
        )}
            </div>
          )}

          {(sel.status === "CLEANING" || sel.status === "MAINTENANCE") && (
            <button disabled={busy} onClick={() => setStatus(sel.id, "AVAILABLE")} className={`${btn} w-full bg-emerald-600 text-white`}>
              Mark available
            </button>
          )}
          {(sel.status === "AVAILABLE" || sel.status === "CLEANING") && (
            <button disabled={busy} onClick={() => setStatus(sel.id, "MAINTENANCE")} className={`${btn} w-full bg-slate-100 text-slate-700`}>
              Mark under repair
            </button>
          )}

          {canManage && sel.status !== "OCCUPIED" && (
            <div className="flex gap-2">
              <input value={rate} inputMode="decimal" onChange={(e) => setRate(e.target.value)} placeholder="Rate per day" className={input} />
              <button disabled={busy} onClick={saveRate} className={`${btn} bg-blue-600 text-white`}>
                Save
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
