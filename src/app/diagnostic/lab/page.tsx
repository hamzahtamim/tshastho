"use client";

import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import SnippetArea from "@/components/diagnostic/SnippetArea";
import { Search, X, Plus, Droplets, ShieldCheck, Pencil, Trash2, FlaskConical, ClipboardList, FileText, CheckCircle2, Zap, FileCheck } from "lucide-react";

const TABS: [string, string][] = [
  ["PENDING", "Sample"],
  ["SAMPLE_COLLECTED", "Result entry"],
  ["RESULT_ENTERED", "Verify"],
  ["VERIFIED", "Done"],
];
const TAB_UI: Record<string, { ic: any; c: string; bg: string; hint: string }> = {
  PENDING: { ic: Droplets, c: "from-sky-400 to-blue-500", bg: "from-sky-50 to-white", hint: "Waiting for sample" },
  SAMPLE_COLLECTED: { ic: ClipboardList, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white", hint: "Enter results" },
  RESULT_ENTERED: { ic: ShieldCheck, c: "from-violet-400 to-purple-500", bg: "from-violet-50 to-white", hint: "Pathologist verify" },
  VERIFIED: { ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white", hint: "Report ready" },
};

type Row = { text?: boolean; tx?: string; name: string; unit: string; value: string; low: string; high: string; group?: string; ranges?: any[] | null; ref?: string | null; opts?: string[] | null; normal?: string[] | null };

const yearsOf = (p: any) => {
  const a = Number(p.age);
  if (!Number.isFinite(a)) return null;
  return p.ageUnit === "M" ? a / 12 : p.ageUnit === "D" ? a / 365 : a;
};
const pickRange = (t: any, p: any) => {
  const y = yearsOf(p);
  const sex = p?.gender === "MALE" ? "M" : p?.gender === "FEMALE" ? "F" : null;
  if (Array.isArray(t.r)) {
    const m = t.r.find((x: any) => (!x.s || x.s === sex) && (x.a1 == null || y === null || y >= x.a1) && (x.a2 == null || y === null || y < x.a2));
    if (m) return { low: m.low ?? "", high: m.high ?? "" };
  }
  return { low: t.low ?? "", high: t.high ?? "" };
};

const num = (v: any) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};
import { isCritical } from "@/lib/diagnostic/critical";

const rowFlag = (r: any) => {
  if (Array.isArray(r.normal) && r.normal.length) {
    const v = String(r.value ?? "").trim();
    if (!v) return null;
    return r.normal.some((n: string) => n.toLowerCase() === v.toLowerCase()) ? "N" : "A";
  }
  return flagOf(r.value, r.low, r.high);
};
const flagOf = (value: any, low: any, high: any) => {
  const v = num(value), l = num(low), h = num(high);
  if (v === null || (l === null && h === null)) return null;
  if (l !== null && v < l) return "L";
  if (h !== null && v > h) return "H";
  return "N";
};
const flagCls = (f: string | null) =>
  f === "H" ? "bg-red-50 text-red-600" : f === "L" ? "bg-amber-50 text-amber-700" : f === "N" ? "bg-emerald-50 text-emerald-700" : "";
const ageText = (p: any) => (p?.age ? `${p.age}${p.ageUnit}` : "-");

const suggest = (rows: Row[]) => {
  const f = (re: RegExp) => {
    const r = rows.find((x) => re.test(x.name));
    return r && r.value.trim() ? rowFlag(r) : null;
  };
  const out: string[] = [];
  const hb = f(/haemoglobin|hemoglobin|\bhb\b/i), mcv = f(/\bmcv\b/i), wbc = f(/total wbc|wbc count/i), plt = f(/platelet count/i);
  if (hb === "L" && mcv === "L") out.push("Microcytic hypochromic anaemia picture. Suggest serum ferritin / iron studies and clinical correlation.");
  else if (hb === "L") out.push("Anaemia. Clinical correlation and further evaluation advised.");
  if (wbc === "H") out.push("Leukocytosis. Clinical correlation advised (infection / inflammation).");
  if (wbc === "L") out.push("Leukopenia. Clinical correlation and repeat advised.");
  if (plt === "L") out.push("Thrombocytopenia. Clinical correlation and repeat count advised.");
  if (plt === "H") out.push("Thrombocytosis. Clinical correlation advised.");
  return out;
};

const STATUS_CHIP: Record<string, string> = {
  PENDING: "bg-sky-50 text-sky-700", SAMPLE_COLLECTED: "bg-amber-50 text-amber-700", RESULT_ENTERED: "bg-violet-50 text-violet-700",
  VERIFIED: "bg-emerald-50 text-emerald-700", APPROVED: "bg-emerald-50 text-emerald-700",
};
const label = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export default function LabPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [tab, setTab] = useState("PENDING");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(true);
  const [toast, setToast] = useState("");

  const [open, setOpen] = useState<any>(null);
  const [rows, setRows] = useState<Row[]>([]);
  // Auto-fill from analyzer when an item is opened (only empty fields; user still saves)
  useEffect(() => {
    if (!open?.id) return;
    const st = String(open.status || "");
    if (st === "VERIFIED" || st === "APPROVED") return;
    let dead = false;
    fetch(`/api/diagnostic/analyzers/for-item?itemId=${open.id}`).then((r) => r.json()).then((j) => {
      if (dead || !j?.success || !j.values?.length) return;
      const find = (rn: string) => j.values.find((x: any) => String(x.rowName).trim().toLowerCase() === String(rn).trim().toLowerCase());
      setRows((rs) => rs.map((r) => { const v = find(r.name); return v && !String(r.value ?? "").trim() ? { ...r, value: String(v.value) } : r; }));
      setMsg("Machine result received and filled in. Review, then Save.");
    }).catch(() => {});
    return () => { dead = true; };
  }, [open?.id]);
  const [interp, setInterp] = useState("");
  const [saveTpl, setSaveTpl] = useState(false);
  const [reason, setReason] = useState("");
  const [informedTo, setInformedTo] = useState("");
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [signers, setSigners] = useState<any[]>([]);
  const [techId, setTechId] = useState("");
  const [vItem, setVItem] = useState<any>(null);
  const [pathId, setPathId] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/diagnostic/lab/worklist?status=${tab}&q=${encodeURIComponent(q.trim())}`, { credentials: "include" });
      const d = await r.json();
      if (d.success) { setItems(d.items); setCounts(d.counts); }
    } catch {}
    setBusy(false);
  }, [tab, q]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [user, load, q]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/signers", { credentials: "include" }).then((r) => r.json()).then((d) => d.success && setSigners(d.signers)).catch(() => {});
  }, [user]);

  const defSigner = (role: string) => (signers.find((s: any) => s.role === role && s.isDefault) || signers.find((s: any) => s.role === role))?.id || "";
  const isImg = (it: any) => /(^|[^A-Za-z])(USG|ULTRASOUND|ULTRASONO\w*|SONO\w*|ECHO\w*|X-?RAY|CT|MRI|MAMMO\w*|DOPPLER|DEXA)([^A-Za-z]|$)/i.test(String(it?.testName || "")) || /^(USG|ECHO|XR|XRAY|CT|MR|MAM|DEXA)/i.test(String(it?.testCode || ""));
  const vImg = !!vItem && isImg(vItem);
  const vRoles = vImg ? ["RADIOLOGIST", "SONOLOGIST", "CARDIOLOGIST", "PATHOLOGIST", "MEDICAL_OFFICER"] : ["PATHOLOGIST"];
  const defVer = (it: any) => isImg(it) ? (["RADIOLOGIST", "SONOLOGIST", "CARDIOLOGIST"].map((r) => defSigner(r)).find(Boolean) || "") : defSigner("PATHOLOGIST");
  const openVerify = (it: any) => { setInformedTo(""); setPathId(it.signers?.pathologist?.id || defVer(it)); setVItem(it); };
  const confirmVerify = async () => {
    const { ok, d } = await call(vItem.id, { action: "verify", pathologistId: pathId || null, informedTo: informedTo.trim() || undefined });
    setToast(ok ? "Verified" : d.message || "Failed");
    setTimeout(() => setToast(""), 2500);
    if (ok) setVItem(null);
    load();
  };

  const call = async (id: string, body: any) => {
    const r = await fetch(`/api/diagnostic/lab/items/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body),
    });
    return { ok: r.ok, d: await r.json().catch(() => ({})) };
  };

  const quick = async (id: string, action: string) => {
    const { ok, d } = await call(id, { action });
    setToast(ok ? "Done" : d.message || "Failed");
    setTimeout(() => setToast(""), 2500);
    load();
  };

  const openResult = (it: any) => {
    let init: Row[] = [];
    if (Array.isArray(it.results) && it.results.length) {
      init = it.results.map((r: any) => { const tp = (Array.isArray(it.test?.resultTemplate) ? it.test.resultTemplate : []).find((x: any) => x && x.name === r.name); return { name: r.name, unit: r.unit || "", value: r.value ?? "", low: r.low ?? "", high: r.high ?? "", group: r.group || "", ref: r.ref ?? tp?.ref ?? null, opts: tp?.opts ?? null, normal: r.normal ?? tp?.normal ?? null, text: !!(r.text || tp?.text), tx: tp?.tx || "" }; });
    } else if (Array.isArray(it.test?.resultTemplate) && it.test.resultTemplate.length) {
      init = it.test.resultTemplate.filter((t: any) => t && t.name).map((t: any) => { const rg = pickRange(t, it.order.patient); return { name: t.name, unit: t.unit || "", value: "", low: rg.low, high: rg.high, group: t.group || "", ranges: t.r || null, ref: t.ref ?? null, opts: t.opts ?? null, normal: t.normal ?? null, text: !!t.text, tx: t.tx || "" }; });
    }
    if (!init.length) init = [{ name: it.testName, unit: "", value: "", low: "", high: "" }];
    setTechId(it.signers?.technologist?.id || defSigner("TECHNOLOGIST")); setRows(init); setInterp(it.interpretation || ""); setSaveTpl(false); setReason(""); setMsg(""); setOpen(it);
  };

  const setRow = (i: number, k: keyof Row, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  const saveResult = async (e: React.FormEvent) => {
    const isQual = (r: Row) => !!r.text || !!(r.opts && r.opts.length) || (Array.isArray(r.normal) && r.normal.length > 0);
    const bad = rows.filter((r) => {
      const v = r.value.trim();
      if (!v || isQual(r)) return false;
      if (r.low === "" || r.high === "" || !Number.isFinite(Number(r.low)) || !Number.isFinite(Number(r.high))) return false;
      return !/^[<>]?[ ]*-?(0|[1-9][0-9,]*)([.][0-9]+)?$/.test(v);
    });
    if (bad.length) { e.preventDefault(); window.alert("Enter numbers only (e.g. 12.5 or <5): " + bad.map((r) => r.name).join(", ")); return; }
    const oddRows = rows.filter((r) => {
      if (isQual(r) || !r.value.trim() || r.low === "" || r.high === "") return false;
      const v = Number(r.value.trim().replace(/,/g, "").replace(/^[<>][ ]*/, ""));
      const lo = Number(r.low), hi = Number(r.high);
      if (!Number.isFinite(v) || !Number.isFinite(lo) || !Number.isFinite(hi)) return false;
      return (hi > 0 && v > hi * 3) || (lo > 0 && v < lo / 3);
    });
    if (oddRows.length && !window.confirm("These values look too high/low: " + oddRows.map((r) => r.name + " = " + r.value).join(", ") + ". Save anyway?")) { e.preventDefault(); return; }
    const blanks = rows.filter((r) => !r.value.trim()).length;
    if (blanks > 0 && rows.length > 1 && !window.confirm(blanks + " parameter(s) are empty. Save anyway?")) { e.preventDefault(); return; }
    e.preventDefault();
    setSaving(true); setMsg("");
    const { ok, d } = await call(open.id, {
      action: "result",
      rows: rows.filter((r) => r.name.trim()).map((r) => ({
        name: r.name.trim(), unit: r.unit.trim() || null, value: r.value.trim(), group: r.group || null, ranges: r.ranges || null, ref: r.ref || null, text: r.text || undefined, tx: r.tx || undefined, normal: r.normal || null, opts: r.opts || null,
        low: r.low === "" ? null : r.low, high: r.high === "" ? null : r.high,
      })),
      interpretation: interp || null,
      saveTemplate: saveTpl,
      technologistId: techId || null,
      reason: reason || undefined,
    });
    setSaving(false);
    if (ok) { setOpen(null); load(); } else setMsg(d.message || "Failed");
  };

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  const final = open && (open.status === "VERIFIED" || open.status === "APPROVED");
  const total = TABS.reduce((s, [k]) => s + (counts[k] || 0), 0);

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <FlaskConical size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[30px] font-black tracking-tight">Lab Workflow</h1>
          <p className="mt-1 text-sm text-blue-100">Collect the sample, enter results, then verify. Every step is saved in history.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
        {TABS.map(([k, l]) => {
          const t = TAB_UI[k]; const on = tab === k;
          return (
            <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-3 rounded-3xl border bg-gradient-to-br p-4 text-left shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] transition ${t.bg} ${on ? "border-blue-500 ring-4 ring-blue-100" : "border-white hover:border-blue-200"}`}>
              <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${t.c}`}><t.ic size={24} /></span>
              <span className="min-w-0"><span className="block truncate text-[13px] font-bold text-slate-700">{l}</span><span className="block text-[24px] font-black leading-tight text-slate-900">{counts[k] || 0}</span><span className="block truncate text-[11px] text-slate-500">{t.hint}</span></span>
            </button>
          );
        })}
      </div>

      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="relative">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 [color-scheme:light]" placeholder="Memo no, patient name or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {total > 0 && <p className="mt-3 text-xs text-slate-500">Showing <b className="text-slate-700">{TABS.find(([k]) => k === tab)?.[1]}</b> — {items.length} item{items.length === 1 ? "" : "s"}</p>}
      </section>

      {toast && <p className="rounded-2xl bg-slate-900 p-3 text-center text-xs font-bold text-white">{toast}</p>}
      {busy && <p className="text-sm text-slate-500">Loading...</p>}
      {!busy && items.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Nothing in this tab.</div>}

      <div className="grid gap-4 min-[1100px]:grid-cols-2">
        {items.map((it) => (
          <div key={it.id} className="overflow-hidden rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] font-black text-slate-900">{it.testName} <span className="text-xs font-semibold text-slate-400">{it.testCode}</span></p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {it.order.patient.name} • {ageText(it.order.patient)} • {it.order.patient.gender || "-"}{" "}
                  • <a href={`/diagnostic/orders/${it.order.id}`} className="font-bold text-blue-600 underline">{it.order.orderNo}</a>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className={ui.pill + " " + (STATUS_CHIP[it.status] || "bg-slate-100 text-slate-600")}>{label(String(it.status))}</span>
                  {it.test?.department?.name && <span className={ui.pill + " bg-blue-50 text-blue-700"}>{it.test.department.name}</span>}
                  {it.test?.sampleType && <span className={ui.pill + " bg-slate-100 text-slate-600"}>{it.test.sampleType}</span>}
                  {it.test?.fastingRequired && <span className={ui.pill + " bg-amber-50 text-amber-700"}>FASTING</span>}
                  {it.promisedAt && <span className={ui.pill + " bg-slate-100 text-slate-500"}>Due {new Date(it.promisedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                {it.status === "PENDING" && (
                  <button onClick={() => quick(it.id, "collect")} className={ui.btn + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><Droplets size={14} /> Sample nilam</button>
                )}
                {it.status === "SAMPLE_COLLECTED" && (
                  <button onClick={() => openResult(it)} className={ui.btn + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><Pencil size={14} /> Result</button>
                )}
                {it.status === "RESULT_ENTERED" && (
                  <>
                    <button onClick={() => openResult(it)} className={ui.btnGhost + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><Pencil size={14} /> Edit</button>
                    {isOwner && <button onClick={() => openVerify(it)} className={ui.btn + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><ShieldCheck size={14} /> Verify</button>}
                  </>
                )}
                {(it.status === "VERIFIED" || it.status === "APPROVED") && (
                  <a href={`/diagnostic/orders/${it.order.id}/report?item=${it.id}`} className={ui.btn + " !rounded-full !py-2 text-center"}><span className="inline-flex items-center gap-1.5"><FileText size={14} />Report</span></a>
                )}
                {(it.status === "VERIFIED" || it.status === "APPROVED") && (
                  <button onClick={() => openResult(it)} className={ui.btnGhost + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><Pencil size={14} /> Edit</button>
                )}
              </div>
            </div>

            {Array.isArray(it.results) && it.results.length > 0 && (
              <div className="mt-3 grid divide-y divide-slate-100 rounded-2xl bg-slate-50 px-3">
                {it.results.map((r: any, i: number) => (
                  <p key={i} className="flex items-center justify-between gap-3 py-1.5 text-xs">
                    <span className="font-semibold text-slate-700">{r.name}</span>
                    <span className="text-right">
                      <b>{r.value}</b> {r.unit || ""}
                      {r.flag && <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-black ${flagCls(r.flag)}`}>{r.flag}</span>}
                    </span>
                  </p>
                ))}
              </div>
            )}
            {(it.sampleCollectedBy || it.resultEnteredBy || it.verifiedBy) && (
              <p className="mt-2 text-[11px] text-slate-400">
                {it.sampleCollectedBy && <>Sample: {it.sampleCollectedBy} </>}
                {it.resultEnteredBy && <>• Result: {it.resultEnteredBy} </>}
                {it.verifiedBy && <>• Verified: {it.verifiedBy}</>}
              </p>
            )}
          </div>
        ))}
      </div>

      {vItem && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setVItem(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-3 rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl [color-scheme:light]">
            <h2 className="flex items-center gap-2 text-lg font-black"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><ShieldCheck size={18} /></span>Verify: {vItem.testName}</h2>
            {(vItem.results || []).some((r: any) => isCritical(r)) && (
              <div className="my-2 rounded-2xl border-2 border-red-300 bg-red-50 p-3">
                <p className="text-xs font-black text-red-700">⚠ CRITICAL VALUE: {(vItem.results || []).filter((r: any) => isCritical(r)).map((r: any) => r.name + " " + r.value).join(", ")}</p>
                <label className="mb-1 mt-2 block text-xs font-black text-red-800">Who was informed (doctor/patient name) *</label>
                <input required minLength={2} className={ui.field} value={informedTo} onChange={(e) => setInformedTo(e.target.value)} placeholder="e.g. Dr. Rahman (phone, 10:35 AM)" />
              </div>
            )}
            <p className="text-xs text-slate-500">{vItem.order.patient.name} • {vItem.order.orderNo}</p>
            <div><label className={ui.label}>{vImg ? "Reporting doctor" : "Verified by (Pathologist)"}</label>
              <select className={ui.field} value={pathId} onChange={(e) => setPathId(e.target.value)}>
                <option value="">-- select --</option>
                {signers.filter((s: any) => vRoles.includes(s.role)).map((s: any) => <option key={s.id} value={s.id}>{s.name}{s.degree ? " (" + s.degree + ")" : ""}</option>)}
              </select></div>
            {signers.filter((s: any) => vRoles.includes(s.role)).length === 0 && (
              <p className="rounded-xl bg-amber-50 p-2 text-xs font-semibold text-amber-700">Add a Pathologist on the Signatories page first.</p>
            )}
            <div className="flex gap-2">
              <button onClick={() => setVItem(null)} className={ui.btnGhost + " flex-1"}>Cancel</button>
              <button onClick={confirmVerify} className={ui.btn + " flex-1"}>Verify</button>
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/50 backdrop-blur-sm sm:items-center" onClick={() => setOpen(null)}>
          <form onSubmit={saveResult} onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl [color-scheme:light]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-black">{open.testName}</h2>
                <p className="text-xs text-slate-500">{open.order.patient.name} • {ageText(open.order.patient)} • {open.order.patient.gender || "-"} • {open.order.orderNo}</p>
              </div>
              <button type="button" onClick={() => setOpen(null)} className="rounded-full p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </div>
            {msg && <p className="rounded-xl bg-red-50 p-2 text-sm font-semibold text-red-600">{msg}</p>}

            <div className="space-y-2">
              {rows.map((r, i) => {
                const fl = rowFlag(r);
                return (
                  <div key={i} className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3">
                    {r.group && (i === 0 || rows[i - 1].group !== r.group) && <p className="mb-1.5 text-[10px] font-black uppercase tracking-wide text-blue-600">{r.group}</p>}
                    <div className="flex items-center gap-2">
                      <input className={ui.field} placeholder="Parameter" value={r.name} onChange={(e) => setRow(i, "name", e.target.value)} />
                      {rows.length > 1 && <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={16} className="text-red-500" /></button>}
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-2">
                      <div className="col-span-2">
                        {r.opts && r.opts.length ? (
                          <div className="flex items-center gap-2">
                            <select className={ui.field} value={r.value} onChange={(e) => setRow(i, "value", e.target.value)}>
                              <option value="">—</option>
                              {r.opts.map((o: string) => (<option key={o} value={o}>{o}</option>))}
                            </select>
                            {rowFlag(r) === "A" && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-black text-red-600">ABN</span>}{isCritical(r) && <span className="animate-pulse rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-black text-white">CRITICAL</span>}
                          </div>
                        ) : r.text ? (<SnippetArea rows={6} className={ui.area} placeholder="Findings... (;code + Space / F3)" sex={open?.order?.patient?.gender} ageLabel={ageText(open?.order?.patient)} itemId={open?.id} testId={open?.testId} showImages={i === rows.findIndex((x: any) => x.text)} value={r.value} onChange={(v) => setRow(i, "value", v)} />) : (<input className={ui.field} placeholder="Value" value={r.value} onChange={(e) => setRow(i, "value", e.target.value)} />)}
                      </div>
                      <input className={ui.field} placeholder="Unit" value={r.unit} onChange={(e) => setRow(i, "unit", e.target.value)} />
                      <div className={`flex items-center justify-center rounded-xl text-sm font-black ${flagCls(fl)}`}>{fl || "-"}</div>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <input className={ui.field} placeholder="Normal low" value={r.low} onChange={(e) => setRow(i, "low", e.target.value)} />
                      <input className={ui.field} placeholder="Normal high" value={r.high} onChange={(e) => setRow(i, "high", e.target.value)} />
                    </div>
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={async () => {
              const j = await fetch(`/api/diagnostic/analyzers/for-item?itemId=${open.id}`).then((r) => r.json()).catch(() => ({}));
              if (!j.success || !j.values?.length) { setMsg("No analyzer result found (is the order no. scanned on the sample? is mapping set?)"); return; }
              const find = (rn: string) => j.values.find((x: any) => String(x.rowName).trim().toLowerCase() === String(rn).trim().toLowerCase());
              const n = rows.filter((r) => find(r.name)).length;
              setRows((rs) => rs.map((r) => { const v = find(r.name); return v ? { ...r, value: String(v.value) } : r; }));
              fetch("/api/diagnostic/analyzers/for-item", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ itemId: open.id, messageIds: j.messageIds }) });
              setMsg(`Analyzer theke ${n} value(s) imported from analyzer. Review, then Save.`);
            }} className={ui.btnGhost + " flex w-full items-center justify-center gap-1.5"}><Zap size={15} className="text-amber-500" /> Analyzer result</button>
            <button type="button" onClick={() => setRows([...rows, { name: "", unit: "", value: "", low: "", high: "" }])}
              className="flex items-center gap-1.5 text-sm font-bold text-blue-600"><Plus size={15} /> Add parameter</button>

            <div><label className={ui.label}>Prepared by (Technologist / Operator)</label>
              <select className={ui.field} value={techId} onChange={(e) => setTechId(e.target.value)}>
                <option value="">-- select --</option>
                {signers.filter((s: any) => s.role === "TECHNOLOGIST" || s.role === "OPERATOR").map((s: any) => <option key={s.id} value={s.id}>{s.name}{s.designation ? " — " + s.designation : ""}</option>)}
              </select></div>
            {rows.some((r) => r.text) && (<button type="button" onClick={() => setRows((rs) => rs.map((r) => (r.text && !r.value.trim() ? { ...r, value: r.tx || "" } : r)))} className={ui.btnGhost + " flex w-full items-center justify-center gap-1.5"}><FileCheck size={15} className="text-emerald-600" /> Fill all normal (khali section-e)</button>)}
            <div><label className={ui.label}>{rows.some((r) => r.text) ? "Impression" : "Interpretation / Comment"}</label>
              <SnippetArea rows={3} className={ui.area} placeholder="Impression..." value={interp} onChange={(v: string) => setInterp(v)} sex={open?.order?.patient?.gender} ageLabel={ageText(open?.order?.patient)} /></div>
            {suggest(rows).length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-500">Suggested comment (pathologist edit korte parben):</p>
                <div className="flex flex-wrap gap-1.5">
                  {suggest(rows).map((t) => (
                    <button type="button" key={t} onClick={() => setInterp((v) => (v ? v + " " : "") + t)}
                      className="rounded-full bg-blue-50 px-3 py-1 text-left text-[11px] font-bold text-blue-700">+ {t}</button>
                  ))}
                </div>
              </div>
            )}

            {isOwner && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={saveTpl} onChange={(e) => setSaveTpl(e.target.checked)} />
                Save this parameter + range set as the template for this test (auto-filled next time)
              </label>
            )}

            {final && (
              <div className="rounded-2xl bg-amber-50 p-3">
                <label className="mb-1.5 block text-xs font-black text-amber-800">Verify howar por edit, karon (bddhotamulok) *</label>
                <input required minLength={3} className={ui.field} value={reason} onChange={(e) => setReason(e.target.value)} />
                <p className="mt-1.5 text-[11px] text-amber-700">Saving requires verifying again.</p>
              </div>
            )}
            <button disabled={saving} className={ui.btn + " w-full"}>{saving ? "Saving..." : "Save result"}</button>
          </form>
        </div>
      )}
    </div>
  );
}
