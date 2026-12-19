"use client";

import { doctorLabel } from "@/lib/diagnostic/doctor-label";
import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import Barcode from "react-barcode";
import { QRCodeSVG } from "qrcode.react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import ShareReport from "@/components/diagnostic/ShareReport";

const PUB_USER: any = { role: "PUBLIC" };

const dt = (s: any) =>
  s ? new Date(s).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";
const sd = (s: any) =>
  s ? new Date(s).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "2-digit" }) : "";

const range = (low: any, high: any) => {
  const l = low === null || low === undefined || low === "" ? null : low;
  const h = high === null || high === undefined || high === "" ? null : high;
  if (l !== null && h !== null) return Number(l) === 0 && Number(h) > 0 ? `≤ ${h}` : `${l} - ${h}`;
  if (l !== null) return `≥ ${l}`;
  if (h !== null) return `≤ ${h}`;
  return "";
};
const numv = (v: any) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
};
const KNOWN = ["MBBS", "BCS", "MD", "MS", "FCPS", "MCPS", "DCP", "FRCP", "MRCP", "FRCS", "BDS", "DMU"];
const fmtDegree = (s?: string | null) => {
  if (!s) return s;
  if (s.includes("(")) return s.replace(/[,\s]+$/, "");
  return s.split(/[,\s]+/).filter(Boolean).map((t) => (KNOWN.includes(t.toUpperCase()) ? t.toUpperCase() : t)).join(", ");
};
const tat = (it: any) => {
  if (!it.sampleCollectedAt || !it.verifiedAt) return null;
  const h = (new Date(it.verifiedAt).getTime() - new Date(it.sampleCollectedAt).getTime()) / 36e5;
  return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h.toFixed(1)} h`;
};
const isAbn = (r: any) => r.flag === "H" || r.flag === "L" || r.flag === "A";

function RangeBar({ r }: { r: any }) {
  const v = numv(r.value), lo = numv(r.low), hi = numv(r.high);
  if (v === null || lo === null || hi === null || hi <= lo) return null;
  const span = hi - lo;
  const min = Math.min(v, lo - span * 0.6);
  const max = Math.max(v, hi + span * 0.6);
  const pct = (x: number) => `${((x - min) / (max - min)) * 100}%`;
  const abn = isAbn(r);
  return (
    <div className="relative mx-auto h-[7px] w-[72px] rounded-full bg-slate-200">
      <div className="absolute top-0 h-[7px] rounded-full bg-emerald-300" style={{ left: pct(lo), width: `${(span / (max - min)) * 100}%` }} />
      <div className={`absolute -top-[3px] h-3.5 w-1.5 rounded-sm ${abn ? "bg-red-600" : "bg-emerald-700"}`} style={{ left: pct(v), transform: "translateX(-50%)" }} />
    </div>
  );
}

function Signer({ title, s, fallback, big }: { title: string; s: any; fallback?: string | null; big?: boolean }) {
  if (!s && !fallback) return <div className="w-44" />;
  return (
    <div className={big ? "w-52 text-center" : "w-44 text-center"}>
      <div className="flex h-12 items-end justify-center">
        {s?.signatureUrl && <img src={s.signatureUrl} alt="signature" className="max-h-12 max-w-full object-contain" />}
      </div>
      <div className="border-t border-slate-700 pt-1">
        <p className={s?.role === "OPERATOR" ? "text-[10px] font-semibold text-slate-600" : big ? "text-[13px] font-black leading-4" : "text-xs font-black leading-4"}>{s?.name || fallback}</p>
        {s?.degree && <p className="text-[9.5px] leading-3 text-slate-700">{fmtDegree(s.degree)}</p>}
        {s?.designation && <p className="text-[9.5px] leading-3 text-slate-700">{s.designation}</p>}
        {s?.regNo && <p className="text-[9.5px] leading-3 text-slate-500">Reg. No: {s.regNo}</p>}
        <p className="mt-0.5 text-[8.5px] font-black uppercase tracking-wider text-blue-700">{s?.role === "OPERATOR" ? "Printed by" : title}</p>
      </div>
    </div>
  );
}

let gapTimer: any = null;
const rich = (t: any) =>
  String(t ?? "").split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.length > 4 && p.startsWith("**") && p.endsWith("**")
      ? <b key={i} className="font-black text-red-700 underline decoration-2 underline-offset-2">{p.slice(2, -2)}</b>
      : p
  );
const reportTitle = (it: any) => {
  const n = String(it?.testName || "") + " " + String(it?.testCode || "");
  if (/echo/i.test(n)) return "Echocardiography Report";
  if (/mammo/i.test(n)) return "Mammography Report";
  if (/dexa/i.test(n)) return "Bone Densitometry Report";
  if (/doppler/i.test(n)) return "Doppler Ultrasonography Report";
  if (/(^|[^a-z])(usg|ultrasound|ultrasono\w*|sono\w*)([^a-z]|$)/i.test(n) || /^USG/i.test(String(it?.testCode || ""))) return "Ultrasonography Report";
  if (/x-?ray|^XR/i.test(n)) return "X-Ray Report";
  if (/(^|[^a-z])ct([^a-z]|$)|^CT/i.test(n)) return "CT Scan Report";
  if (/(^|[^a-z])mri([^a-z]|$)|^MR/i.test(n)) return "MRI Report";
  if (/ecg|ekg/i.test(n)) return "ECG Report";
  return "Laboratory Report";
};
const isImg = (it: any) => /(^|[^A-Za-z])(USG|ULTRASOUND|ULTRASONO\w*|SONO\w*|ECHO\w*|X-?RAY|CT|MRI|MAMMO\w*|DOPPLER|DEXA)([^A-Za-z]|$)/i.test(String(it?.testName || "")) || /^(USG|ECHO|XR|XRAY|CT|MR|MAM|DEXA)/i.test(String(it?.testCode || ""));

export default function ReportPage() {
  const [showPg, setShowPg] = useState(true);
  type Hdr = "full" | "compact" | "none";
  const [hdr, setHdr] = useState<Hdr>("compact");
  const [topGap, setTopGap] = useState(40);
  // Screen/print presentation only — never affects fetching or auth.
  const [layout, setLayout] = useState<"combined" | "single">("combined");
  const [density, setDensity] = useState<"compact" | "comfort">("compact");
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("hdr");
      const v = q || localStorage.getItem("diag_rep_hdr");
      if (v === "full" || v === "compact" || v === "none") setHdr(v);
      const gs = localStorage.getItem("diag_rep_gap");
      if (gs && Number(gs) >= 0 && Number(gs) <= 80) setTopGap(Number(gs));
    } catch {}
  }, []);
  const chgHdr = (v: Hdr) => { setHdr(v); try { localStorage.setItem("diag_rep_hdr", v); } catch {} savePref({ reportHdr: v }); };
  const chgGap = (n: number) => { setTopGap(n); try { localStorage.setItem("diag_rep_gap", String(n)); } catch {} if (gapTimer) clearTimeout(gapTimer); gapTimer = setTimeout(() => savePref({ reportGap: n }), 800); };
  const savePref = (patch: any) => {
    if (pub) return;
    fetch("/api/diagnostic/branding", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).catch(() => {});
  };
  const chgPg = (v: boolean) => { setShowPg(v); savePref({ reportPg: v }); };
  const pathname = usePathname();
  const pub = !!pathname && pathname.startsWith("/r/");
  const { user: authUser, loading: authLoading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"], { skip: pub });
  const user = pub ? PUB_USER : authUser;
  const loading = pub ? false : authLoading;
  const { id } = useParams<{ id: string }>();
  const [o, setO] = useState<any>(null);
  const [center, setCenter] = useState<any>(null);
  const [previous, setPrevious] = useState<Record<string, any>>({});
  const [methods, setMethods] = useState<Record<string, string>>({});
  const [verifyTokens, setVerifyTokens] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [only, setOnly] = useState<string | null>(null);
  const [locked, setLocked] = useState<any>(null);

  useEffect(() => { setOnly(new URLSearchParams(window.location.search).get("item")); }, []);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/orders/${id}?memo=1${pub ? "&pt=" + encodeURIComponent(new URLSearchParams(window.location.search).get("pt") || "") : ""}`, { credentials: "include" }).then((r) => { if (r.status === 402) r.clone().json().then((j) => setLocked(j)).catch(() => {}); return r; })
      .then((r) => r.json())
      .then((d) => { if (d.success) { setO(d.order); setCenter(d.center); setPrevious(d.previous || {}); setMethods(d.methods || {}); setVerifyTokens(d.verifyTokens || {}); } else setErr(d.message || "Failed"); })
      .catch(() => setErr("Server error"));
  }, [user, id]);

  useEffect(() => {
    const p = center?.reportPrefs;
    if (!p) return;
    try { if (new URLSearchParams(window.location.search).get("hdr")) return; } catch {}
    if (p.hdr === "full" || p.hdr === "compact" || p.hdr === "none") setHdr(p.hdr);
    if (typeof p.gap === "number" && p.gap >= 0 && p.gap <= 80) setTopGap(p.gap);
    if (typeof p.pg === "boolean") setShowPg(p.pg);
  }, [center]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (locked) return (
    <div className="mx-auto mt-16 max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-2xl">🔒</div>
      <h1 className="text-lg font-bold text-slate-800">রিপোর্ট এখন লক করা আছে</h1>
      <p className="mt-2 text-sm text-slate-500">বাকি ৳{Number(locked.due).toLocaleString("en-US")} পরিশোধ করলে রিপোর্ট দেখা ও ডাউনলোড করা যাবে। অনুগ্রহ করে ডায়াগনস্টিক সেন্টারে যোগাযোগ করুন।</p>
    </div>
  );
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!o) return <p className="p-6 text-slate-500">Loading...</p>;

  const items = o.items.filter((i: any) => (i.status === "VERIFIED" || i.status === "APPROVED") && (!only || i.id === only));
  const p = o.patient;
  const verifyUrl = typeof window !== "undefined" ? `${window.location.origin}/diagnostic/orders/${id}/report` : "";
  const printedAt = dt(new Date().toISOString());
  const combined = layout === "combined" && items.length > 1;

  // ---- Prepare each test once: results, abnormal count, previous, size estimate ----
  const preps = items.map((it: any) => {
    const results = (Array.isArray(it.results) ? it.results : []).filter((r: any) => String(r.value ?? "").trim() !== "");
    const sig = it.signers || {};
    const prev = previous[it.id] || null;
    const prevOf = (name: string) => (prev && Array.isArray(prev.results) ? prev.results.find((x: any) => x.name === name) : null);
    const hasPrev = results.some((r: any) => prevOf(r.name));
    const nGroups = new Set(results.map((r: any) => r.group || "")).size;
    const textMm = results.reduce((a: number, r: any) => a + (r.text ? 6 + Math.ceil(String(r.value).length / 110) * 4 : 0), 0);
    const rowMm = density === "compact" ? 5.1 : 6.2;
    const estMm =
      17 + results.filter((r: any) => !r.text).length * rowMm + nGroups * 5 + textMm +
      (Array.isArray(it.images) && it.images.length ? 62 * Math.ceil(it.images.length / 2) : 0) +
      (it.interpretation ? 14 + Math.ceil(String(it.interpretation).length / 120) * 4 : 0) +
      (sig.critical?.informedTo ? 8 : 0) + (methods[it.testId] ? 4 : 0);
    return {
      it, results, sig, prev, prevOf, hasPrev, estMm,
      // A block taller than ~60% of the printable page must be allowed to flow
      // across pages (thead repeats); smaller blocks stay whole on one page.
      tall: estMm > 155,
      abnCount: results.filter(isAbn).length,
      sampleId: `${o.orderNo}-${it.testCode}`,
      ver: Math.max(1, it.reportVersion || 0),
      dochash: it.reportHash ? String(it.reportHash).slice(0, 8).toUpperCase().replace(/(.{4})/, "$1-") : "",
    };
  });
  const totalAbn = preps.reduce((a: number, x: any) => a + x.abnCount, 0);

  // ---- Dedupe signers across tests: same doctor signs once at the end ----
  const signerKey = (s: any, fallback: any) => (s?.name || fallback || "") + "|" + (s?.regNo || "") + "|" + (s?.role || "");
  const distinct = (pick: (x: any) => { s: any; fallback: any }, list: any[] = preps) => {
    const seen = new Map<string, { s: any; fallback: any }>();
    for (const x of list) {
      const v = pick(x);
      if (!v.s && !v.fallback) continue;
      const k = signerKey(v.s, v.fallback);
      if (!seen.has(k)) seen.set(k, v);
    }
    return [...seen.values()];
  };
  const pathSigners = distinct((x) => ({ s: x.sig.pathologist, fallback: x.sig.pathologist ? null : x.it.verifiedBy }));
  const techSigners = distinct((x) => ({ s: x.sig.technologist, fallback: x.sig.technologist ? null : x.it.resultEnteredBy }));
  const multiPath = combined && pathSigners.length > 1;

  const Header = () => (
    <>
      <div className="hdr-line h-1.5 bg-gradient-to-r from-blue-700 via-blue-500 to-teal-500" />
      <div className="hdr-main grid grid-cols-[1fr_auto_1fr] items-center gap-4 pb-3 pt-4">
        <div className="flex justify-start">
          {center?.logo ? (
            <img src={center.logo} alt="logo" className="h-20 w-20 object-contain" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-teal-500 text-2xl font-black text-white">
              {(center?.name || "D").charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-black tracking-tight text-blue-900">{center?.name}</h1>
          {center?.tagline && <p className="text-[11px] font-semibold italic text-teal-700">{center.tagline}</p>}
          <p className="text-[11px] text-slate-600">{[center?.address, center?.city].filter(Boolean).join(", ")}</p>
        </div>
        <div className="text-right text-[10px] leading-[15px] text-slate-600">
          {center?.phone && <p>Phone: {center.phone}</p>}
          {center?.helpline && <p>Helpline: {center.helpline}</p>}
          {center?.email && <p>{center.email}</p>}
          {center?.website && <p>{center.website}</p>}
          {center?.dghsRegNo && <p className="font-bold text-slate-800">DGHS Reg: {center.dghsRegNo}</p>}
        </div>
      </div>
      <div className="hdr-line h-[3px] rounded bg-gradient-to-r from-blue-700 via-blue-500 to-teal-500" />
      <div className="hdr-hair mt-[2px] h-px bg-slate-300" />
    </>
  );

  const PatientBox = ({ barcodeValue, title }: { barcodeValue: string; title: string }) => (
    <>
      <div className="mt-2.5 flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-700">{title}</span>
        <span className="text-[10px] text-slate-500">Printed: <b className="text-slate-700">{printedAt}</b></span>
      </div>
      <div className="pbox keep mt-2 grid grid-cols-[1.2fr_1.2fr_auto] gap-5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="space-y-0.5 text-[11px] leading-4">
          <p className="text-[15px] font-black leading-5">{p.name}</p>
          <p><b>Age / Sex:</b> {p.age ? `${p.age}${p.ageUnit}` : "-"} / {p.gender || "-"}</p>
          <p><b>Patient ID:</b> {p.patientNo}</p>
          <p><b>Phone:</b> {p.phone || "-"}</p>
        </div>
        <div className="space-y-0.5 text-[11px] leading-4">
          <p><b>Memo No:</b> {o.orderNo}</p>
          <p><b>Ref. by:</b> {o.referrer ? `${doctorLabel(o.referrer, { degree: false })}${o.referrer.degree ? ` (${fmtDegree(o.referrer.degree)})` : ""}` : "Self"}</p>
          <p><b>Order date:</b> {dt(o.createdAt)}</p>
          <p><b>Tests:</b> {preps.length} verified report{preps.length > 1 ? "s" : ""}{totalAbn > 0 ? <> • <b className="text-red-600">{totalAbn} abnormal</b></> : " • all within range"}</p>
        </div>
        <div className="flex flex-col items-center justify-center">
          <Barcode value={barcodeValue} height={32} width={1.1} fontSize={9} margin={0} />
        </div>
      </div>
    </>
  );

  // Combined index strip: every test at a glance, abnormal ones flagged.
  const IndexStrip = () => (
    <div className="keep mt-2.5 rounded-xl border border-slate-200 px-3 py-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Reports in this file</span>
        {preps.map((x: any, i: number) => (
          <span key={x.it.id} className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${x.abnCount > 0 ? "bg-red-50 text-red-700 ring-1 ring-red-200" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"}`}>
            {i + 1}. {x.it.testName}{x.abnCount > 0 ? ` — ${x.abnCount} abnormal` : " — normal"}
          </span>
        ))}
      </div>
    </div>
  );

  const TestBlock = ({ x, index }: { x: any; index: number }) => {
    const { it, results, sig, prev, prevOf, hasPrev, abnCount, sampleId, ver, dochash } = x;
    let prevGroup: string | null = null;
    const cols = hasPrev ? 7 : 6;
    return (
      <section className={`test-block ${x.tall ? "tall" : ""} mt-4`}>
        <div className="tb-head">
          <div className="flex items-center justify-between gap-3 rounded-lg bg-gradient-to-r from-blue-800 to-teal-600 px-3 py-1.5 text-white">
            <h3 className="text-[13px] font-black uppercase tracking-wide">
              {combined && <span className="mr-1.5 text-teal-200">{index + 1}.</span>}{it.testName}
              {it.testCode && <span className="ml-2 rounded bg-white/20 px-1.5 py-px align-middle text-[9px] font-bold tracking-wider">{it.testCode}</span>}
            </h3>
            {abnCount > 0 ? (
              <span className="shrink-0 rounded-full bg-red-600 px-2.5 py-0.5 text-[9.5px] font-black">{abnCount} abnormal finding{abnCount > 1 ? "s" : ""}</span>
            ) : results.length > 0 ? (
              <span className="shrink-0 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[9.5px] font-black">Within reference range</span>
            ) : null}
          </div>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0 text-[9.5px] leading-4 text-slate-500">
            <span>Report ID: <b className="text-slate-700">{sampleId}</b></span>
            <span className={ver > 1 ? "font-black text-amber-600" : "font-black text-emerald-700"}>{ver > 1 ? "AMENDED (v" + ver + ")" : "FINAL"}</span>
            {dochash && <span>Doc: {dochash}</span>}
            {!isImg(it) && it.test?.sampleType && <span>Sample: <b className="text-slate-700">{it.test.sampleType}</b></span>}
            <span>{isImg(it) ? "Study date" : "Collected"}: <b className="text-slate-700">{dt(it.sampleCollectedAt)}</b></span>
            <span>Reported: <b className="text-slate-700">{dt(it.verifiedAt)}</b>{tat(it) ? ` • TAT ${tat(it)}` : ""}</span>
            {methods[it.testId] && <span className="italic">Method: {methods[it.testId]}</span>}
          </p>
        </div>

        <table className={`mt-1 w-full ${density === "compact" ? "text-[11.5px]" : "text-[12.5px]"}`}>
          <thead className={isImg(it) ? "hidden" : undefined}>
            <tr className="border-b-2 border-slate-800 text-left text-[9px] uppercase tracking-wide text-slate-500">
              <th className="py-1 pr-2">Test</th>
              <th className="py-1 pr-2">Result</th>
              <th className="py-1 pr-2">Flag</th>
              <th className="py-1 pr-2">Unit</th>
              <th className="py-1 pr-2">Reference</th>
              <th className="py-1 text-center">Range</th>
              {hasPrev && <th className="py-1 pl-2">Previous</th>}
            </tr>
          </thead>
          <tbody>
            {results.map((r: any, i: number) => {
              const head = r.group && r.group !== prevGroup;
              prevGroup = r.group || prevGroup;
              const abn = isAbn(r);
              const pv = prevOf(r.name);
              if (r.text) return (
                <Fragment key={i}>
                  {head && (
                    <tr><td colSpan={cols} className="gh bg-blue-50/80 px-2 pb-0.5 pt-1.5 text-[9.5px] font-black uppercase tracking-wider text-blue-800">{r.group}</td></tr>
                  )}
                  <tr className="rrow">
                    <td colSpan={cols} className="pb-1.5 pt-1">
                      <p className="text-[9.5px] font-black uppercase tracking-wider text-blue-700">{r.name}</p>
                      <p className="whitespace-pre-wrap text-[11.5px] leading-snug text-slate-800">{rich(r.value)}</p>
                    </td>
                  </tr>
                </Fragment>
              );
              return (
                <Fragment key={i}>
                  {head && (
                    <tr><td colSpan={cols} className="gh bg-blue-50/80 px-2 pb-0.5 pt-1.5 text-[9.5px] font-black uppercase tracking-wider text-blue-800">{r.group}</td></tr>
                  )}
                  <tr className={`rrow border-b border-slate-100 ${abn ? "bg-red-50/80" : ""}`}>
                    <td className={`py-1 pr-2 ${abn ? "border-l-[3px] border-red-500 pl-1.5 font-semibold" : ""}`}>{r.name}</td>
                    <td className={`py-1 pr-2 ${abn ? "text-[13px] font-black text-red-600" : "font-semibold"}`}>{r.value}</td>
                    <td className="py-1 pr-2">
                      {abn ? (
                        <span className="inline-block rounded bg-red-600 px-1.5 py-px text-[9.5px] font-black text-white">{r.flag === "H" ? "H ↑" : r.flag === "L" ? "L ↓" : "ABN"}</span>
                      ) : r.flag === "N" ? (
                        <span className="text-[9.5px] text-slate-400">Normal</span>
                      ) : null}
                    </td>
                    <td className="py-1 pr-2 text-slate-600">{r.unit || ""}</td>
                    <td className="py-1 pr-2 text-slate-600">{range(r.low, r.high) || r.ref || ""}</td>
                    <td className="py-1"><RangeBar r={r} /></td>
                    {hasPrev && (
                      <td className="py-1 pl-2 text-[10.5px] text-slate-500">
                        {pv ? <>{pv.value} <span className="text-[8.5px]">({sd(prev.date)})</span></> : "—"}
                      </td>
                    )}
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
        </table>

        {sig.critical?.informedTo && (
          <div className="keep mt-1.5 rounded border border-red-300 bg-red-50 px-2 py-1 text-[9.5px] font-bold text-red-700">
            ⚠ Critical value ({(sig.critical.params || []).join(", ")}) informed to {sig.critical.informedTo} at {new Date(sig.critical.informedAt).toLocaleString("en-GB")}
          </div>
        )}
        {Array.isArray(it.images) && it.images.length > 0 && (
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {it.images.map((m: any) => (
              <figure key={m.id} className="keep m-0">
                <img src={m.url} alt={m.caption || ""} className="w-full rounded-lg border border-slate-200 object-contain" style={{ maxHeight: 220 }} />
                {m.caption && <figcaption className="mt-0.5 text-center text-[9.5px] text-slate-600">{m.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
        {it.interpretation && (
          <div className={isImg(it) ? "keep mt-3 rounded-xl border-2 border-blue-700 bg-blue-50/70 p-3 text-[12.5px] font-semibold leading-6" : "keep mt-2 rounded-lg border-l-4 border-blue-500 bg-blue-50/60 px-3 py-2 text-[11px] leading-5"}>
            <p className="text-[9px] font-black uppercase tracking-wide text-blue-700">{isImg(it) ? "Impression" : "Interpretation / Comment"}</p>
            <p className="mt-0.5 whitespace-pre-wrap">{rich(it.interpretation)}</p>
          </div>
        )}
        {multiPath && (sig.pathologist?.name || it.verifiedBy) && (
          <p className="mt-1 text-right text-[9.5px] text-slate-500">
            {isImg(it) ? "Reporting doctor" : "Verified by"}: <b className="text-slate-700">{sig.pathologist?.name || it.verifiedBy}</b>
            {sig.pathologist?.degree ? ` (${fmtDegree(sig.pathologist.degree)})` : ""}
            {sig.pathologist?.regNo ? ` • Reg. No: ${sig.pathologist.regNo}` : ""}
          </p>
        )}
      </section>
    );
  };

  // End-of-report block: notes, deduped signatures, QR verify strip, footer.
  const EndBlock = ({ list, pageLabel }: { list: any[]; pageLabel?: string }) => {
    const anyImg = list.some((x) => isImg(x.it));
    const paths = distinct((x) => ({ s: x.sig.pathologist, fallback: x.sig.pathologist ? null : x.it.verifiedBy }), list);
    const techs = distinct((x) => ({ s: x.sig.technologist, fallback: x.sig.technologist ? null : x.it.resultEnteredBy }), list);
    const qrItems = list.filter((x) => verifyTokens[x.it.id]);
    return (
      <>
        <ul className="keep mt-3 space-y-0.5 text-[9px] leading-3.5 text-slate-500">
          {!anyImg && <li>H = High, L = Low. Reference ranges are specific to the age and sex of the patient.</li>}
          <li>Results relate only to the sample tested. Clinical correlation recommended.</li>
        </ul>

        <div className="sigrow keep mt-5 grid grid-cols-[1fr_auto_1fr] items-end gap-4">
          <div className="flex flex-wrap gap-4">
            {techs.length ? techs.map((t: any, i: number) => <Signer key={i} title="Prepared by" s={t.s} fallback={t.fallback} />) : <Signer title="Prepared by" s={null} />}
          </div>
          <div className="text-center">
            {qrItems.length ? (
              <div className="flex flex-wrap items-start justify-center gap-2.5">
                {qrItems.map((x: any) => (
                  <div key={x.it.id} className="text-center">
                    <QRCodeSVG value={typeof window !== "undefined" ? window.location.origin + "/verify/" + verifyTokens[x.it.id] : verifyUrl} size={qrItems.length > 3 ? 46 : 56} />
                    <p className="mt-0.5 max-w-[64px] truncate text-[8px] font-bold text-slate-500">{x.it.testCode || x.sampleId}</p>
                  </div>
                ))}
              </div>
            ) : (
              <QRCodeSVG value={verifyUrl || o.orderNo} size={56} />
            )}
            <p className="mt-1 text-[8px] font-black uppercase tracking-wider text-blue-700">Scan to verify</p>
            <p className="text-[8.5px] text-slate-500">{list.length > 1 ? o.orderNo : list[0]?.sampleId}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-4">
            {paths.length ? paths.map((t: any, i: number) => (
              <Signer key={i} title={anyImg && list.length === 1 ? "Reporting doctor" : "Verified by"} s={t.s} fallback={t.fallback} big />
            )) : <Signer title="Verified by" s={null} big />}
          </div>
        </div>

        <div className="keep mt-4 flex items-center gap-3 text-[9px] font-black uppercase tracking-[0.3em] text-slate-400">
          <div className="h-px flex-1 bg-slate-200" /> End of report <div className="h-px flex-1 bg-slate-200" />
        </div>
        {showPg && pageLabel && <div className="mt-1.5 text-right text-[9.5px] font-semibold text-slate-500">{pageLabel}</div>}
        {center?.footerAddress && (
          <div className="keep mt-2.5 rounded-lg bg-gradient-to-r from-blue-700 to-teal-600 px-3 py-1.5 text-center text-[10.5px] font-semibold text-white">{center.footerAddress}</div>
        )}
        <div className="mt-2.5 flex items-center justify-center gap-2 text-[9.5px] font-semibold text-slate-500">
          <span>Powered by</span>
          <img src="/logo.png" alt="Tshastho" className="h-5 object-contain" />
          <span>• Connected Healthcare. Trusted Care.</span>
        </div>
        <p className="mt-0.5 text-center text-[8.5px] text-slate-400">
          {center?.helpline || center?.phone ? `Queries: ${center?.helpline || center?.phone} • ` : ""}Computer generated report. Verify authenticity by scanning the QR code above.
        </p>
      </>
    );
  };

  const Sheet = ({ children, breakAfter }: { children: any; breakAfter?: boolean }) => (
    <div
      data-hdr={hdr}
      className="sheet relative mx-auto mb-6 w-full max-w-[210mm] overflow-hidden rounded-2xl bg-white text-slate-900 shadow-[0_8px_30px_rgba(15,23,42,0.08)]"
      style={{ pageBreakAfter: breakAfter ? "always" : "auto" } as any}
    >
      <div className="pad px-8 pb-7">
        {children}
      </div>
      {/* Repeats on every printed page (Chrome/Edge); hidden on screen. */}
      <div className="print-foot">
        <span>{center?.name || ""} • {p.name} • Memo {o.orderNo}</span>
        <span>{printedAt}</span>
      </div>
    </div>
  );

  const seg = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-[13px] font-semibold transition ${active ? "bg-blue-700 text-white shadow" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`;

  return (
    <div>
      <style>{`
        .print-foot { display: none; }
        .sigrow > :first-child { justify-self: start; }
        .sigrow > :last-child { justify-self: end; }
        .sheet[data-hdr="none"] .hdr-main, .sheet[data-hdr="none"] .hdr-line, .sheet[data-hdr="none"] .hdr-hair { display: none; }
        .sheet[data-hdr="none"] .pad::before { content: ""; display: block; height: ${topGap}mm; }
        .sheet[data-hdr="compact"] .hdr-hair { display: none; }
        .sheet[data-hdr="compact"] .pad { padding: 14px 24px 20px !important; }
        .sheet[data-hdr="compact"] .hdr-main { grid-template-columns: auto 1fr auto; gap: 10px; padding-top: 8px; padding-bottom: 4px; align-items: center; }
        .sheet[data-hdr="compact"] .hdr-main img { height: 36px; width: 36px; }
        .sheet[data-hdr="compact"] .hdr-main > div:first-child > div { height: 36px; width: 36px; font-size: 15px; border-radius: 10px; }
        .sheet[data-hdr="compact"] .hdr-main h1 { font-size: 16px; line-height: 18px; }
        .sheet[data-hdr="compact"] .hdr-main > div:last-child { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0 8px; max-width: 210px; font-size: 8.5px; line-height: 11px; }
        .sheet[data-hdr="compact"] .pbox { padding: 8px 12px; gap: 12px; }
        @media print {
          @page { size: A4; margin: 9mm 10mm 13mm; }
          .diag { background: none !important; min-height: 0 !important; }
          .diag main { padding: 0 !important; max-width: none !important; }
          html, body { height: auto !important; }
          .sheet { width: 100% !important; max-width: none !important; margin: 0 !important;
                   box-shadow: none !important; border-radius: 0 !important; overflow: visible !important; }
          .sheet .pad { padding: 0 !important; }
          .sheet[data-hdr="compact"] .pad { padding: 0 !important; }
          /* Smart breaks: small test blocks stay whole; tall blocks flow with a
             repeated table header; headings never orphan at a page bottom. */
          .test-block { break-inside: avoid; page-break-inside: avoid; }
          .test-block.tall { break-inside: auto; page-break-inside: auto; }
          .tb-head { break-after: avoid; page-break-after: avoid; }
          .keep { break-inside: avoid; page-break-inside: avoid; }
          .sheet thead { display: table-header-group; }
          .sheet tr { break-inside: avoid; page-break-inside: avoid; }
          .sheet .rrow td { padding-top: 2px !important; padding-bottom: 2px !important; }
          .print-foot { display: flex !important; position: fixed; left: 0; right: 0; bottom: -9mm;
                        justify-content: space-between; font-size: 8px; color: #94a3b8;
                        border-top: 1px solid #e2e8f0; padding-top: 3px; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* ---------- Screen toolbar (never prints) ---------- */}
      <div className="print:hidden mb-4 rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => window.print()} className={ui.btn + " !rounded-full"}>🖨 Print report</button>
          <div className="flex items-center gap-1 rounded-full bg-slate-50 p-1 ring-1 ring-slate-200">
            <button onClick={() => setLayout("combined")} className={seg(layout === "combined")}>Combined A4</button>
            <button onClick={() => setLayout("single")} className={seg(layout === "single")}>One test / page</button>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-slate-50 p-1 ring-1 ring-slate-200">
            <button onClick={() => setDensity("compact")} className={seg(density === "compact")}>Compact</button>
            <button onClick={() => setDensity("comfort")} className={seg(density === "comfort")}>Comfort</button>
          </div>
          <select value={hdr} onChange={(e) => chgHdr(e.target.value as Hdr)} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm">
            <option value="compact">Header: Compact</option>
            <option value="full">Header: Full</option>
            <option value="none">Header: Blank (letterhead paper)</option>
          </select>
          {hdr === "none" && (
            <label className="flex items-center gap-1 text-sm text-slate-600">Top gap
              <input type="number" min={0} max={80} value={topGap} onChange={(e) => chgGap(Math.max(0, Math.min(80, Number(e.target.value) || 0)))} className="w-16 rounded border border-slate-300 px-1 py-0.5" /> mm
            </label>
          )}
          <label className="flex items-center gap-1 text-sm text-slate-600"><input type="checkbox" checked={showPg} onChange={(e) => chgPg(e.target.checked)} /> Page info</label>
          {!pub && <Link href={`/diagnostic/orders/${id}`} className={ui.btnGhost}>← Order</Link>}
          {!pub && <Link href="/diagnostic/lab" className={ui.btnGhost}>Lab</Link>}
          {!pub && <ShareReport orderId={id} />}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
          <span><b className="text-slate-700">{preps.length}</b> verified test{preps.length > 1 ? "s" : ""}</span>
          {totalAbn > 0
            ? <span className="font-bold text-red-600">{totalAbn} abnormal finding{totalAbn > 1 ? "s" : ""}</span>
            : preps.length > 0 && <span className="font-bold text-emerald-600">All values within reference range</span>}
          <span>{combined ? "All tests flow on shared A4 pages — small tests pack together, long ones break cleanly." : "Each test starts on its own page."}</span>
          {preps.map((x: any) => verifyTokens[x.it.id] ? (
            <a key={x.it.id} href={"/verify/" + verifyTokens[x.it.id]} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 hover:underline">Verify {x.it.testCode || x.it.testName} ↗</a>
          ) : null)}
        </div>
      </div>

      {items.length === 0 && (
        <div className={ui.card + " text-center text-sm text-slate-500"}>No verified results. Enter and verify results in Lab first.</div>
      )}

      {items.length > 0 && (combined ? (
        <Sheet>
          <Header />
          <PatientBox barcodeValue={o.orderNo} title={preps.every((x: any) => !isImg(x.it)) ? "Laboratory Report" : "Diagnostic Report"} />
          <IndexStrip />
          {preps.map((x: any, i: number) => <TestBlock key={x.it.id} x={x} index={i} />)}
          <EndBlock list={preps} pageLabel={`${preps.length} test reports • Memo ${o.orderNo}`} />
        </Sheet>
      ) : (
        preps.map((x: any, idx: number) => (
          <Sheet key={x.it.id} breakAfter={idx < preps.length - 1}>
            <Header />
            <PatientBox barcodeValue={x.sampleId} title={reportTitle(x.it)} />
            <TestBlock x={x} index={idx} />
            <EndBlock list={[x]} pageLabel={`Page ${idx + 1} of ${preps.length}`} />
          </Sheet>
        ))
      ))}
    </div>
  );
}
