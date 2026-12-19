"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Branch = { id: string; name: string; city: string | null };
type Item = {
  id: string;
  tokenNo: number;
  queueStatus: "WAITING" | "IN_CONSULTATION" | "DONE" | "SKIPPED";
  time: string;
  patientName: string;
  doctorId: string;
  appointmentId: string;
  patientId: string | null;
  doctorName: string;
  specialty: string;
  walkIn: boolean;
  cancelled: boolean;
  fee: number;
};

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";

const badge: Record<Item["queueStatus"], string> = {
  WAITING: "bg-amber-50 text-amber-700",
  IN_CONSULTATION: "bg-blue-50 text-blue-700",
  DONE: "bg-emerald-50 text-emerald-700",
  SKIPPED: "bg-slate-100 text-slate-600",
};
const label: Record<Item["queueStatus"], string> = {
  WAITING: "Waiting",
  IN_CONSULTATION: "In consultation",
  DONE: "Done",
  SKIPPED: "Skipped",
};

export default function HospitalQueuePage() {
  const params = useParams();
  const id = params.id as string;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branch, setBranch] = useState("");
  const [date, setDate] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [wiOpen, setWiOpen] = useState(false);
  const [wiDoctor, setWiDoctor] = useState("");
  const [wiName, setWiName] = useState("");
  const [wiPhone, setWiPhone] = useState("");
  const [wiBusy, setWiBusy] = useState(false);
  const [docs, setDocs] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    if (!branch) return;
    fetch(`/api/hospitals/${id}/doctors`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const list = (d.doctors || [])
          .filter((x: any) => x.status === "ACTIVE" && x.branch?.id === branch)
          .map((x: any) => ({ id: x.doctor.id as string, name: (x.doctor.user?.name ?? "Doctor") as string }));
        setDocs(list);
        setWiDoctor((cur) => (list.some((l: any) => l.id === cur) ? cur : list[0]?.id || ""));
      })
      .catch(() => {});
  }, [id, branch]);

  async function addWalkIn() {
    if (!wiDoctor || wiName.trim().length < 2) {
      setError("Select a doctor and enter the patient name");
      return;
    }
    setWiBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/hospitals/${id}/queue/walk-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ branchId: branch, doctorId: wiDoctor, name: wiName, phone: wiPhone || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.message || data.error || "Could not add walk-in");
      else {
        setWiName("");
        setWiPhone("");
        setWiOpen(false);
        await load(true);
      }
    } finally {
      setWiBusy(false);
    }
  }
  const [error, setError] = useState("");

  const load = useCallback(
    async (silent?: boolean) => {
      if (!silent) setLoading(true);
      try {
        const q = new URLSearchParams();
        if (branch) q.set("branchId", branch);
        if (date) q.set("date", date);
        const res = await fetch(`/api/hospitals/${id}/queue?${q.toString()}`, { credentials: "include" });
        const data = await res.json();
        if (!res.ok) {
          setError(data.message || data.error || "Could not load queue");
          return;
        }
        setError("");
        setBranches(data.branches || []);
        setItems(data.items || []);
        if (!date && data.date) setDate(data.date);
        if (!branch && data.branches?.length) setBranch(data.branches[0].id);
      } catch {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    },
    [id, branch, date]
  );

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 15000);
    return () => clearInterval(t);
  }, [load]);

  async function act(qid: string, action: "CALL" | "DONE" | "SKIP" | "RESET" | "CANCEL" | "NO_SHOW") { if((action==="CANCEL"||action==="NO_SHOW") && !window.confirm(action==="CANCEL"?"Cancel this appointment?":"Mark no-show?")) return;
    setBusy(qid);
    setError("");
    try {
      const res = await fetch(`/api/hospitals/${id}/queue/${qid}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setError(data.message || data.error || "Action failed");
      await load(true);
    } finally {
      setBusy("");
    }
  }

  const groups = new Map<string, { name: string; specialty: string; rows: Item[] }>();
  for (const it of items) {
    if (!groups.has(it.doctorId)) groups.set(it.doctorId, { name: it.doctorName, specialty: it.specialty, rows: [] });
    groups.get(it.doctorId)!.rows.push(it);
  }
  const count = (s: Item["queueStatus"]) => items.filter((i) => i.queueStatus === s).length;

  const btn = "rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-50";

  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Patient queue</h1>

      <div className={`${card} mt-4 flex flex-wrap items-center gap-3 p-4`}>
        <label className="text-xs font-bold text-slate-600">Branch<select value={branch} onChange={(e) => setBranch(e.target.value)} className={input}>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
              {b.city ? `, ${b.city}` : ""}
            </option>
          ))}
        </select></label>
        <label className="text-xs font-bold text-slate-600">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} /></label>
        <button onClick={() => load()} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          Refresh
        </button>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
        {(["WAITING", "IN_CONSULTATION", "DONE", "SKIPPED"] as const).map((s) => (
          <div key={s} className={`${card} p-3`}>
            <div className="text-lg font-bold text-slate-900">{count(s)}</div>
            <div className="text-slate-600">{label[s]}</div>
          </div>
        ))}
      </div>

      <div className={`${card} mt-3 p-4`}>
        <button onClick={() => setWiOpen((v) => !v)} className="text-sm font-semibold text-blue-700">
          {wiOpen ? "− Close walk-in" : "+ Walk-in patient (today)"}
        </button>
        {wiOpen && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <select value={wiDoctor} onChange={(e) => setWiDoctor(e.target.value)} className={input}>
              {docs.length === 0 && <option value="">No active doctor at this branch</option>}
              {docs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <input value={wiName} onChange={(e) => setWiName(e.target.value)} placeholder="Patient name" className={input} />
            <input value={wiPhone} onChange={(e) => setWiPhone(e.target.value)} placeholder="Phone (optional)" className={input} />
            <button disabled={wiBusy || !wiDoctor || wiName.trim().length < 2} onClick={addWalkIn} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {wiBusy ? "Adding…" : "Give token"}
            </button>
          </div>
        )}
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {loading && <p className="mt-6 text-sm text-slate-600">Loading…</p>}
      {!loading && items.length === 0 && !error && (
        <p className={`${card} mt-4 p-6 text-center text-sm text-slate-600`}>No hospital bookings for this day yet.</p>
      )}

      {Array.from(groups.entries()).map(([did, g]) => (
        <section key={did} className={`${card} mt-4 p-4`}>
          <h2 className="font-semibold text-slate-900">
            {g.name} <span className="text-sm font-normal text-slate-500">{g.specialty}</span>
          </h2>
          <div className="mt-3 space-y-2">
            {g.rows.map((r) => (
              <div key={r.id} className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white p-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
                  {r.tokenNo}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{r.patientName}{r.walkIn && <span className="ml-1 text-xs font-normal text-slate-500">(walk-in)</span>}</p>
                  <p className="text-xs text-slate-500">{r.time}</p>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${badge[r.queueStatus]}`}>
                    {r.cancelled ? "Cancelled" : label[r.queueStatus]}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  {!r.cancelled && (
                    <Link
                      href={`/hospital/${id}/billing/new?branch=${branch}&appt=${r.id}&name=${encodeURIComponent(r.patientName)}&desc=${encodeURIComponent("Consultation - " + r.doctorName)}&fee=${r.fee}`}
                      className="rounded-xl border border-blue-200 px-3 py-1.5 text-center text-xs font-semibold text-blue-700"
                    >
                      Create bill
                    </Link>
                  )}
                  {!r.cancelled && (
                    <Link
                      href={`/hospital/${id}/lab/new?branch=${branch}&appt=${r.id}&name=${encodeURIComponent(r.patientName)}&doctor=${encodeURIComponent(r.doctorName)}`}
                      className="rounded-xl border border-blue-200 px-3 py-1.5 text-center text-xs font-semibold text-blue-700"
                    >
                      Lab test
                    </Link>
                  )}
                  {!r.cancelled && r.patientId && (
                    <Link
                      href={`/doctor/prescriptions/new?patientId=${r.patientId}&appointmentId=${r.appointmentId}`}
                      className="rounded-xl border border-emerald-200 px-3 py-1.5 text-center text-xs font-semibold text-emerald-700"
                    >
                      Prescription
                    </Link>
                  )}
                  {!r.cancelled && (r.queueStatus === "WAITING" || r.queueStatus === "SKIPPED") && (
                    <button disabled={busy === r.id} onClick={() => act(r.id, "CALL")} className={`${btn} bg-blue-600 text-white`}>
                      Call
                    </button>
                  )}
                  {!r.cancelled && r.queueStatus === "IN_CONSULTATION" && (
                    <button disabled={busy === r.id} onClick={() => act(r.id, "DONE")} className={`${btn} bg-emerald-600 text-white`}>
                      Done
                    </button>
                  )}
                  {!r.cancelled && (r.queueStatus === "WAITING" || r.queueStatus === "IN_CONSULTATION") && (
                    <button disabled={busy === r.id} onClick={() => act(r.id, "SKIP")} className={`${btn} bg-slate-100 text-slate-700`}>
                      Skip
                    </button>
                  )}
                  {!r.cancelled && r.queueStatus !== "DONE" && <><button disabled={busy===r.id} onClick={()=>act(r.id,"NO_SHOW")} className={`${btn} bg-amber-100 text-amber-800`}>No-show</button><button disabled={busy===r.id} onClick={()=>act(r.id,"CANCEL")} className={`${btn} bg-red-50 text-red-700`}>Cancel</button></>}
                  {!r.cancelled && r.queueStatus === "SKIPPED" && (
                    <button disabled={busy === r.id} onClick={() => act(r.id, "RESET")} className={`${btn} bg-slate-100 text-slate-700`}>
                      Back to queue
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
