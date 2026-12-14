"use client";

import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import HistoryPanel from "@/components/diagnostic/HistoryPanel";
import RefundButton from "@/components/diagnostic/RefundButton";
import CancelOrderButton from "@/components/diagnostic/CancelOrderButton";
import { Pencil, Printer, X, Plus, Search, ArrowLeft, Receipt, Wallet, CheckCircle2, AlertCircle, FlaskConical } from "lucide-react";
import { CARD, PageHead, Tiles, Sheet } from "@/components/diagnostic/dashboard/PageKit";

type Ref = { id: string; name: string; type: string; degree: string | null };
type Test = { id: string; code: string; name: string; price: string };
type CartItem = { id: string; code: string; name: string; price: number };

const taka = (n: any) => `৳${Number(n)}`;

export default function OrderDetail() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const { id } = useParams<{ id: string }>();

  const [o, setO] = useState<any>(null);
  const [err, setErr] = useState("");
  const [refs, setRefs] = useState<Ref[]>([]);
  const [allTests, setAllTests] = useState<Test[]>([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<Record<string, any>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [tq, setTq] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [hk, setHk] = useState(0);

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/orders/${id}`, { credentials: "include" });
    const d = await r.json();
    if (d.success) setO(d.order); else setErr(d.message || "Failed");
  }, [id]);

  useEffect(() => {
    if (!user) return;
    load();
    fetch("/api/diagnostic/referrers", { credentials: "include" }).then((r) => r.json()).then((d) => d.success && setRefs(d.referrers));
    fetch("/api/diagnostic/tests", { credentials: "include" }).then((r) => r.json())
      .then((d) => d.success && setAllTests(d.tests.filter((t: any) => t.isActive)));
  }, [user, load]);

  const locked = useMemo(() => !!o && o.items.some((i: any) => i.status !== "PENDING"), [o]);
  const results = useMemo(() => {
    const q = tq.trim().toLowerCase();
    if (!q) return [];
    const have = new Set(cart.map((c) => c.id));
    return allTests.filter((t) => !have.has(t.id) && (t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q))).slice(0, 8);
  }, [tq, allTests, cart]);

  const openEdit = () => {
    const p = o.patient;
    setF({
      name: p.name, phone: p.phone || "", age: p.age ?? "", ageUnit: p.ageUnit, gender: p.gender || "", address: p.address || "",
      referrerId: o.referrerId || "", agentId: o.agentId || "", discount: String(Number(o.discount)), note: o.note || "", reason: "",
    });
    setCart(o.items.map((i: any) => ({ id: i.testId, code: i.testCode, name: i.testName, price: Number(i.price) })));
    setTq(""); setMsg(""); setOpen(true);
  };
  const set = (k: string, v: any) => setF((x) => ({ ...x, [k]: v }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true); setMsg("");
    const body: any = {
      reason: f.reason,
      patient: {
        name: f.name, phone: f.phone || null, age: f.age === "" ? null : Number(f.age),
        ageUnit: f.ageUnit, gender: f.gender || null, address: f.address || null,
      },
      referrerId: f.referrerId || null,
      note: f.note || null,
    };
    if (isOwner) {
      body.agentId = f.agentId || null;
      body.discount = Number(f.discount || 0);
      if (!locked) body.testIds = cart.map((c) => c.id);
    }
    const res = await fetch(`/api/diagnostic/orders/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body),
    });
    const d = await res.json();
    setSaving(false);
    if (res.ok) { setOpen(false); load(); setHk((k) => k + 1); } else setMsg(d.message || "Failed");
  };

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!o) return <p className="p-6 text-slate-500">Loading...</p>;

  const doctors = refs.filter((r) => r.type === "DOCTOR");
  const agents = refs.filter((r) => r.type !== "DOCTOR");
  const dueN = Number(o.due) > 0;
  const lbl = "mb-2 text-[11px] font-black uppercase tracking-[.15em] text-slate-400";
  const chip = "flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30";

  return (
    <div className="space-y-4">
      <PageHead title={o.orderNo} icon={Receipt} sub={<>{new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} • {o.status} • {o.payStatus}</>}>
        <Link href="/diagnostic/orders" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Orders</Link>
        <Link href={`/diagnostic/orders/${id}/memo`} className={chip}><Printer size={15} /> Memo</Link>
        <Link href={`/diagnostic/orders/${id}/labels`} className={chip}><Printer size={15} /> Labels</Link>
        {o.items.some((i: any) => i.status === "VERIFIED" || i.status === "APPROVED") && (
          <Link href={`/diagnostic/orders/${id}/report`} className={chip}><Printer size={15} /> Report</Link>
        )}
        {o.status !== "CANCELLED" && <button onClick={openEdit} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><Pencil size={15} /> Edit</button>}
      </PageHead>

      {isOwner && o.status !== "CANCELLED" && (
        <div className="flex flex-wrap gap-2">
          <RefundButton orderId={id} paid={Number(o.paid)} onDone={() => window.location.reload()} />
          <CancelOrderButton orderId={id} orderNo={o.orderNo} paid={Number(o.paid)} onDone={() => window.location.reload()} />
        </div>
      )}

      <Tiles items={[
        { l: "Total", v: taka(o.total), ic: Receipt, tone: "blue" },
        { l: "Paid", v: taka(o.paid), ic: CheckCircle2, tone: "green" },
        { l: "Due", v: taka(o.due), ic: dueN ? AlertCircle : Wallet, tone: dueN ? "rose" : "green" },
        { l: "Tests", v: o.items.length, ic: FlaskConical, tone: "violet" },
      ]} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={CARD}>
          <p className={lbl}>Patient</p>
          <p className="text-base font-black text-slate-900">{o.patient.name}</p>
          <p className="text-sm text-slate-600">{o.patient.patientNo} • {o.patient.phone || "No phone"}</p>
          <p className="text-sm text-slate-600">{o.patient.age ? `${o.patient.age}${o.patient.ageUnit}` : "-"} • {o.patient.gender || "-"}</p>
          {o.patient.address && <p className="text-sm text-slate-600">{o.patient.address}</p>}
        </div>
        <div className={CARD}>
          <p className={lbl}>Referral</p>
          <p className="text-sm"><b>Doctor:</b> {o.referrer ? `${doctorLabel(o.referrer, { degree: false })}${o.referrer.degree ? ` (${o.referrer.degree})` : ""}` : "Self"}</p>
          <p className="mt-1 text-sm"><b>Agent:</b> {o.agent ? o.agent.name : "None"} <span className="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">internal</span></p>
          {o.note && <p className="mt-2 text-sm text-slate-600">Note: {o.note}</p>}
        </div>
      </div>

      <div className={CARD}>
        <p className={lbl}>Tests</p>
        <div className="space-y-2">
          {o.items.map((i: any) => (
            <div key={i.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3">
              <div className="min-w-0"><p className="text-sm font-semibold text-slate-900">{i.testName}</p><p className="text-xs text-slate-500">{i.testCode} • {i.status}</p></div>
              <p className="shrink-0 text-sm font-black">{taka(i.price)}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{taka(o.subtotal)}</span></p>
          <p className="flex justify-between"><span>Discount</span><span>{taka(o.discount)}</span></p>
          <p className="flex justify-between font-black"><span>Total</span><span>{taka(o.total)}</span></p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={CARD}>
          <p className={lbl}>Payments</p>
          {o.payments.length === 0 && <p className="text-sm text-slate-500">No payments yet.</p>}
          {o.payments.map((p: any) => (
            <p key={p.id} className="flex justify-between py-1 text-sm">
              <span>{new Date(p.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" })} • {p.method}</span>
              <b>{taka(p.amount)}</b>
            </p>
          ))}
        </div>
        {isOwner && (
          <div className={CARD}>
            <p className={lbl}>Commission (internal)</p>
            {(!o.commissions || o.commissions.length === 0) && <p className="text-sm text-slate-500">No commission.</p>}
            {o.commissions?.map((c: any) => (
              <p key={c.id} className="flex items-center justify-between py-1 text-sm">
                <span>{c.referrer.name} <span className="text-xs text-slate-400">({c.role})</span></span>
                <span><b>{taka(c.amount)}</b> <span className={`ml-1 ${ui.pill} ${c.status === "PAID" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{c.status}</span></span>
              </p>
            ))}
          </div>
        )}
      </div>

      <div className={CARD}>
        <p className={lbl}>Edit History</p>
        <HistoryPanel entity="ORDER" entityId={id} refreshKey={hk} />
      </div>

      {open && (
        <Sheet title={`Edit ${o.orderNo}`} onClose={() => setOpen(false)}>
          <form onSubmit={save} className="space-y-3">
            {msg && <p className="rounded-xl bg-red-50 p-2 text-sm font-semibold text-red-600">{msg}</p>}

            <p className={lbl}>Patient</p>
            <div><label className={ui.label}>Naam</label><input className={ui.field} value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0"><label className={ui.label}>Phone</label><input className={ui.field} value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
              <div className="min-w-0"><label className={ui.label}>Gender</label>
                <select className={ui.field} value={f.gender} onChange={(e) => set("gender", e.target.value)}>
                  <option value="">--</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
                </select></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="min-w-0"><label className={ui.label}>Age</label><input type="number" min="0" className={ui.field} value={f.age} onChange={(e) => set("age", e.target.value)} /></div>
              <div className="min-w-0"><label className={ui.label}>Unit</label>
                <select className={ui.field} value={f.ageUnit} onChange={(e) => set("ageUnit", e.target.value)}>
                  <option value="Y">Year</option><option value="M">Month</option><option value="D">Day</option>
                </select></div>
            </div>
            <div><label className={ui.label}>Address</label><input className={ui.field} value={f.address} onChange={(e) => set("address", e.target.value)} /></div>

            <p className={lbl + " pt-2"}>Referral</p>
            <div><label className={ui.label}>Doctor</label>
              <select className={ui.field} value={f.referrerId} onChange={(e) => set("referrerId", e.target.value)}>
                <option value="">Self / None</option>
                {doctors.map((r) => <option key={r.id} value={r.id}>{doctorLabel(r, { degree: false })}{r.degree ? ` (${r.degree})` : ""}</option>)}
              </select></div>
            {isOwner && (
              <div><label className={ui.label}>Agent (not printed on memo)</label>
                <select className={ui.field} value={f.agentId} onChange={(e) => set("agentId", e.target.value)}>
                  <option value="">No agent</option>
                  {agents.map((r) => <option key={r.id} value={r.id}>{r.name} • {r.type}</option>)}
                </select></div>
            )}

            {isOwner && (
              <>
                <p className={lbl + " pt-2"}>Tests and Discount</p>
                {locked ? (
                  <p className="rounded-xl bg-amber-50 p-2 text-xs font-semibold text-amber-700">Sample collection has started; tests can no longer be changed.</p>
                ) : (
                  <>
                    <div className="relative">
                      <Search size={16} className="absolute left-3.5 top-3.5 text-slate-400" />
                      <input className={ui.field + " pl-10"} placeholder="Add test..." value={tq} onChange={(e) => setTq(e.target.value)} />
                    </div>
                    {results.map((t) => (
                      <button type="button" key={t.id} onClick={() => { setCart([...cart, { id: t.id, code: t.code, name: t.name, price: Number(t.price) }]); setTq(""); }}
                        className="flex w-full items-center justify-between rounded-xl border border-slate-200 p-2.5 text-left">
                        <span className="text-sm font-semibold">{t.name}</span><span className="flex items-center gap-1 text-sm font-black">{taka(t.price)} <Plus size={14} className="text-blue-600" /></span>
                      </button>
                    ))}
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                      {cart.map((t) => (
                        <div key={t.id} className="flex items-center justify-between p-2.5">
                          <span className="text-sm font-semibold">{t.name}</span>
                          <span className="flex items-center gap-3"><b className="text-sm">{taka(t.price)}</b>
                            <button type="button" disabled={cart.length === 1} onClick={() => setCart(cart.filter((c) => c.id !== t.id))}><X size={15} className="text-red-500" /></button></span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
                <div><label className={ui.label}>Discount (৳)</label><input type="number" min="0" className={ui.field} value={f.discount} onChange={(e) => set("discount", e.target.value)} /></div>
              </>
            )}

            <div><label className={ui.label}>Note</label><input className={ui.field} value={f.note} onChange={(e) => set("note", e.target.value)} /></div>
            <div className="rounded-2xl bg-amber-50 p-3">
              <label className="mb-1.5 block text-xs font-black text-amber-800">Reason for edit (required) *</label>
              <input required minLength={3} className={ui.field} placeholder="e.g. patient name was wrong" value={f.reason} onChange={(e) => set("reason", e.target.value)} />
            </div>
            <button disabled={saving} className={ui.btn + " w-full"}>{saving ? "Saving..." : "Save changes"}</button>
          </form>
        </Sheet>
      )}
    </div>
  );
}
