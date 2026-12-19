"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";

export default function AdminBloodBanksPage() {
  useRequireAuth(["SUPER_ADMIN"]);
  const [banks, setBanks] = useState<any[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true); setErr("");
    try {
      const r = await fetch("/api/admin/blood/banks", { cache: "no-store" });
      const j = await r.json().catch(() => ({}));
      if (r.ok) setBanks(j.banks || []); else setErr(j.error || "Failed to load");
    } catch { setErr("Network error — abar try korun"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function suspend(b: any, suspended: boolean) {
    if (suspended && !confirm("Suspend this blood bank? Its owner cannot log in and it disappears from public lists.")) return;
    setBusy(b.id);
    const r = await fetch("/api/admin/blood/banks", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bankId: b.id, suspended }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (r.ok) load(); else alert(j.error || "Failed");
  }

  async function remove(b: any) {
    const name = prompt("This permanently deletes the bank, its owner login, stock, invoices and logs.\nType the bank name to confirm:\n" + b.name);
    if (name === null) return;
    setBusy(b.id);
    const r = await fetch("/api/admin/blood/banks", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bankId: b.id, confirmName: name }) });
    const j = await r.json().catch(() => ({}));
    setBusy(null);
    if (r.ok) setBanks((l) => l.filter((x) => x.id !== b.id)); else alert(j.error || "Delete failed");
  }

  return (
    <div className="mx-auto max-w-2xl p-4">
      <Link href="/admin" className="text-sm text-slate-500">&larr; Admin</Link>
      <h1 className="mt-2 text-xl font-extrabold">Blood Banks</h1>
      {!loading && !err && <p className="mt-1 text-xs text-slate-500">Mot {banks.length} bank · Approved {banks.filter((b) => b.user?.status === "APPROVED").length} (Blood Analytics-e approved count dekhay)</p>}
      {err && <p className="mt-2 text-sm text-red-600">{err} <button onClick={load} className="font-bold underline">Retry</button></p>}
      {loading && <p className="mt-4 text-sm text-slate-500">Loading blood banks…</p>}
      <div className="mt-4 space-y-3">
        {banks.map((b) => {
          const sus = b.user?.status === "SUSPENDED";
          return (
            <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="font-bold text-slate-900">{b.name}</p>
              <p className="text-xs text-slate-500">{b.district} · {b.phone} · DGHS {b.dghsLicense}</p>
              <p className="text-xs text-slate-500">Owner: {b.user?.name} {b.user?.email ? "· " + b.user.email : ""}</p>
              <p className={"mt-1 text-xs font-semibold " + (sus ? "text-red-600" : b.user?.status === "APPROVED" ? "text-emerald-700" : "text-amber-600")}>{b.user?.status}</p>
              <div className="mt-3 flex gap-2">
                <button disabled={busy === b.id} onClick={() => suspend(b, !sus)} className="flex-1 rounded-xl border border-slate-300 py-2 text-sm font-bold text-slate-700 disabled:opacity-60">{sus ? "Reinstate" : "Suspend"}</button>
                <button disabled={busy === b.id} onClick={() => remove(b)} className="flex-1 rounded-xl border border-red-200 bg-red-50 py-2 text-sm font-bold text-red-700 disabled:opacity-60">Delete</button>
              </div>
            </div>
          );
        })}
        {!loading && banks.length === 0 && !err && <p className="text-sm text-slate-500">No blood banks yet.</p>}
      </div>
    </div>
  );
}
