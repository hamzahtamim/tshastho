"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Boxes, Plus, Search, AlertTriangle, PackageX, CalendarClock, X } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const CATS = ["REAGENT", "CONSUMABLE", "KIT", "PART", "OTHER"];
const TABS = ["ALL", "LOW", "OUT", "EXPIRING"];
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const num = (v: any) => (v === "" || v == null ? undefined : Number(v));
const fmt = (n: number) => String(Math.round(n * 1000) / 1000);
const MV: Record<string, string> = { IN: "text-emerald-700", ADJUST_IN: "text-emerald-700", USE: "text-slate-700", WASTE: "text-rose-700", EXPIRED: "text-rose-700", ADJUST_OUT: "text-amber-700" };

async function call(url: string, method: string, body?: any) {
  const r = await fetch(url, { ...J, method, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, j };
}

const box = "rounded-2xl border p-3 space-y-2 ";

export default function InventoryPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [tab, setTab] = useState("ALL");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [add, setAdd] = useState<any>(null);
  const [sel, setSel] = useState("");
  const [det, setDet] = useState<any>(null);
  const [tests, setTests] = useState<any[]>([]);
  const [fin, setFin] = useState<any>({ qty: "", lotNo: "", expiryDate: "", costPerUnit: "", supplier: "", note: "" });
  const [fout, setFout] = useState<any>({ qty: "", note: "" });
  const [counted, setCounted] = useState("");
  const [mp, setMp] = useState({ testId: "", qty: "" });
  const [ed, setEd] = useState<any>(null);

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    if (tab !== "ALL") p.set("status", tab.toLowerCase());
    if (q.trim()) p.set("q", q.trim());
    const r = await fetch("/api/diagnostic/inventory?" + p.toString(), { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setItems(d.items || []); setCanManage(!!d.canManage); } else setMsg(d.message || "Load hoyni");
  }, [tab, q]);
  const loadDet = useCallback(async (id: string) => {
    if (!id) { setDet(null); return; }
    const r = await fetch("/api/diagnostic/inventory/" + id, { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setDet(d); setEd({ name: d.item.name, unit: d.item.unit, minLevel: String(d.item.minLevel), costPerUnit: d.item.costPerUnit ?? "", supplier: d.item.supplier || "", category: d.item.category }); }
    else setMsg(d.message || "Load hoyni");
  }, []);

  useEffect(() => { if (user) load(); }, [user, load]);
  useEffect(() => { loadDet(sel); }, [sel, loadDet]);
  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/tests", { credentials: "include" }).then((r) => r.json()).then((d) => {
      const arr = Array.isArray(d) ? d : d?.tests || d?.data || [];
      setTests(arr);
    }).catch(() => {});
  }, [user]);

  const refresh = () => { load(); if (sel) loadDet(sel); };

  async function createItem() {
    setBusy(true); setMsg("");
    const body: any = { name: add.name, category: add.category, unit: add.unit || "pcs", minLevel: num(add.minLevel) ?? 0 };
    if (add.code) body.code = add.code;
    if (num(add.costPerUnit) !== undefined) body.costPerUnit = num(add.costPerUnit);
    if (add.supplier) body.supplier = add.supplier;
    if (num(add.openingQty)) { body.openingQty = num(add.openingQty); if (add.lotNo) body.lotNo = add.lotNo; if (add.expiryDate) body.expiryDate = add.expiryDate; }
    const { ok, j } = await call("/api/diagnostic/inventory", "POST", body);
    setBusy(false);
    if (!ok) return setMsg(j.message || "Hoyni");
    setAdd(null); load();
  }
  async function stock(body: any, okMsg: string) {
    setBusy(true); setMsg("");
    const { ok, j } = await call("/api/diagnostic/inventory/" + sel + "/stock", "POST", body);
    setBusy(false);
    if (!ok) return setMsg(j.message || "Hoyni");
    setMsg(okMsg); refresh();
    return j;
  }
  async function saveEdit() {
    setBusy(true); setMsg("");
    const body: any = { name: ed.name, unit: ed.unit, category: ed.category, minLevel: num(ed.minLevel) ?? 0, supplier: ed.supplier || null, costPerUnit: num(ed.costPerUnit) ?? null };
    const { ok, j } = await call("/api/diagnostic/inventory/" + sel, "PATCH", body);
    setBusy(false);
    if (!ok) return setMsg(j.message || "Hoyni");
    setMsg("Saved"); refresh();
  }
  async function addMap() {
    setBusy(true); setMsg("");
    const { ok, j } = await call("/api/diagnostic/inventory/mapping", "POST", { testId: mp.testId, itemId: sel, qtyPerTest: Number(mp.qty) });
    setBusy(false);
    if (!ok) return setMsg(j.message || "Hoyni");
    setMp({ testId: "", qty: "" }); refresh();
  }
  async function delMap(id: string) {
    await call("/api/diagnostic/inventory/mapping?id=" + id, "DELETE");
    refresh();
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const it = det?.item;
  const td = today();

  return (
    <div className="space-y-5">
      <Link href="/diagnostic" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-500"><ArrowLeft size={14} /> Dashboard</Link>
      <PageHead title="Inventory" sub="Reagents, consumables, lots and expiry" icon={Boxes}>
        {canManage && (
          <button className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#0a2a78] shadow-lg" onClick={() => setAdd({ name: "", code: "", category: "REAGENT", unit: "ml", minLevel: "", costPerUnit: "", supplier: "", openingQty: "", lotNo: "", expiryDate: "" })}><Plus size={16} /> New</button>
        )}
      </PageHead>

      <Tiles items={[
        { l: "Dekhano item", v: items.length, ic: Boxes, tone: "blue" },
        { l: "Kom (low)", v: items.filter((i) => i.low).length, ic: AlertTriangle, tone: "amber" },
        { l: "Shesh (out)", v: items.filter((i) => i.out).length, ic: PackageX, tone: "rose" },
        { l: "Expired batch", v: items.filter((i) => i.expired).length, ic: CalendarClock, tone: "violet" },
      ]} />

      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}

      {add && (
        <div className={CARD + " space-y-3"}>
          <div className="flex items-center justify-between"><h3 className="font-black">Notun item</h3><button onClick={() => setAdd(null)} className="rounded-full p-1 text-slate-500 hover:bg-slate-100"><X size={16} /></button></div>
          <input className={ui.field} placeholder="Nam (e.g. CBC Reagent)" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2 min-[900px]:grid-cols-3">
            <input className={ui.field} placeholder="Code" value={add.code} onChange={(e) => setAdd({ ...add, code: e.target.value })} />
            <select className={ui.field} value={add.category} onChange={(e) => setAdd({ ...add, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
            <input className={ui.field} placeholder="Unit (ml, pcs, box)" value={add.unit} onChange={(e) => setAdd({ ...add, unit: e.target.value })} />
            <input className={ui.field} type="number" placeholder="Min level" value={add.minLevel} onChange={(e) => setAdd({ ...add, minLevel: e.target.value })} />
            <input className={ui.field} type="number" placeholder="Cost/unit" value={add.costPerUnit} onChange={(e) => setAdd({ ...add, costPerUnit: e.target.value })} />
            <input className={ui.field} placeholder="Supplier" value={add.supplier} onChange={(e) => setAdd({ ...add, supplier: e.target.value })} />
          </div>
          <div className="text-xs font-bold text-slate-500">Opening stock (optional)</div>
          <div className="grid grid-cols-2 gap-2 min-[900px]:grid-cols-3">
            <input className={ui.field} type="number" placeholder="Qty" value={add.openingQty} onChange={(e) => setAdd({ ...add, openingQty: e.target.value })} />
            <input className={ui.field} placeholder="Lot no" value={add.lotNo} onChange={(e) => setAdd({ ...add, lotNo: e.target.value })} />
            <input className={ui.field + " col-span-2 min-[900px]:col-span-1"} type="date" value={add.expiryDate} onChange={(e) => setAdd({ ...add, expiryDate: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <button disabled={busy || add.name.trim().length < 2} className={ui.btn + " !rounded-full !px-6"} onClick={createItem}>Save</button>
            <button className={ui.btnGhost + " !rounded-full"} onClick={() => setAdd(null)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={(tab === t ? ui.btn : ui.btnGhost) + " !rounded-full whitespace-nowrap"}>{t === "OUT" ? "Out of stock" : t[0] + t.slice(1).toLowerCase()}</button>)}
      </div>
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className={ui.field + " pl-10"} placeholder="Search name / code" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {items.length === 0 && <div className={CARD + " text-sm text-slate-500 min-[900px]:col-span-2"}>No items</div>}
        {items.map((i) => (
          <button key={i.id} onClick={() => setSel(i.id)} className={CARD + " !p-4 flex w-full items-start justify-between gap-3 text-left transition hover:-translate-y-0.5"}>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900">{i.name} {i.code && <span className="text-xs font-normal text-slate-400">{i.code}</span>}</div>
              <div className="text-xs text-slate-500">{i.category}{i.minLevel > 0 ? " · min " + fmt(i.minLevel) : ""}</div>
              {i.nearestExpiry && <div className={"text-xs " + (i.expired ? "font-semibold text-rose-600" : "text-amber-600")}>{i.expired ? "Expired batch: " : "Expiry: "}{i.nearestExpiry}</div>}
            </div>
            <div className="shrink-0 text-right">
              <div className={"font-black " + (i.out ? "text-rose-600" : i.low ? "text-amber-600" : "text-slate-900")}>{fmt(i.stock)} <span className="text-xs font-normal text-slate-400">{i.unit}</span></div>
              {i.out && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700">Shesh</span>}
              {i.low && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700">Kom</span>}
            </div>
          </button>
        ))}
      </div>

      {det && it && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-sm md:items-center md:p-3" onClick={() => setSel("")}>
          <div className="max-h-[92vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-lg font-black">{it.name}</div>
                <div className="text-xs text-slate-500">{it.category}{it.code ? " · " + it.code : ""}{it.supplier ? " · " + it.supplier : ""}</div>
              </div>
              <div className="shrink-0 text-right"><div className="text-2xl font-black">{fmt(it.stock)}</div><div className="text-xs text-slate-400">{it.unit}{it.minLevel > 0 ? " · min " + fmt(it.minLevel) : ""}</div></div>
            </div>

            <div>
              <div className="mb-1 text-sm font-black">Batch / lot</div>
              {det.batches.length === 0 && <div className="text-xs text-slate-400">No batches</div>}
              {det.batches.map((b: any) => (
                <div key={b.id} className="mb-1 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                  <div>
                    <div>{b.lotNo || "No lot"} · baki <b>{fmt(b.qtyLeft)}</b></div>
                    <div className={"text-xs " + (b.expiryDate && b.expiryDate < td ? "font-semibold text-rose-600" : "text-slate-400")}>{b.expiryDate ? "Expiry " + b.expiryDate + (b.expiryDate < td ? " (expired)" : "") : "No expiry"}</div>
                  </div>
                  {det.canManage && <button className="text-xs font-bold text-rose-600 underline" onClick={() => { const k = window.confirm("Write off as expired? (Cancel to record as Waste)") ? "EXPIRED" : "WASTE"; stock({ action: "DISCARD_BATCH", batchId: b.id, kind: k }, "Batch discarded"); }}>Discard</button>}
                </div>
              ))}
            </div>

            {det.canManage && (
              <>
                <div className={box + "border-emerald-200 bg-emerald-50/50"}>
                  <div className="text-sm font-black">Stock in</div>
                  <div className="grid grid-cols-2 gap-2 min-[900px]:grid-cols-3">
                    <input className={ui.field} type="number" placeholder="Qty" value={fin.qty} onChange={(e) => setFin({ ...fin, qty: e.target.value })} />
                    <input className={ui.field} placeholder="Lot no" value={fin.lotNo} onChange={(e) => setFin({ ...fin, lotNo: e.target.value })} />
                    <input className={ui.field + " col-span-2 min-[900px]:col-span-1"} type="date" value={fin.expiryDate} onChange={(e) => setFin({ ...fin, expiryDate: e.target.value })} />
                    <input className={ui.field} type="number" placeholder="Cost/unit" value={fin.costPerUnit} onChange={(e) => setFin({ ...fin, costPerUnit: e.target.value })} />
                    <input className={ui.field + " col-span-2"} placeholder="Supplier / note" value={fin.supplier} onChange={(e) => setFin({ ...fin, supplier: e.target.value })} />
                  </div>
                  <button disabled={busy || !num(fin.qty)} className={ui.btn + " !rounded-full !px-6"} onClick={async () => {
                    const body: any = { action: "IN", qty: Number(fin.qty) };
                    if (fin.lotNo) body.lotNo = fin.lotNo; if (fin.expiryDate) body.expiryDate = fin.expiryDate;
                    if (num(fin.costPerUnit) !== undefined) body.costPerUnit = num(fin.costPerUnit); if (fin.supplier) body.supplier = fin.supplier;
                    const j = await stock(body, "Stock added"); if (j) setFin({ qty: "", lotNo: "", expiryDate: "", costPerUnit: "", supplier: "", note: "" });
                  }}>Stock add</button>
                </div>

                <div className={box + "border-slate-200"}>
                  <div className="text-sm font-black">Khoroch / waste</div>
                  <div className="grid grid-cols-3 gap-2">
                    <input className={ui.field} type="number" placeholder="Qty" value={fout.qty} onChange={(e) => setFout({ ...fout, qty: e.target.value })} />
                    <input className={ui.field + " col-span-2"} placeholder="Note" value={fout.note} onChange={(e) => setFout({ ...fout, note: e.target.value })} />
                  </div>
                  <div className="flex gap-2">
                    <button disabled={busy || !num(fout.qty)} className={ui.btn + " !rounded-full !px-6"} onClick={async () => { const j = await stock({ action: "USE", qty: Number(fout.qty), note: fout.note || null }, "Expense recorded"); if (j) setFout({ qty: "", note: "" }); }}>Use</button>
                    <button disabled={busy || !num(fout.qty)} className={ui.btnGhost + " !rounded-full"} onClick={async () => { const j = await stock({ action: "WASTE", qty: Number(fout.qty), note: fout.note || null }, "Waste recorded"); if (j) setFout({ qty: "", note: "" }); }}>Waste</button>
                  </div>
                </div>

                <div className={box + "border-slate-200"}>
                  <div className="text-sm font-black">Physical count</div>
                  <div className="flex gap-2">
                    <input className={ui.field} type="number" placeholder={"Actual count (" + it.unit + ")"} value={counted} onChange={(e) => setCounted(e.target.value)} />
                    <button disabled={busy || counted === ""} className={ui.btn + " !rounded-full whitespace-nowrap"} onClick={async () => { const j = await stock({ action: "COUNT", counted: Number(counted) }, "Count adjusted"); if (j) setCounted(""); }}>Adjust</button>
                  </div>
                </div>
              </>
            )}

            <div className={box + "border-slate-200"}>
              <div className="text-sm font-black">Kon test-e koto khoroch</div>
              {det.mappings.length === 0 && <div className="text-xs text-slate-400">No mapping. With a mapping, stock is deducted automatically when a lab result is entered.</div>}
              {det.mappings.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between text-sm">
                  <span>{m.testName} <span className="text-slate-400">× {fmt(m.qtyPerTest)} {it.unit}</span></span>
                  {det.canManage && <button className="text-xs font-bold text-rose-600 underline" onClick={() => delMap(m.id)}>x</button>}
                </div>
              ))}
              {det.canManage && (
                <div className="grid grid-cols-6 gap-2">
                  <select className={ui.field + " col-span-3"} value={mp.testId} onChange={(e) => setMp({ ...mp, testId: e.target.value })}>
                    <option value="">Test nirbachon</option>
                    {tests.map((t: any) => <option key={t.id} value={t.id}>{t.name || t.testName || t.id}</option>)}
                  </select>
                  <input className={ui.field + " col-span-2"} type="number" placeholder={"Qty/test"} value={mp.qty} onChange={(e) => setMp({ ...mp, qty: e.target.value })} />
                  <button disabled={busy || !mp.testId || !num(mp.qty)} className={ui.btn + " col-span-1 !px-0"} onClick={addMap}>Add</button>
                </div>
              )}
            </div>

            {det.canManage && ed && (
              <div className={box + "border-slate-200"}>
                <div className="text-sm font-black">Item edit</div>
                <input className={ui.field} value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} />
                <div className="grid grid-cols-3 gap-2">
                  <input className={ui.field} placeholder="Unit" value={ed.unit} onChange={(e) => setEd({ ...ed, unit: e.target.value })} />
                  <input className={ui.field} type="number" placeholder="Min level" value={ed.minLevel} onChange={(e) => setEd({ ...ed, minLevel: e.target.value })} />
                  <input className={ui.field} type="number" placeholder="Cost/unit" value={ed.costPerUnit} onChange={(e) => setEd({ ...ed, costPerUnit: e.target.value })} />
                </div>
                <input className={ui.field} placeholder="Supplier" value={ed.supplier} onChange={(e) => setEd({ ...ed, supplier: e.target.value })} />
                <div className="flex gap-2">
                  <button disabled={busy || ed.name.trim().length < 2} className={ui.btn + " !rounded-full !px-6"} onClick={saveEdit}>Save</button>
                  <button className="rounded-full border border-rose-200 px-4 text-sm text-rose-600" onClick={async () => { if (confirm("Item inactive korben? (history thakbe)")) { await call("/api/diagnostic/inventory/" + sel, "PATCH", { isActive: false }); setSel(""); load(); } }}>Inactive</button>
                </div>
              </div>
            )}

            <div>
              <div className="mb-1 text-sm font-black">History</div>
              {det.moves.length === 0 && <div className="text-xs text-slate-400">No history</div>}
              {det.moves.map((m: any) => (
                <div key={m.id} className="flex items-center justify-between border-b border-slate-100 py-1.5 text-xs">
                  <div className="min-w-0">
                    <span className={"font-semibold " + (MV[m.type] || "")}>{m.type}</span> {fmt(m.qty)} {m.note ? <span className="text-slate-400">· {m.note}</span> : null}
                    <div className="text-[11px] text-slate-400">{new Date(m.createdAt).toLocaleString("en-GB")}</div>
                  </div>
                  <div className="shrink-0 text-slate-500">bal {fmt(m.balanceAfter)}</div>
                </div>
              ))}
            </div>
            <button className={ui.btnGhost + " !rounded-full"} onClick={() => setSel("")}>Bondho</button>
          </div>
        </div>
      )}
    </div>
  );
}
