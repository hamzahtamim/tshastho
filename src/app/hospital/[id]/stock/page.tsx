"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type Item = { id: string; name: string; category: string | null; unit: string; reorderLevel: number; unitCost: number; qty: number; low: boolean };
type Move = { id: string; type: string; qty: number; balanceAfter: number; reason: string | null; createdAt: string };
type Branch = { id: string; name: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const em = (j: any) => j?.error?.message || (typeof j?.error === "string" ? j.error : "") || "Failed";
const inp = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900";
const card = "rounded-3xl border border-white/70 bg-white/95 p-4 shadow-[0_8px_30px_rgba(30,64,175,0.08)] backdrop-blur-xl";

export default function StockPage() {
  const { id } = useParams<{ id: string }>();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [low, setLow] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", category: "", unit: "pcs", reorderLevel: "0", unitCost: "0" });
  const [modal, setModal] = useState<{ item: Item; action: "RECEIVE" | "ISSUE" | "ADJUST" } | null>(null);
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [hist, setHist] = useState<{ itemId: string; moves: Move[] } | null>(null);

  useEffect(() => {
    fetch(`/api/hospitals/${id}/branches`)
      .then((r) => r.json())
      .then((j) => {
        const list: Branch[] = (Array.isArray(j) ? j : j.branches) || [];
        setBranches(list);
        if (list[0]) setBranchId(list[0].id);
        else setLoading(false);
      })
      .catch(() => { setMsg("Network error"); setLoading(false); });
  }, [id]);

  const load = useCallback(async () => {
    if (!branchId) return;
    setLoading(true);
    setMsg("");
    try {
      const sp = new URLSearchParams({ branchId, q });
      if (low) sp.set("low", "1");
      const res = await fetch(`/api/hospitals/${id}/stock?${sp}`);
      const j = await res.json();
      if (!res.ok) setMsg(em(j));
      else setItems(j.items || []);
    } catch { setMsg("Network error"); } finally { setLoading(false); }
  }, [id, branchId, q, low]);

  useEffect(() => { load(); }, [load]);

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("");
    const res = await fetch(`/api/hospitals/${id}/stock`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, reorderLevel: Number(form.reorderLevel), unitCost: Number(form.unitCost) }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(em(j));
    setForm({ name: "", category: "", unit: "pcs", reorderLevel: "0", unitCost: "0" });
    setShowAdd(false);
    load();
  }

  async function submitMove(e: React.FormEvent) {
    e.preventDefault();
    if (!modal) return;
    setBusy(true); setMsg("");
    const res = await fetch(`/api/hospitals/${id}/stock/${modal.item.id}/move`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ branchId, action: modal.action, qty: Number(qty), reason }),
    });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg(em(j));
    setModal(null); setQty(""); setReason("");
    load();
  }

  async function showHist(itemId: string) {
    if (hist?.itemId === itemId) return setHist(null);
    const res = await fetch(`/api/hospitals/${id}/stock/${itemId}/moves?branchId=${branchId}`);
    const j = await res.json().catch(() => ({}));
    if (res.ok) setHist({ itemId, moves: j.moves || [] });
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 pb-24">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">← Dashboard</Link>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Stock / Inventory</h1>
        <button onClick={() => setShowAdd((v) => !v)} className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white">+ New item</button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <select className={inp} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <input className={inp} placeholder="Search item" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> Low stock only
        </label>
      </div>

      {msg && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p>}

      {showAdd && (
        <form onSubmit={addItem} className={`${card} mt-3 grid grid-cols-2 gap-2`}>
          <input className={`${inp} col-span-2`} placeholder="Item name (e.g. Paracetamol 500mg)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className={inp} placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <input className={inp} placeholder="Unit (pcs, strip, ml)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} required />
          <input className={inp} type="number" min="0" placeholder="Reorder level" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} />
          <input className={inp} type="number" min="0" step="0.01" placeholder="Unit cost" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} />
          <button disabled={busy} className="col-span-2 rounded-xl bg-blue-600 py-2 text-sm font-semibold text-white disabled:opacity-50">Save item</button>
        </form>
      )}

      {loading && <p className="mt-6 text-sm text-slate-500">Loading…</p>}
      {!loading && items.length === 0 && !msg && <p className="mt-6 text-sm text-slate-500">No items yet.</p>}

      <div className="mt-4 space-y-3">
        {items.map((i) => (
          <div key={i.id} className={card}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{i.name}</h2>
                <p className="text-xs text-slate-500">{[i.category, `Reorder at ${i.reorderLevel}`].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-900">{i.qty} <span className="text-xs font-medium text-slate-500">{i.unit}</span></p>
                {i.low && <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-700">Low stock</span>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => setModal({ item: i, action: "RECEIVE" })} className="rounded-xl bg-green-600 px-3 py-1.5 text-sm font-semibold text-white">Receive</button>
              <button onClick={() => setModal({ item: i, action: "ISSUE" })} className="rounded-xl bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white">Issue</button>
              <button onClick={() => setModal({ item: i, action: "ADJUST" })} className="rounded-xl bg-slate-700 px-3 py-1.5 text-sm font-semibold text-white">Adjust</button>
              <button onClick={() => showHist(i.id)} className="rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700">History</button>
            </div>
            {hist?.itemId === i.id && (
              <ul className="mt-3 space-y-1 text-xs text-slate-600">
                {hist.moves.length === 0 && <li>No movements yet.</li>}
                {hist.moves.map((m) => (
                  <li key={m.id}>
                    {new Date(m.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })} · <b>{m.type}</b> {m.qty > 0 ? "+" : ""}{m.qty} → {m.balanceAfter}{m.reason ? ` · ${m.reason}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setModal(null)}>
          <form onSubmit={submitMove} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm space-y-2 rounded-t-3xl bg-white p-4 sm:rounded-3xl">
            <h3 className="font-bold text-slate-900">{modal.action} · {modal.item.name}</h3>
            <p className="text-xs text-slate-500">Current: {modal.item.qty} {modal.item.unit}{modal.action === "ADJUST" ? " (enter the counted quantity)" : ""}</p>
            <input className={inp} type="number" min="0" placeholder={modal.action === "ADJUST" ? "Counted quantity" : "Quantity"} value={qty} onChange={(e) => setQty(e.target.value)} required />
            <input className={inp} placeholder={modal.action === "ADJUST" ? "Reason (required)" : "Note (optional)"} value={reason} onChange={(e) => setReason(e.target.value)} required={modal.action === "ADJUST"} />
            <button disabled={busy} className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Confirm</button>
            <button type="button" onClick={() => setModal(null)} className="w-full py-1 text-sm text-slate-500">Cancel</button>
          </form>
        </div>
      )}
    </main>
  );
}
