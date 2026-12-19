"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

const TYPES = [
  ["ALL", "Sob account"], ["DOCTOR", "🩺 Doctor"], ["BLOOD_BANK_OWNER", "🩸 Blood Bank Owner"],
  ["BLOOD_BANK_ADMIN", "🩸 Blood Bank Admin"], ["DONOR", "❤️ Blood Donor"],
  ["HOSPITAL_ADMIN", "🏥 Hospital Owner/Admin"], ["AMBULANCE", "🚑 Ambulance Provider"],
  ["HOMECARE", "🏠 Home Care Provider"], ["PHARMACY_OWNER", "💊 Pharmacy Owner"],
  ["DIAGNOSTIC_OWNER", "🔬 Diagnostic Owner"], ["CUSTOMER", "👤 Customer/Patient"],
] as const;

const ACTIONS = [
  ["run", "▶ Run", "bg-emerald-600 text-white"],
  ["hold", "⏸ Hold", "bg-amber-100 text-amber-800"],
  ["restrict", "🔒 Restrict", "bg-orange-100 text-orange-800"],
  ["suspend", "⛔ Suspend", "bg-red-100 text-red-700"],
  ["delete", "🗑 Delete", "bg-red-600 text-white"],
] as const;

const STATE_STYLE: Record<string, string> = {
  RUNNING: "bg-emerald-100 text-emerald-700",
  SUSPENDED: "bg-red-100 text-red-700",
  RESTRICTED: "bg-orange-100 text-orange-700",
  HOLD: "bg-amber-100 text-amber-700",
  PENDING: "bg-yellow-100 text-yellow-700",
  REJECTED: "bg-slate-200 text-slate-600",
  INACTIVE: "bg-slate-200 text-slate-600",
};

export default function Page() {
  const [d, setD] = useState<any>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("ALL");
  const [state, setState] = useState("ALL");
  const [page, setPage] = useState(1);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [modal, setModal] = useState<any>(null); // {item, action}
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setErr("");
    try {
      const r = await fetch(
        `/api/admin/accounts?q=${encodeURIComponent(q)}&type=${type}&state=${state}&page=${page}`
      );
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Load hoyni — Super Admin login ache kina dekhen");
      setD(j);
    } catch (e: any) {
      setErr(e.message || "Load hoyni");
      setD({ items: [], total: 0, counts: {}, audit: [] });
    }
  }, [q, type, state, page]);

  useEffect(() => { load(); }, [type, state, page]); // eslint-disable-line

  const submit = async () => {
    if (!modal) return;
    setBusy(true); setErr(""); setMsg("");
    try {
      const r = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: modal.item.kind, id: modal.item.id, action: modal.action,
          reason, confirm: modal.action === "delete" ? confirm : undefined,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Hoyni");
      setMsg(`✅ ${j.label} — ${modal.action.toUpperCase()} hoyeche`);
      setModal(null); setReason(""); setConfirm("");
      load();
    } catch (e: any) {
      setErr(e.message || "Hoyni");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div>
            <h1 className="font-extrabold text-lg">👑 Super Admin — Account Control</h1>
            <p className="text-[11px] text-slate-500">Doctor · Blood Bank · Donor · Hospital · Ambulance · Home Care · Pharmacy · Diagnostic</p>
          </div>
          <Link href="/admin" className="text-sm font-bold text-teal-700">← Admin Home</Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-4">
        <div className="bg-gradient-to-r from-teal-700 to-emerald-600 text-white rounded-2xl p-4">
          <p className="font-bold">Delete / Suspend / Restrict / Hold / Abar Run — sob ek page theke</p>
          <p className="text-xs text-white/85 mt-1">
            Run chara sob action-e karon badhyotamulok, audit log-e thakbe. Delete-e DELETE likhe confirm korte hobe.
            Order/report jora account direct delete hobe na — Suspend kore rakhte hobe, data noshto hobe na.
          </p>
        </div>

        {msg && <p className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-bold">{msg}</p>}
        {err && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-bold">⚠️ {err}</p>}

        <div className="flex flex-wrap gap-2">
          <input
            value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); load(); } }}
            placeholder="Name / email / phone / district khujun"
            className="border rounded-xl px-3 py-2.5 flex-1 min-w-[220px] bg-white"
          />
          <button onClick={() => { setPage(1); load(); }} className="px-5 bg-teal-600 text-white rounded-xl font-bold">Search</button>
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className="border rounded-xl px-2 bg-white">
            {TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} className="border rounded-xl px-2 bg-white">
            {["ALL", "RUNNING", "HOLD", "RESTRICTED", "SUSPENDED", "PENDING", "REJECTED"].map((s) => (
              <option key={s} value={s}>{s === "ALL" ? "Sob status" : s}</option>
            ))}
          </select>
        </div>

        {!d ? (
          <p className="p-8 text-center text-slate-500">Loading…</p>
        ) : (
          <>
            <p className="text-xs text-slate-500 font-bold">
              Mot {d.total} account
              {Object.entries(d.counts || {}).map(([k, v]: any) => ` · ${k}: ${v}`).join("")}
            </p>
            <div className="space-y-2">
              {(d.items || []).map((i: any) => (
                <div key={i.kind + i.id} className="bg-white border rounded-2xl p-3.5 flex justify-between gap-3 flex-wrap shadow-sm">
                  <div className="min-w-[240px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <b>{i.title}</b>
                      <span className="text-[10px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-bold">{i.type}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${STATE_STYLE[i.state] || "bg-slate-100"}`}>{i.state}</span>
                      {i.verified && <span className="text-[10px] text-emerald-600 font-bold">✓ Verified</span>}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{i.subtitle}</div>
                    {i.extra && <div className="text-xs text-slate-600">{i.extra}</div>}
                    {i.reason && <div className="text-xs text-red-600 mt-0.5">Karon: {i.reason}</div>}
                  </div>
                  <div className="flex gap-1.5 flex-wrap items-start">
                    {ACTIONS.map(([a, label, cls]) => {
                      const current =
                        (a === "run" && i.state === "RUNNING") ||
                        (a === "hold" && i.state === "HOLD") ||
                        (a === "restrict" && i.state === "RESTRICTED") ||
                        (a === "suspend" && i.state === "SUSPENDED");
                      return (
                        <button
                          key={a}
                          disabled={current}
                          title={current ? "Account ekhon ei state-ei ache" : label}
                          onClick={() => { setModal({ item: i, action: a }); setReason(""); setConfirm(""); }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${cls} disabled:opacity-35 disabled:cursor-not-allowed`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {(d.items || []).length === 0 && (
                <p className="bg-white border rounded-2xl p-8 text-center text-slate-500">Kono account pawa jayni</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-4 py-2 bg-white border rounded-xl font-bold disabled:opacity-40">← Ager</button>
              <span className="text-xs font-bold text-slate-500">Page {page}</span>
              <button disabled={page * (d.take || 50) >= d.total} onClick={() => setPage(page + 1)} className="px-4 py-2 bg-white border rounded-xl font-bold disabled:opacity-40">Porer →</button>
            </div>

            {(d.audit || []).length > 0 && (
              <div className="bg-white border rounded-2xl p-4">
                <h2 className="font-extrabold mb-2">🧾 Shesh Audit Log</h2>
                <div className="space-y-1.5 text-xs">
                  {d.audit.map((a: any) => (
                    <div key={a.id} className="flex justify-between gap-3 border-b last:border-0 pb-1.5">
                      <span><b>{a.action.replace("ADMIN_ACCOUNT_", "")}</b> · {a.details?.label || a.resource}
                        {a.details?.reason ? ` — ${a.details.reason}` : ""}{a.user ? ` · korechen: ${a.user.name || a.user.email}` : ""}</span>
                      <span className="text-slate-400 whitespace-nowrap">
                        {new Date(a.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3 shadow-2xl">
            <h2 className="font-extrabold text-lg capitalize">
              {modal.action} — {modal.item.title}
            </h2>
            <p className="text-xs text-slate-500">{modal.item.type} · {modal.item.subtitle} · Ekhon: {modal.item.state}</p>
            {modal.action === "delete" && (
              <p className="bg-red-50 text-red-700 text-xs font-bold rounded-xl p-3">
                ⚠️ Delete fera jabe na. {modal.item.kind === "donor" ? "Shudhu donor profile delete hobe, user account thakbe." : ""}
                Order/report jora thakle delete atke jabe — tokhon Suspend korun.
              </p>
            )}
            {modal.action !== "run" && (
              <textarea
                value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
                placeholder="Karon likhun (badhyotamulok) — audit log-e thakbe"
                className="w-full border rounded-xl px-3 py-2 text-sm"
              />
            )}
            {modal.action === "delete" && (
              <input
                value={confirm} onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm korte DELETE likhun"
                className="w-full border border-red-300 rounded-xl px-3 py-2 text-sm font-bold"
              />
            )}
            <div className="flex gap-2">
              <button onClick={() => setModal(null)} className="flex-1 py-2.5 border rounded-xl font-bold">Cancel</button>
              <button
                disabled={busy || (modal.action !== "run" && reason.trim().length < 3) || (modal.action === "delete" && confirm !== "DELETE")}
                onClick={submit}
                className={`flex-1 py-2.5 rounded-xl font-bold text-white disabled:opacity-40 ${modal.action === "delete" || modal.action === "suspend" ? "bg-red-600" : "bg-teal-600"}`}
              >
                {busy ? "Hocche…" : `Ha, ${modal.action} korun`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
