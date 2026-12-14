"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Building2, Plus, Pencil, FilePlus2, Power, Loader2, Receipt, Wallet, FileClock, ChevronRight } from "lucide-react";

const taka = (n: any) => `৳${Math.round(Number(n)).toLocaleString("en-US")}`;
const dhaka = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const blank = () => ({ id: "", name: "", kind: "CORPORATE", contactName: "", phone: "", email: "", address: "", binNo: "", discountPercent: "0", creditLimit: "", termDays: "30" });
const ST: Record<string, string> = { OPEN: "bg-blue-50 text-blue-700", PARTIAL: "bg-amber-50 text-amber-700", PAID: "bg-emerald-50 text-emerald-700", VOID: "bg-slate-100 text-slate-500" };

export default function CorporatePage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [invs, setInvs] = useState<any[]>([]);
  const [f, setF] = useState<any>(null);
  const [inv, setInv] = useState<any>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const [a, b] = await Promise.all([
      fetch("/api/diagnostic/corporate?all=1", { credentials: "include" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/diagnostic/corporate/invoices", { credentials: "include" }).then((r) => r.json()).catch(() => ({})),
    ]);
    setRows(a.rows || []); setInvs(b.rows || []);
  }
  useEffect(() => { if (user) load(); }, [user]);

  async function save() {
    setMsg("");
    const body: any = { ...f, discountPercent: Number(f.discountPercent || 0), termDays: Number(f.termDays || 0), creditLimit: f.creditLimit === "" ? null : Number(f.creditLimit) };
    delete body.id;
    const r = await fetch("/api/diagnostic/corporate" + (f.id ? `?id=${f.id}` : ""), { method: f.id ? "PATCH" : "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    setF(null); setMsg("✅ Saved"); load();
  }
  async function toggle(x: any) {
    await fetch(`/api/diagnostic/corporate?id=${x.id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !x.isActive }) });
    load();
  }
  async function createInv() {
    setMsg("");
    const r = await fetch("/api/diagnostic/corporate/invoices", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ corporateId: inv.corporateId, from: inv.from, to: inv.to, vatPercent: Number(inv.vatPercent || 0), sellerBin: inv.sellerBin || undefined, note: inv.note || undefined }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg("❌ " + (j.message || "Error"));
    window.location.href = `/diagnostic/corporate/invoices/${j.id}`;
  }

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const unbilledSum = rows.reduce((s, x) => s + Number(x.unbilled || 0), 0);
  const invoicedSum = rows.reduce((s, x) => s + Number(x.invoiced || 0), 0);
  const tiles = [
    { l: "Accounts", v: rows.length, ic: Building2, c: "from-blue-500 to-blue-600", bg: "from-blue-50 to-white" },
    { l: "Invoice hoyni", v: taka(unbilledSum), ic: FileClock, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white" },
    { l: "Invoice-e baki", v: taka(invoicedSum), ic: Wallet, c: "from-rose-400 to-pink-500", bg: "from-rose-50 to-white" },
  ];
  const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

  return (
    <div className="space-y-5">
      <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Building2 size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[28px] font-black tracking-tight">Corporate / Insurance Billing</h1>
          <p className="mt-1 max-w-xl text-sm text-blue-100">Reception-e &quot;Bill to&quot; select kore order, tarpor ekhan theke Tax Invoice banao.</p>
        </div>
        {!f && <button onClick={() => setF(blank())} className="relative inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[13px] font-black text-blue-800 shadow-lg transition hover:bg-blue-50"><Plus size={16} /> Notun Corporate / Insurance</button>}
      </div>

      <div className="grid grid-cols-3 gap-3 min-[900px]:gap-4">
        {tiles.map((t) => (
          <div key={t.l} className={`flex flex-col items-start gap-2 rounded-3xl border border-white bg-gradient-to-br ${t.bg} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-3 min-[900px]:p-4`}>
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${t.c}`}><t.ic size={21} /></span>
            <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[18px] font-black leading-tight text-slate-900 min-[900px]:text-[24px]">{t.v}</p></div>
          </div>
        ))}
      </div>

      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}

      {f && (
        <div className={CARD + " grid gap-3 min-[900px]:grid-cols-2"}>
          <div className="text-[17px] font-black text-slate-900 min-[900px]:col-span-2">{f.id ? "Edit" : "New"} account</div>
          <input className={ui.field} placeholder="Naam" value={f.name} onChange={set("name")} />
          <select className={ui.field} value={f.kind} onChange={set("kind")}><option value="CORPORATE">Corporate</option><option value="INSURANCE">Insurance</option></select>
          <input className={ui.field} placeholder="Contact person" value={f.contactName} onChange={set("contactName")} />
          <input className={ui.field} placeholder="Phone" value={f.phone} onChange={set("phone")} />
          <input className={ui.field} placeholder="Email" value={f.email} onChange={set("email")} />
          <input className={ui.field} placeholder="BIN" value={f.binNo} onChange={set("binNo")} />
          <input className={ui.field + " min-[900px]:col-span-2"} placeholder="Address" value={f.address} onChange={set("address")} />
          <input className={ui.field} inputMode="decimal" placeholder="Discount %" value={f.discountPercent} onChange={set("discountPercent")} />
          <input className={ui.field} inputMode="decimal" placeholder="Credit limit (khali = unlimited)" value={f.creditLimit} onChange={set("creditLimit")} />
          <input className={ui.field} inputMode="numeric" placeholder="Payment term (din)" value={f.termDays} onChange={set("termDays")} />
          <div className="flex gap-2 min-[900px]:col-span-2">
            <button onClick={save} className={ui.btn + " flex-1"}>Save</button>
            <button onClick={() => { setF(null); setMsg(""); }} className={ui.btnGhost}>Cancel</button>
          </div>
        </div>
      )}

      {inv && (
        <div className={CARD + " grid gap-3 border-2 !border-teal-400 min-[900px]:grid-cols-2"}>
          <div className="text-[17px] font-black text-slate-900 min-[900px]:col-span-2">Invoice: {inv.name}</div>
          <label className="text-xs font-bold text-slate-700">From<input type="date" className={ui.field + " mt-1"} value={inv.from} onChange={(e) => setInv({ ...inv, from: e.target.value })} /></label>
          <label className="text-xs font-bold text-slate-700">To<input type="date" className={ui.field + " mt-1"} value={inv.to} onChange={(e) => setInv({ ...inv, to: e.target.value })} /></label>
          <input className={ui.field} inputMode="decimal" placeholder="VAT % (0 = no VAT)" value={inv.vatPercent} onChange={(e) => setInv({ ...inv, vatPercent: e.target.value })} />
          <input className={ui.field} placeholder="Amader BIN (optional)" value={inv.sellerBin} onChange={(e) => setInv({ ...inv, sellerBin: e.target.value })} />
          <input className={ui.field + " min-[900px]:col-span-2"} placeholder="Note (optional)" value={inv.note} onChange={(e) => setInv({ ...inv, note: e.target.value })} />
          <div className="flex gap-2 min-[900px]:col-span-2">
            <button onClick={createInv} className={ui.btn + " flex-1"}>Invoice toiri koro</button>
            <button onClick={() => setInv(null)} className={ui.btnGhost}>Cancel</button>
          </div>
        </div>
      )}

      {rows.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No accounts yet</div>}
      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {rows.map((x) => (
          <div key={x.id} className={CARD + " !p-4 space-y-2 " + (x.isActive ? "" : "opacity-60")}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2"><b className="truncate text-slate-900">{x.name}</b><span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-700">{x.kind}</span></div>
                <div className="text-xs text-slate-500">{x.phone || ""} · Disc {x.discountPercent}% · {x.termDays} din term{x.creditLimit != null ? ` · Limit ${taka(x.creditLimit)}` : ""}</div>
              </div>
              <div className="shrink-0 text-right text-xs">
                <div>Invoice hoyni: <b className="text-rose-600">{taka(x.unbilled)}</b></div>
                <div>Invoice-e baki: <b className="text-amber-600">{taka(x.invoiced)}</b></div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2.5 text-xs font-bold">
              <button className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 text-teal-700" onClick={() => setInv({ corporateId: x.id, name: x.name, from: dhaka().slice(0, 8) + "01", to: dhaka(), vatPercent: "0", sellerBin: "", note: "" })}><FilePlus2 size={13} /> Invoice banao</button>
              <button className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-blue-700" onClick={() => setF({ id: x.id, name: x.name, kind: x.kind, contactName: x.contactName || "", phone: x.phone || "", email: x.email || "", address: x.address || "", binNo: x.binNo || "", discountPercent: String(x.discountPercent), creditLimit: x.creditLimit == null ? "" : String(x.creditLimit), termDays: String(x.termDays) })}><Pencil size={13} /> Edit</button>
              <button className={"inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 " + (x.isActive ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600")} onClick={() => toggle(x)}><Power size={13} /> {x.isActive ? "Off" : "On"}</button>
            </div>
          </div>
        ))}
      </div>

      <div className={CARD + " !p-4"}>
        <div className="mb-2 flex items-center gap-2 text-sm font-black text-slate-800"><Receipt size={16} className="text-teal-600" /> Invoices</div>
        {invs.length === 0 && <div className="text-xs text-slate-400">No invoices yet</div>}
        <div className="space-y-1.5">
          {invs.map((i) => (
            <Link key={i.id} href={`/diagnostic/corporate/invoices/${i.id}`} className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 p-2.5 text-sm transition hover:bg-slate-50">
              <span className="min-w-0 truncate"><b>{i.invoiceNo}</b> <span className="text-xs text-slate-500">· {i.corporate}</span></span>
              <span className="flex shrink-0 items-center gap-2"><span>{taka(i.total)}</span><span className={"rounded-full px-2 py-0.5 text-[10px] font-semibold " + ST[i.status]}>{i.status}</span><ChevronRight size={14} className="text-slate-300" /></span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
