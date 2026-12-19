"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import ReferrerPicker from "@/components/diagnostic/ReferrerPicker";
import { Search, X, Plus, UserPlus, Stethoscope, Briefcase, Wallet, FlaskConical, User, CheckCircle2, Package, Receipt, Phone, CalendarCheck } from "lucide-react";

type Patient = { id: string; patientNo: string; name: string; phone: string | null; age: number | null; ageUnit: string; gender: string | null };
type Test = { id: string; code: string; name: string; price: string; isActive: boolean; department: { name: string } | null };
type Ref = { id: string; name: string; type: string; degree: string | null };

const money = (v: any) => `৳${Math.round(Number(v) || 0).toLocaleString("en-IN")}`;
const METHODS = [["CASH", "Cash"], ["BKASH", "bKash"], ["NAGAD", "Nagad"], ["CARD", "Card"], ["BANK", "Bank"], ["OTHER", "Other"]];
const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";
const SEARCH = "h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 [color-scheme:light]";

function Step({ n, icon: Icon, title, hint, done, right }: { n: number; icon: any; title: string; hint?: string; done?: boolean; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg ${done ? "bg-gradient-to-br from-emerald-500 to-teal-500 shadow-emerald-500/25" : "bg-gradient-to-br from-blue-600 to-cyan-500 shadow-blue-500/25"}`}>
        {done ? <CheckCircle2 size={20} /> : <Icon size={20} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-black text-slate-900">{n}. {title}</p>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

function QuickAdd({ type, onAdded }: { type: "DOCTOR" | "AGENT"; onAdded: (r: Ref) => void }) {
  const [name, setName] = useState("");
  const [degree, setDegree] = useState("");
  const [busy, setBusy] = useState(false);
  const add = async () => {
    if (name.trim().length < 2) return;
    setBusy(true);
    const r = await fetch("/api/diagnostic/referrers", {
      method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
      body: JSON.stringify({ name: name.trim(), type, degree: degree.trim() || undefined }),
    });
    const d = await r.json();
    setBusy(false);
    if (d.success) { onAdded(d.referrer); setName(""); setDegree(""); }
  };
  return (
    <div className="mt-2 flex gap-2 rounded-2xl bg-slate-50 p-2">
      <input className={ui.field} placeholder={type === "DOCTOR" ? "New doctor name" : "New agent name"} value={name} onChange={(e) => setName(e.target.value)} />
      {type === "DOCTOR" && <input className={ui.field + " max-w-[140px]"} placeholder="Degree" value={degree} onChange={(e) => setDegree(e.target.value)} />}
      <button disabled={busy} onClick={add} className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white disabled:opacity-60"><Plus size={14} />Add</button>
    </div>
  );
}

export default function Reception() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const router = useRouter();

  const [tests, setTests] = useState<Test[]>([]);
  const [testsState, setTestsState] = useState<"loading" | "ready" | "error">("loading");
  const [refs, setRefs] = useState<Ref[]>([]);
  const [pq, setPq] = useState("");
  const [found, setFound] = useState<Patient[]>([]);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [np, setNp] = useState({ name: "", phone: "", age: "", ageUnit: "Y", gender: "", address: "" });
  const [tq, setTq] = useState("");
  const [cart, setCart] = useState<Test[]>([]);
  const [pkgs, setPkgs] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/diagnostic/packages", { credentials: "include" }).then((r) => r.json())
      .then((d) => d.success && setPkgs(d.packages.filter((p: any) => p.isActive)))
      .catch(() => {});
  }, []);
  function addPackage(p: any) {
    const have = new Set(cart.map((t) => t.id));
    const add: any[] = [];
    let fullList = 0, addedList = 0;
    for (const it of p.items) {
      const t: any = tests.find((x: any) => x.id === it.testId);
      if (!t) continue;
      fullList += Number(t.price);
      if (!have.has(t.id)) { add.push(t); addedList += Number(t.price); }
    }
    if (!add.length) return;
    const share = fullList > 0 ? (Number(p.price) * addedList) / fullList : 0;
    const extra = Math.max(0, Math.round(addedList - share));
    setCart([...cart, ...add]);
    setDiscount(String((Number(discount) || 0) + extra));
  }

  const [bookingId, setBookingId] = useState("");
  const [bk, setBk] = useState<any>(null);
  const [bkDone, setBkDone] = useState(false);
  useEffect(() => {
    try {
      const id = new URLSearchParams(window.location.search).get("booking");
      if (!id) return;
      setBookingId(id);
      fetch("/api/diagnostic/bookings/" + id, { credentials: "include" }).then((r) => r.json())
        .then((d) => d.success && setBk(d)).catch(() => {});
    } catch {}
  }, []);
  useEffect(() => {
    if (!bk || bkDone || !tests.length) return;
    setBkDone(true);
    const b = bk.booking;
    setIsNew(true);
    setNp({ name: b.name || "", phone: b.phone || "", age: b.age != null ? String(b.age) : "", ageUnit: "Y", gender: b.gender || "", address: b.address || "" });
    const ids = new Set<string>(bk.testIds);
    setCart(tests.filter((t: any) => ids.has(t.id)));
    let disc = 0;
    for (const pk of bk.packages || []) {
      const list = pk.testIds.reduce((a: number, tid: string) => a + Number(tests.find((t: any) => t.id === tid)?.price || 0), 0);
      disc += Math.max(0, Math.round(list - Number(pk.price)));
    }
    if (disc > 0) setDiscount(String(disc));
    setNote("Booking " + b.bookingNo + (b.homeCollection ? " (Home collection)" : "") + (b.note ? " - " + b.note : ""));
    setMsg("Booking " + b.bookingNo + " data loaded. If the patient already exists, search and select them.");
    fetch(`/api/diagnostic/patients?q=${encodeURIComponent(b.phone || "")}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const m = (d.patients || []).filter((x: any) => x.phone === b.phone);
        if (d.success && m.length === 1) { setPatient(m[0]); setMsg("Booking " + b.bookingNo + ": existing patient " + m[0].patientNo + " found and auto-selected."); }
      })
      .catch(() => {});
  }, [bk, bkDone, tests]);
  async function fetchOrderAndLink(url: string, init: RequestInit) {
    const r = await fetch(url, init);
    if (r.ok && bookingId) {
      try {
        const j = await r.clone().json();
        const oid = j?.order?.id || j?.id || j?.orderId;
        await fetch("/api/diagnostic/bookings/" + bookingId, {
          method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "COMPLETE", orderId: oid }),
        });
      } catch {}
    }
    return r;
  }
  const [doctorId, setDoctorId] = useState("");
  const [agentId, setAgentId] = useState("");
  const [corporateId, setCorporateId] = useState("");
  const [corps, setCorps] = useState<any[]>([]);
  useEffect(() => {
    router.prefetch("/diagnostic/orders");
    fetch("/api/diagnostic/corporate", { credentials: "include" }).then((r) => r.json()).then((j) => j.success && setCorps(j.rows)).catch(() => {});
  }, []);
  const [discount, setDiscount] = useState("");
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const loadTests = useCallback(() => {
    setTestsState("loading");
    fetch("/api/diagnostic/tests?active=1", { credentials: "include" })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok || !d.success) throw new Error(d.message || "load failed"); return d; })
      .then((d) => { setTests((d.tests || []).filter((t: Test) => t.isActive)); setTestsState("ready"); })
      .catch(() => setTestsState("error"));
  }, []);
  useEffect(() => {
    if (!user) return;
    loadTests();
    fetch("/api/diagnostic/referrers?nt=DOCTOR", { credentials: "include" }).then((r) => r.json())
      .then((d) => d.success && setRefs(d.referrers));
  }, [user]);

  useEffect(() => {
    if (!user || patient || pq.trim().length < 2) { setFound([]); return; }
    const t = setTimeout(() => {
      fetch(`/api/diagnostic/patients?q=${encodeURIComponent(pq.trim())}`, { credentials: "include" })
        .then((r) => r.json()).then((d) => d.success && setFound(d.patients));
    }, 150);
    return () => clearTimeout(t);
  }, [pq, user, patient]);

  const results = useMemo(() => {
    const q = tq.trim().toLowerCase();
    const inCart = new Set(cart.map((c) => c.id));
    if (!q) return tests.filter((t) => !inCart.has(t.id)).slice(0, 12);
    return tests.filter((t) => !inCart.has(t.id) && (t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q))).slice(0, 12);
  }, [tq, tests, cart]);

  const agents = refs.filter((r) => r.type !== "DOCTOR");

  const effPrice = (t: any) => {
    const v = prices[t.id];
    return v !== undefined && v !== "" && Number(v) >= 0 ? Number(v) : Number(t.price);
  };
  const subtotal = cart.reduce((s, t) => s + effPrice(t), 0);
  const disc = Math.min(Number(discount || 0), subtotal);
  const total = subtotal - disc;
  const paidN = Number(paid || 0);
  const due = total - paidN;

  // Corporate % discount auto-apply (only the auto part is adjusted; manual/package discount stays)
  const corpAuto = useRef(0);
  useEffect(() => {
    const c = corps.find((x: any) => x.id === corporateId);
    const pct = c ? Number(c.discountPercent) || 0 : 0;
    const next = Math.round((subtotal * pct) / 100);
    const prev = corpAuto.current;
    if (next === prev) return;
    corpAuto.current = next;
    setDiscount(String(Math.max(0, (Number(discount) || 0) - prev + next)));
  }, [corporateId, subtotal, corps]);

  const submit = async () => {
    setMsg("");
    if (!patient && !(isNew && np.name.trim().length >= 2)) return setMsg("Select a patient or enter a new patient name");
    if (cart.length === 0) return setMsg("Select at least one test");
    if (Number(discount || 0) > subtotal) return setMsg("Discount cannot exceed the subtotal");
    if (paidN > total) return setMsg("Paid amount cannot exceed the total");
    setSaving(true);
    const body: any = {
      testIds: cart.map((t) => t.id),
      referrerId: doctorId || null,
      agentId: agentId || null,
      corporateId: corporateId || null,
      discount: Number(discount || 0),
      paid: paidN, method,
      reference: reference || undefined,
      note: note || undefined,
    };
    const edited: Record<string, number> = {};
    cart.forEach((t) => { const p = effPrice(t); if (p !== Number(t.price)) edited[t.id] = p; });
    if (Object.keys(edited).length) body.prices = edited;
    if (patient) body.patientId = patient.id;
    else body.patient = {
      name: np.name, phone: np.phone || undefined, age: np.age ? Number(np.age) : undefined,
      ageUnit: np.ageUnit, gender: np.gender || undefined, address: np.address || undefined,
    };
    try {
      const r = await fetchOrderAndLink("/api/diagnostic/orders", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body),
      });
      const d = await r.json();
      if (r.ok) router.push(`/diagnostic/orders/${d.order.id}/memo`);
      else setMsg(d.message || "Failed");
    } catch { setMsg("Server error"); }
    setSaving(false);
  };

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;

  const patientDone = !!patient || (isNew && np.name.trim().length >= 2);
  const corp = corps.find((x: any) => x.id === corporateId);
  const Totals = (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between text-slate-600"><span>Subtotal ({cart.length} test{cart.length === 1 ? "" : "s"})</span><span className="font-bold text-slate-800">{money(subtotal)}</span></div>
      <div className="flex justify-between text-slate-600"><span>Discount</span><span className="font-bold text-rose-600">- {money(disc)}</span></div>
      <div className="flex justify-between border-t border-dashed border-slate-200 pt-2 text-[15px]"><span className="font-black text-slate-900">Total</span><span className="font-black text-slate-900">{money(total)}</span></div>
      <div className="flex justify-between text-slate-600"><span>Paid</span><span className="font-bold text-emerald-600">{money(paidN)}</span></div>
      <div className={`flex items-center justify-between rounded-2xl px-3 py-2 ${due > 0 ? "bg-rose-50" : "bg-emerald-50"}`}>
        <span className={`text-xs font-black uppercase tracking-wide ${due > 0 ? "text-rose-600" : "text-emerald-600"}`}>{due > 0 ? "Due" : "Fully paid"}</span>
        <span className={`text-lg font-black ${due > 0 ? "text-rose-600" : "text-emerald-600"}`}>{money(Math.max(due, 0))}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 pb-28 min-[900px]:pb-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <Receipt size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[30px] font-black tracking-tight">New Order</h1>
          <p className="mt-1 text-sm text-blue-100">Patient, tests, doctor and payment, all in one place.</p>
        </div>
      </div>

      {bk && (
        <div className="flex items-center gap-3 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <CalendarCheck size={18} className="shrink-0" />
          <p><b>Booking {bk.booking?.bookingNo}</b> — details loaded below. The booking is marked complete once this order is saved.</p>
        </div>
      )}

      <div className="grid gap-5 min-[900px]:grid-cols-[minmax(0,1fr)_380px] min-[900px]:items-start">
        <div className="space-y-5">
          <div className={CARD}>
            <Step n={1} icon={User} title="Patient" hint="Search an existing patient or add a new one" done={patientDone} />
            {patient ? (
              <div className="flex items-center justify-between rounded-2xl bg-emerald-50 p-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-base font-black text-white">{patient.name.charAt(0).toUpperCase()}</span>
                  <div>
                    <p className="text-sm font-black text-slate-900">{patient.name}</p>
                    <p className="text-xs text-slate-600">{patient.patientNo} • {patient.phone || "No phone"}{patient.age ? ` • ${patient.age}${patient.ageUnit}` : ""}</p>
                  </div>
                </div>
                <button onClick={() => { setPatient(null); setPq(""); }} className="rounded-full p-2 text-slate-500 hover:bg-white"><X size={18} /></button>
              </div>
            ) : isNew ? (
              <div className="space-y-3">
                <div><label className={ui.label}>Name *</label><input className={ui.field} value={np.name} onChange={(e) => setNp({ ...np, name: e.target.value })} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={ui.label}>Phone</label><input className={ui.field} value={np.phone} onChange={(e) => setNp({ ...np, phone: e.target.value })} /></div>
                  <div><label className={ui.label}>Gender</label>
                    <select className={ui.field} value={np.gender} onChange={(e) => setNp({ ...np, gender: e.target.value })}>
                      <option value="">--</option><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
                    </select></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={ui.label}>Age</label><input type="number" min="0" className={ui.field} value={np.age} onChange={(e) => setNp({ ...np, age: e.target.value })} /></div>
                  <div><label className={ui.label}>Unit</label>
                    <select className={ui.field} value={np.ageUnit} onChange={(e) => setNp({ ...np, ageUnit: e.target.value })}>
                      <option value="Y">Year</option><option value="M">Month</option><option value="D">Day</option>
                    </select></div>
                </div>
                <div><label className={ui.label}>Address</label><input className={ui.field} value={np.address} onChange={(e) => setNp({ ...np, address: e.target.value })} /></div>
                <button onClick={() => setIsNew(false)} className="text-xs font-bold text-blue-600">← Find existing patient</button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input className={SEARCH} placeholder="Phone, name or Patient ID..." value={pq} onChange={(e) => setPq(e.target.value)} />
                </div>
                {found.map((p) => (
                  <button key={p.id} onClick={() => { setPatient(p); setFound([]); }} className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-black text-blue-700">{p.name.charAt(0).toUpperCase()}</span>
                    <span className="min-w-0"><p className="truncate text-sm font-bold text-slate-900">{p.name}</p><p className="flex items-center gap-1 text-xs text-slate-500"><span>{p.patientNo}</span><span>•</span><Phone size={11} />{p.phone || "No phone"}</p></span>
                  </button>
                ))}
                <button onClick={() => setIsNew(true)} className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-100"><UserPlus size={16} /> New patient</button>
              </div>
            )}
          </div>

          <div className={CARD}>
            <Step n={2} icon={FlaskConical} title="Tests" hint={cart.length ? `${cart.length} selected` : "Search by name or code"} done={cart.length > 0}
              right={cart.length > 0 ? <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700">{money(subtotal)}</span> : undefined} />
            <div className="relative">
              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className={SEARCH} placeholder="Test name or code (CBC, MRI...)" value={tq} onChange={(e) => setTq(e.target.value)} />
            </div>
            {pkgs.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {pkgs.map((p: any) => (
                  <button key={p.id} type="button" onClick={() => addPackage(p)} className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 py-1.5 text-xs font-bold text-violet-700 transition hover:bg-violet-100">
                    <Package size={13} />{p.name} · {money(p.price)}
                  </button>
                ))}
              </div>
            )}
            {testsState === "loading" && <div className="mt-2 space-y-2" aria-label="Tests loading">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-slate-100" />)}</div>}
            {testsState === "error" && <p className="mt-2 text-xs font-semibold text-rose-600">Tests load hoyni. <button type="button" onClick={loadTests} className="underline">Abar try korun</button></p>}
            {testsState === "ready" && tests.length === 0 && <p className="mt-2 text-xs text-slate-500">Kono active test nai — Test Catalog-e price diye activate korun.</p>}
            {testsState === "ready" && tests.length > 0 && tq.trim() && results.length === 0 && <p className="mt-2 text-xs text-slate-500">Ei name/code-e active test pawa jayni.</p>}
            <div className="mt-2 space-y-2">
              {results.map((t) => (
                <button key={t.id} onClick={() => { setCart([...cart, t]); setTq(""); }}
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40">
                  <div><p className="text-sm font-bold text-slate-900">{t.name}</p><p className="text-xs text-slate-500">{t.code} • {t.department?.name || ""}</p></div>
                  <div className="flex items-center gap-2"><span className="text-sm font-black text-slate-900">{money(t.price)}</span><span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white"><Plus size={15} /></span></div>
                </button>
              ))}
            </div>
            {cart.length > 0 && (
              <div className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50">
                {cart.map((t, i) => (
                  <div key={t.id} className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-xs font-black text-slate-500 shadow-sm">{i + 1}</span><div><p className="text-sm font-semibold text-slate-900">{t.name}</p><p className="text-xs text-slate-500">{t.code}</p></div></div>
                    <div className="flex items-center gap-3"><span className="text-sm font-black text-slate-500">৳</span><input type="number" min="0" inputMode="decimal" value={prices[t.id] ?? String(Number(t.price))} onChange={(e) => setPrices((p) => ({ ...p, [t.id]: e.target.value }))} className={"w-24 rounded-lg border bg-white px-2 py-1 text-right text-sm font-black " + (effPrice(t) !== Number(t.price) ? "border-amber-400 text-amber-700" : "border-slate-200 text-slate-900")} />
                      <button onClick={() => setCart(cart.filter((c) => c.id !== t.id))} className="rounded-full p-1.5 text-red-500 hover:bg-red-50"><X size={16} /></button></div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={CARD}>
            <Step n={3} icon={Stethoscope} title="Referral" hint="Doctor name is printed on the memo" done={!!doctorId} />
            <label className={ui.label}>Referred by (Doctor)</label>
            <ReferrerPicker value={doctorId} onChange={(id: any) => setDoctorId(id)} />
            <QuickAdd type="DOCTOR" onAdded={(r) => { setRefs((x) => [...x, r]); setDoctorId(r.id); }} />

            {corps.length > 0 && (
              <div className="mt-6"><label className={ui.label}>Bill to</label><select className={ui.field} value={corporateId} onChange={(e) => setCorporateId(e.target.value)}>
                <option value="">Bill to: Patient (normal)</option>
                {corps.map((x: any) => <option key={x.id} value={x.id}>{x.name}{x.discountPercent > 0 ? ` (${x.discountPercent}% disc)` : ""}</option>)}
              </select></div>
            )}
            <div className="mt-5 flex items-center gap-2">
              <Briefcase size={14} className="text-slate-400" />
              <label className="text-xs font-bold text-slate-700">Agent (optional)</label>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">Not printed on memo</span>
            </div>
            <select className={ui.field + " mt-1.5"} value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              <option value="">No agent</option>
              {agents.map((r) => <option key={r.id} value={r.id}>{r.name} • {r.type}</option>)}
            </select>
            <QuickAdd type="AGENT" onAdded={(r) => { setRefs((x) => [...x, r]); setAgentId(r.id); }} />
          </div>
        </div>

        <aside className="space-y-5 min-[900px]:sticky min-[900px]:top-24">
          <div className={CARD}>
            <Step n={4} icon={Wallet} title="Payment" />
            <div className="grid grid-cols-2 gap-3">
              <div><label className={ui.label}>Discount (৳)</label><input type="number" min="0" className={ui.field} value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
              <div><label className={ui.label}>Paid (৳)</label><input type="number" min="0" className={ui.field} value={paid} onChange={(e) => setPaid(e.target.value)} /></div>
            </div>
            {corp && Number(corp.discountPercent) > 0 && <p className="mt-2 text-[11px] font-semibold text-violet-600">{corp.name}: {corp.discountPercent}% corporate discount applied automatically.</p>}
            <button onClick={() => setPaid(String(total))} className="mt-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100">Full paid ({money(total)})</button>
            <label className={ui.label + " mt-4"}>Method</label>
            <div className="flex flex-wrap gap-2">
              {METHODS.map(([k, l]) => (
                <button key={k} type="button" onClick={() => setMethod(k)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${method === k ? "bg-blue-600 text-white shadow" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>{l}</button>
              ))}
            </div>
            <div className="mt-3"><label className={ui.label}>Trx ID / Ref</label><input className={ui.field} value={reference} onChange={(e) => setReference(e.target.value)} /></div>
            <div className="mt-3"><label className={ui.label}>Note</label><input className={ui.field} value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </div>

          <div className={CARD + " hidden min-[900px]:block"}>
            <p className="mb-3 flex items-center gap-2 text-[15px] font-black text-slate-900"><Receipt size={17} className="text-blue-600" />Bill summary</p>
            {Totals}
            {msg && <p className="mt-3 rounded-xl bg-red-50 p-2.5 text-xs font-semibold text-red-600">{msg}</p>}
            <button disabled={saving} onClick={submit} className={ui.btn + " mt-4 w-full py-3.5 text-base"}>{saving ? "Saving..." : "Save & Print Memo"}</button>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/60 bg-white/90 p-3 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl min-[900px]:hidden">
        <div className="mx-auto max-w-2xl">
          {msg && <p className="mb-2 rounded-xl bg-red-50 p-2 text-xs font-semibold text-red-600">{msg}</p>}
          <div className="mb-2 flex justify-between text-xs text-slate-600">
            <span>Subtotal {money(subtotal)}</span><span>Disc {money(disc)}</span>
            <span className="font-black text-slate-900">Total {money(total)}</span>
            <span className={due > 0 ? "font-black text-red-600" : "font-black text-emerald-600"}>Due {money(Math.max(due, 0))}</span>
          </div>
          <button disabled={saving} onClick={submit} className={ui.btn + " w-full py-3.5 text-base"}>{saving ? "Saving..." : "Save & Print Memo"}</button>
        </div>
      </div>
    </div>
  );
}
