"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import SnippetArea from "@/components/diagnostic/SnippetArea";
import { Search, X, Plus, Droplets, ShieldCheck, Pencil, Trash2, FlaskConical, ClipboardList, FileText, CheckCircle2, Zap, FileCheck, Activity, AlarmClock, Sparkles, ScanLine } from "lucide-react";

const TABS: [string, string][] = [
  ["PENDING", "Sample / Scan"],
  ["SAMPLE_COLLECTED", "Result entry"],
  ["RESULT_ENTERED", "Verify"],
  ["VERIFIED", "Done"],
];
const TAB_UI: Record<string, { ic: any; c: string; bg: string; hint: string }> = {
  PENDING: { ic: Droplets, c: "from-sky-400 to-blue-500", bg: "from-sky-50 to-white", hint: "Waiting for sample / scan" },
  SAMPLE_COLLECTED: { ic: ClipboardList, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white", hint: "Enter result / imaging report" },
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
const ageText = (p: any) => {
  if (p?.age === null || p?.age === undefined || p?.age === "" || !Number.isFinite(Number(p.age))) return "Age not recorded";
  const unit = ["Y", "M", "D"].includes(String(p.ageUnit || "").toUpperCase()) ? String(p.ageUnit).toUpperCase() : "Y";
  return `Age ${Number(p.age)}${unit}`;
};
// Promised-time state for one queue item (verified/approved items are never overdue).
const dueState = (it: any, now = Date.now()): "OVERDUE" | "DUE_SOON" | null => {
  if (!it?.promisedAt || it.status === "VERIFIED" || it.status === "APPROVED") return null;
  const t = new Date(it.promisedAt).getTime();
  if (!Number.isFinite(t)) return null;
  return t < now ? "OVERDUE" : t - now <= 2 * 3600 * 1000 ? "DUE_SOON" : null;
};
const overdueFor = (it: any) => {
  const mins = Math.max(1, Math.round((Date.now() - new Date(it.promisedAt).getTime()) / 60000));
  return mins < 60 ? `${mins}m overdue` : mins < 1440 ? `${Math.floor(mins / 60)}h ${mins % 60}m overdue` : `${Math.floor(mins / 1440)}d overdue`;
};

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

const LabSkeleton = memo(function LabSkeleton() {
  return (
    <div className="grid gap-4 min-[1100px]:grid-cols-2" aria-label="Loading lab worklist">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="animate-pulse rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
          <div className="flex items-start justify-between gap-3"><div className="flex-1 space-y-2"><div className="h-4 w-2/3 rounded-full bg-slate-200" /><div className="h-3 w-1/2 rounded-full bg-slate-100" /><div className="flex gap-1.5 pt-1"><div className="h-5 w-16 rounded-full bg-slate-100" /><div className="h-5 w-20 rounded-full bg-slate-100" /></div></div><div className="h-9 w-24 rounded-full bg-blue-100" /></div>
          <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-3"><div className="h-3 w-full rounded-full bg-slate-200/70" /><div className="h-3 w-4/5 rounded-full bg-slate-200/70" /></div>
        </div>
      ))}
    </div>
  );
});

export default function LabPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [tab, setTab] = useState("PENDING");
  const [q, setQ] = useState("");
  // Per-tab cache: each tab fetched once (no search param); search filters the cached
  // tab client-side, so typing never refetches and a slow response can't go stale.
  const [cache, setCache] = useState<Record<string, any[]>>({});
  const [counts, setCounts] = useState<Record<string, number> | null>(null); // null = not loaded yet (skeleton, never fake 0)
  const [alerts, setAlerts] = useState<{ overdue: number; dueSoon: number } | null>(null); // global, all steps (from worklist API)
  const [refreshing, setRefreshing] = useState(false);
  const items = cache[tab]; // undefined = this tab not loaded yet
  const busy = items === undefined;
  const [limit, setLimit] = useState(50);
  const searchRef = useRef<HTMLInputElement>(null);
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

  const seqRef = useRef(0);
  const load = useCallback(async (forTab: string, force = false) => {
    if (!force && cache[forTab] !== undefined) return;
    const seq = ++seqRef.current;
    if (force) setRefreshing(true);
    try {
      const r = await fetch(`/api/diagnostic/lab/worklist?status=${forTab}`, { credentials: "include" });
      const d = await r.json();
      // Commit under the tab it was fetched for: a late response for an old tab fills
      // that tab's cache only and can never overwrite the tab now on screen.
      if (d.success) { setCache((c) => ({ ...c, [forTab]: d.items })); if (seq === seqRef.current) { setCounts(d.counts); setAlerts(d.alerts ?? null); } }
    } catch {}
    if (seq === seqRef.current) setRefreshing(false);
  }, [cache]);
  // After a mutation the item moves tabs and counts change: drop other tabs' caches
  // (refetched on next visit) and refresh the current one in place.
  const reload = useCallback(() => { setCache((c) => (c[tab] ? { [tab]: c[tab] } : {})); load(tab, true); }, [tab, load]);

  useEffect(() => { if (user) load(tab); }, [user, tab, load]);

  useEffect(() => { setLimit(50); }, [tab, q]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/signers", { credentials: "include" }).then((r) => r.json()).then((d) => d.success && setSigners(d.signers)).catch(() => {});
  }, [user]);

  const defSigner = (role: string) => (signers.find((s: any) => s.role === role && s.isDefault) || signers.find((s: any) => s.role === role))?.id || "";
  const isImg = (it: any) => /(^|[^A-Za-z])(USG|ULTRASOUND|ULTRASONO\w*|SONO\w*|ECHO\w*|X-?RAY|CT|MRI|MAMMO\w*|DOPPLER|DEXA|IVU|HSG|FLUORO\w*|BARIUM)([^A-Za-z]|$)/i.test(String(it?.testName || "")) || /^(USG|ECHO|XR|XRAY|CT|MR|MAM|DEXA)/i.test(String(it?.testCode || "")) || /radiolog|imaging|ultrasound|sonolog/i.test(String(it?.test?.department?.name || ""));
  const vImg = !!vItem && isImg(vItem);
  const vRoles = vImg ? ["RADIOLOGIST", "SONOLOGIST", "CARDIOLOGIST", "PATHOLOGIST", "MEDICAL_OFFICER"] : ["PATHOLOGIST"];
  const defVer = (it: any) => isImg(it) ? (["RADIOLOGIST", "SONOLOGIST", "CARDIOLOGIST"].map((r) => defSigner(r)).find(Boolean) || "") : defSigner("PATHOLOGIST");
  const openVerify = (it: any) => { setInformedTo(""); setPathId(it.signers?.pathologist?.id || defVer(it)); setVItem(it); };
  const confirmVerify = async () => {
    const { ok, d } = await call(vItem.id, { action: "verify", pathologistId: pathId || null, informedTo: informedTo.trim() || undefined });
    setToast(ok ? "Verified" : d.message || "Failed");
    setTimeout(() => setToast(""), 2500);
    if (ok) setVItem(null);
    reload();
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
    reload();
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
    if (ok) { setOpen(null); reload(); } else setMsg(d.message || "Failed");
  };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase(), digits = needle.replace(/\D/g, "");
    const queueOrder = (rows: any[]) => tab === "VERIFIED" ? rows : [...rows].sort((a, b) =>
      (a.promisedAt ? new Date(a.promisedAt).getTime() : Number.POSITIVE_INFINITY) -
      (b.promisedAt ? new Date(b.promisedAt).getTime() : Number.POSITIVE_INFINITY));
    if (!needle) return queueOrder(items ?? []);
    return queueOrder((items ?? []).filter((it) =>
      String(it.order?.orderNo || "").toLowerCase().includes(needle) ||
      String(it.order?.patient?.name || "").toLowerCase().includes(needle) ||
      String(it.testName || "").toLowerCase().includes(needle) ||
      String(it.testCode || "").toLowerCase().includes(needle) ||
      (digits.length >= 3 && String(it.order?.patient?.phone || "").replace(/\D/g, "").includes(digits))));
  }, [items, q, tab]);
  // KPIs are over the whole cached tab (search does not shrink them); queue/tab counts
  // are global across all steps. Labels below say so explicitly.
  const kpi = useMemo(() => {
    const now = Date.now();
    let overdue = 0, critical = 0, fasting = 0, dueSoon = 0;
    for (const it of items ?? []) {
      if (it.promisedAt) { const t = new Date(it.promisedAt).getTime(); if (t < now && it.status !== "VERIFIED" && it.status !== "APPROVED") overdue++; else if (t - now < 2 * 3600 * 1000 && it.status !== "VERIFIED" && it.status !== "APPROVED") dueSoon++; }
      if (it.test?.fastingRequired) fasting++;
      if (Array.isArray(it.results)) critical += it.results.filter((r: any) => isCritical(r)).length;
    }
    return { overdue: alerts ? alerts.overdue : overdue, critical, fasting, dueSoon: alerts ? alerts.dueSoon : dueSoon, queue: counts ? TABS.reduce((s, [k]) => s + (counts[k] || 0), 0) : null };
  }, [items, counts, alerts]);
  const visibleItems = useMemo(() => filtered.slice(0, limit), [filtered, limit]);
  const tabLabel = TABS.find(([k]) => k === tab)?.[1] || tab;

  if (loading || !user) return <div className="space-y-5"><div className="h-36 animate-pulse rounded-3xl bg-gradient-to-r from-blue-100 to-cyan-50" /><LabSkeleton /></div>;
  const final = open && (open.status === "VERIFIED" || open.status === "APPROVED");

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <FlaskConical size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[30px] font-black tracking-tight">Lab Workflow</h1>
          <p className="mt-1 text-sm text-blue-100">Collect the sample, enter results, then verify. Every step is saved in history.</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5 min-[900px]:grid-cols-4">
            {[
              { l: "Total in queue", v: kpi.queue, ic: Activity, sub: "all 4 steps · all" },
              { l: "Overdue / due soon", v: !alerts && busy ? null : `${kpi.overdue} / ${kpi.dueSoon}`, ic: AlarmClock, sub: alerts ? "promised time · all steps" : `promised time · ${tabLabel} tab, all` },
              { l: "Critical values", v: busy ? null : kpi.critical, ic: Zap, sub: `${tabLabel} tab, all` },
              { l: "Fasting samples", v: busy ? null : kpi.fasting, ic: Sparkles, sub: `${tabLabel} tab, all` },
            ].map((k) => (
              <div key={k.l} className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-cyan-100"><k.ic size={13} />{k.l}</p>
                <p className="mt-0.5 text-[22px] font-black leading-tight">{k.v === null ? <span className="inline-block h-[22px] w-14 animate-pulse rounded-full bg-white/30 align-middle" aria-label="Loading" /> : <>{k.v} <span className="text-[11px] font-semibold text-blue-100">{k.sub}</span></>}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
        {TABS.map(([k, l]) => {
          const t = TAB_UI[k]; const on = tab === k;
          return (
            <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-3 rounded-3xl border bg-gradient-to-br p-4 text-left shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] transition ${t.bg} ${on ? "border-blue-500 ring-4 ring-blue-100" : "border-white hover:border-blue-200"}`}>
              <span className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${t.c}`}><t.ic size={24} /></span>
              <span className="min-w-0"><span className="block truncate text-[13px] font-bold text-slate-700">{l}</span>{counts ? <span className="block text-[24px] font-black leading-tight text-slate-900">{counts[k] || 0}</span> : <span className="mt-1 block h-6 w-12 animate-pulse rounded-full bg-slate-200" aria-label="Loading" />}<span className="block truncate text-[11px] text-slate-500">{t.hint}</span></span>
            </button>
          );
        })}
      </div>

      <section className="sticky top-3 z-30 rounded-3xl border border-slate-100 bg-white/95 p-4 shadow-[0_16px_45px_-18px_rgba(15,23,42,.25)] backdrop-blur">
        <div className="relative">
          <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input ref={searchRef} className="h-11 w-full rounded-full border border-slate-200 bg-slate-50 pl-11 pr-20 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 [color-scheme:light]" placeholder="Memo no, patient, phone or test (this tab)..." value={q} onChange={(e) => setQ(e.target.value)} />
          {q ? <button type="button" aria-label="Clear search" onClick={() => { setQ(""); searchRef.current?.focus(); }} className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 transition hover:bg-slate-300"><X size={14} /></button>
            : <kbd className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-black text-slate-400">/</kbd>}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${tab === k ? "bg-slate-900 text-white shadow" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>{l}{counts && <span className="ml-1.5 opacity-60">{counts[k] || 0}</span>}</button>
          ))}
          <span className="ml-auto text-xs text-slate-500">{busy ? "Loading…" : refreshing ? "Updating…" : <>Showing <b className="text-slate-700">{visibleItems.length}</b> of {filtered.length}{q.trim() ? <> matching search in <b className="text-slate-700">{tabLabel}</b> ({items?.length ?? 0} in tab)</> : <> in <b className="text-slate-700">{tabLabel}</b></>}{(items?.length ?? 0) >= 200 ? " · first 200 by due time loaded" : ""}</>}</span>
        </div>
      </section>

      {toast && <p className="rounded-2xl bg-slate-900 p-3 text-center text-xs font-bold text-white">{toast}</p>}
      {busy && <LabSkeleton />}
      {!busy && filtered.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-50 to-blue-50 text-blue-500"><FlaskConical size={26} /></span>
          <p className="mt-3 text-[15px] font-black text-slate-800">{q ? "No match for this search" : `Nothing in ${TABS.find(([k]) => k === tab)?.[1] || "this tab"} right now`}</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{q ? `No match in the ${tabLabel} tab — the item may be in another step above, or clear the search.` : TAB_UI[tab]?.hint + ". New items will appear here automatically."}</p>
          {q && <button onClick={() => setQ("")} className="mt-4 rounded-full bg-slate-900 px-5 py-2 text-xs font-black text-white transition hover:bg-slate-700">Clear search</button>}
        </div>
      )}

      <div className="grid gap-4 min-[1100px]:grid-cols-2">
        {visibleItems.map((it) => { const img = isImg(it); const due = dueState(it); return (
          <div key={it.id} className={`overflow-hidden rounded-3xl border bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${due === "OVERDUE" ? "border-red-300 ring-4 ring-red-100" : due === "DUE_SOON" ? "border-amber-300 ring-4 ring-amber-100" : "border-slate-100"}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[15px] font-black text-slate-900">{it.testName} <span className="text-xs font-semibold text-slate-400">{it.testCode}</span></p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {it.order.patient.name} • {ageText(it.order.patient)} • {it.order.patient.gender || "-"}{" "}
                  • <Link prefetch href={`/diagnostic/orders/${it.order.id}`} className="font-bold text-blue-600 underline">{it.order.orderNo}</Link>
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className={ui.pill + " " + (STATUS_CHIP[it.status] || "bg-slate-100 text-slate-600")}>{label(String(it.status))}</span>
                  {it.test?.department?.name && <span className={ui.pill + " bg-blue-50 text-blue-700"}>{it.test.department.name}</span>}
                  {img && <span className={ui.pill + " bg-indigo-50 text-indigo-700"}>IMAGING</span>}
                  {!img && it.test?.sampleType && <span className={ui.pill + " bg-slate-100 text-slate-600"}>{it.test.sampleType}</span>}
                  {it.test?.fastingRequired && <span className={ui.pill + " bg-amber-50 text-amber-700"}>FASTING</span>}
                  {it.promisedAt && <span className={ui.pill + " " + (due === "OVERDUE" ? "bg-red-600 font-black text-white" : due === "DUE_SOON" ? "bg-amber-100 font-black text-amber-800" : "bg-slate-100 text-slate-500")}>{due === "OVERDUE" ? `⚠ OVERDUE · ${overdueFor(it)} · ` : due === "DUE_SOON" ? "Due soon · " : ""}Due {new Date(it.promisedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1.5">
                {it.status === "PENDING" && (
                  <button onClick={() => quick(it.id, "collect")} className={ui.btn + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}>{img ? <><ScanLine size={14} /> Scan done</> : <><Droplets size={14} /> Sample nilam</>}</button>
                )}
                {it.status === "SAMPLE_COLLECTED" && (
                  <button onClick={() => openResult(it)} className={ui.btn + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><Pencil size={14} /> {img ? "Imaging report" : "Result"}</button>
                )}
                {it.status === "RESULT_ENTERED" && (
                  <>
                    <button onClick={() => openResult(it)} className={ui.btnGhost + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><Pencil size={14} /> Edit</button>
                    {isOwner && <button onClick={() => openVerify(it)} className={ui.btn + " flex items-center justify-center gap-1.5 !rounded-full !py-2"}><ShieldCheck size={14} /> Verify</button>}
                  </>
                )}
                {(it.status === "VERIFIED" || it.status === "APPROVED") && (
                  <Link prefetch href={`/diagnostic/orders/${it.order.id}/report?item=${it.id}`} className={ui.btn + " !rounded-full !py-2 text-center"}><span className="inline-flex items-center gap-1.5"><FileText size={14} />Report</span></Link>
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
        ); })}
      </div>

      {filtered.length > visibleItems.length && (
        <div className="text-center">
          <button onClick={() => setLimit((v) => v + 50)} className="rounded-full bg-slate-900 px-6 py-2.5 text-xs font-black text-white shadow-lg transition hover:bg-slate-700">Show more ({filtered.length - visibleItems.length} remaining)</button>
          <p className="mt-2 text-[11px] text-slate-400">Showing {visibleItems.length} of {filtered.length} — shown in batches of 50 for speed</p>
        </div>
      )}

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
