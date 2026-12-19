"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save, ShieldAlert, Settings2, CheckCircle2 } from "lucide-react";
import { useT } from "@/i18n/doctor-extra";

// Region presets ekhanei (age "@/lib/region/presets" import chhilo, kintu oi
// file repo-te chhilo na bole page/API load-i hoto na). BD default schema-r
// default-er shathe miliye.
const REGIONS = [
  { code: "BD", name: "Bangladesh", currency: "BDT", timezone: "Asia/Dhaka", dateFormat: "DD/MM/YYYY", language: "bn", bookingMode: "SERIAL", feeCollector: "RECEPTION", reportVisitFreeDays: 7, privacyLabel: "Bangladesh PDPA / DGHS", licenseLabel: "BMDC Registration No." },
  { code: "IN", name: "India", currency: "INR", timezone: "Asia/Kolkata", dateFormat: "DD/MM/YYYY", language: "hi", bookingMode: "SLOT", feeCollector: "RECEPTION", reportVisitFreeDays: 7, privacyLabel: "DPDP Act 2023", licenseLabel: "NMC Registration No." },
  { code: "PK", name: "Pakistan", currency: "PKR", timezone: "Asia/Karachi", dateFormat: "DD/MM/YYYY", language: "ur", bookingMode: "SERIAL", feeCollector: "RECEPTION", reportVisitFreeDays: 7, privacyLabel: "PECA / PDPB", licenseLabel: "PMC Registration No." },
  { code: "MY", name: "Malaysia", currency: "MYR", timezone: "Asia/Kuala_Lumpur", dateFormat: "DD/MM/YYYY", language: "ms", bookingMode: "SLOT", feeCollector: "DOCTOR", reportVisitFreeDays: 14, privacyLabel: "PDPA 2010", licenseLabel: "MMC Registration No." },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", timezone: "Asia/Riyadh", dateFormat: "DD/MM/YYYY", language: "ar", bookingMode: "SLOT", feeCollector: "RECEPTION", reportVisitFreeDays: 14, privacyLabel: "PDPL", licenseLabel: "SCFHS License No." },
  { code: "AE", name: "UAE", currency: "AED", timezone: "Asia/Dubai", dateFormat: "DD/MM/YYYY", language: "ar", bookingMode: "SLOT", feeCollector: "RECEPTION", reportVisitFreeDays: 14, privacyLabel: "UAE PDPL", licenseLabel: "DHA/DOH License No." },
  { code: "GB", name: "United Kingdom", currency: "GBP", timezone: "Europe/London", dateFormat: "DD/MM/YYYY", language: "en", bookingMode: "SLOT", feeCollector: "DOCTOR", reportVisitFreeDays: 14, privacyLabel: "UK GDPR", licenseLabel: "GMC Registration No." },
  { code: "US", name: "United States", currency: "USD", timezone: "America/New_York", dateFormat: "MM/DD/YYYY", language: "en", bookingMode: "SLOT", feeCollector: "DOCTOR", reportVisitFreeDays: 14, privacyLabel: "HIPAA", licenseLabel: "State License No." },
];
const getRegion = (code?: string | null) => REGIONS.find((r) => r.code === code) || REGIONS[0];
const AGENT_COMMISSION_NOTE = "Agent commission dile rogi-r fee theke agent-ke ongsho jabe. Nijer desher niyom (BMDC code of conduct) mene chalu korun — referral-er binimoye commission onek jaygay nishiddho.";


const card = "bg-white rounded-3xl border border-slate-100 p-5 shadow-sm";
const inp = "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none bg-white";
const lbl = "text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 block";
const chip = (on: boolean) => "px-3 py-1.5 rounded-full text-xs font-bold border transition " + (on ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white border-transparent shadow" : "bg-white text-slate-600 border-slate-200");
const LANGS: [string, string][] = [["en", "English"], ["bn", "বাংলা"], ["hi", "हिन्दी"], ["ur", "اردو"], ["ms", "Melayu"], ["ar", "العربية"]];
const DATES = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];

export default function PracticeSettingsPage() {
  const T = useT();
  const router = useRouter();
  const [f, setF] = useState<any>(null);
  const [saved, setSaved] = useState(true);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const snapshot = useRef("");

  const [loadError, setLoadError] = useState("");
  const load = () => {
    setLoadError("");
    fetch("/api/doctor/practice-settings", { credentials: "include" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.settings) throw new Error(d.message || d.error || "Settings load hoyni");
        // Purono/partial row holeo faka field-e page atke jabe na
        const base = getRegion(d.settings.regionCode);
        const merged = {
          regionCode: base.code, currency: base.currency, timezone: base.timezone,
          dateFormat: base.dateFormat, language: base.language,
          defaultBookingMode: base.bookingMode, feeCollector: base.feeCollector,
          reportVisitFreeDays: base.reportVisitFreeDays, agentCommissionEnabled: false,
          licenseNumber: "", ...d.settings,
        };
        if (!merged.licenseNumber) merged.licenseNumber = "";
        setF(merged); setSaved(!!d.saved); snapshot.current = JSON.stringify(merged);
      })
      .catch((e) => setLoadError(e?.message || T("Failed")));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const region = useMemo(() => getRegion(f?.regionCode), [f?.regionCode]);
  const dirty = !!f && JSON.stringify(f) !== snapshot.current;

  const pickRegion = (code: string) => {
    const r = getRegion(code);
    setF({ ...f, regionCode: r.code, currency: r.currency, timezone: r.timezone, dateFormat: r.dateFormat, language: r.language, defaultBookingMode: r.bookingMode, feeCollector: r.feeCollector, reportVisitFreeDays: r.reportVisitFreeDays });
    setMsg(T("Region defaults applied. Review and save."));
  };

  const save = async () => {
    setSaving(true); setMsg("");
    try {
      const r = await fetch("/api/doctor/practice-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setSaved(true); snapshot.current = JSON.stringify(f); setMsg(T("Saved")); } else setMsg(d.message || d.error || T("Failed"));
    } catch { setMsg(T("Internet lagbe")); }
    setSaving(false);
  };

  if (!f) return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-3xl mx-auto space-y-4 pt-6">
        {(loadError || msg) && <div className="rounded-2xl bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3 flex items-center justify-between gap-3"><span>{loadError || msg}</span>{loadError && <button onClick={load} className="font-extrabold underline shrink-0">Retry</button>}</div>}
        {[1, 2, 3].map((i) => (<div key={i} className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm animate-pulse space-y-3"><div className="h-4 bg-slate-200 rounded-full w-1/3" /><div className="h-10 bg-slate-100 rounded-2xl w-full" /><div className="h-10 bg-slate-100 rounded-2xl w-2/3" /></div>))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <div className="bg-gradient-to-br from-blue-700 via-blue-600 to-teal-500 text-white px-4 pt-4 pb-5 shadow-lg">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3">
            <button onClick={() => router.back()} className="p-2 bg-white/15 hover:bg-white/25 rounded-xl"><ArrowLeft size={20} /></button>
            <div className="flex-1 min-w-0">
              <h1 className="font-extrabold text-lg leading-tight flex items-center gap-2"><Settings2 size={19} /> {T("Practice Settings")}</h1>
              <p className="text-xs text-blue-100">{region.name} · {f.currency} · {f.timezone}</p>
            </div>
            {dirty
              ? <span className="text-[11px] font-extrabold bg-amber-400 text-amber-900 px-2.5 py-1 rounded-full shrink-0">{T("Unsaved changes")}</span>
              : saved && <span className="text-[11px] font-extrabold bg-white/20 px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1"><CheckCircle2 size={12} /> {T("Saved")}</span>}
          </div>
          <div className="grid grid-cols-4 gap-2 mt-4">
            {[[T("Region"), region.name], [T("Currency"), f.currency], [T("Booking mode"), f.defaultBookingMode === "SLOT" ? T("Time slot") : T("Serial (token)")], [T("Free report-visit days"), f.reportVisitFreeDays]].map(([l, v]: any) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-2xl px-3 py-2.5 border border-white/20 min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-100 truncate">{l}</div>
                <div className="text-sm font-extrabold leading-tight truncate">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4">
        {msg && <div className="rounded-xl bg-blue-50 border border-blue-100 text-blue-700 text-sm px-4 py-3">{msg}</div>}
        {!saved && <div className="rounded-xl bg-amber-50 border border-amber-100 text-amber-700 text-xs font-semibold px-4 py-3">{T("Not saved yet. Showing Bangladesh defaults.")}</div>}

        <div className={card}>
          <label className={lbl}>{T("Region")}</label>
          <div className="flex flex-wrap gap-2">{REGIONS.map((r) => (<button key={r.code} type="button" onClick={() => pickRegion(r.code)} className={chip(f.regionCode === r.code)}>{r.name}</button>))}</div>
          <p className="text-xs text-slate-500 mt-3">{T("Privacy law")}: {region.privacyLabel}</p>
        </div>

        <div className={card + " space-y-4"}>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={lbl}>{T("Currency")}</label><input className={inp} maxLength={3} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value.toUpperCase() })} /></div>
            <div><label className={lbl}>{T("Timezone")}</label><input className={inp} value={f.timezone} onChange={(e) => setF({ ...f, timezone: e.target.value })} /></div>
          </div>
          <div>
            <label className={lbl}>{T("Date format")}</label>
            <div className="flex flex-wrap gap-2">{DATES.map((d) => (<button key={d} type="button" onClick={() => setF({ ...f, dateFormat: d })} className={chip(f.dateFormat === d)}>{d}</button>))}</div>
          </div>
          <div>
            <label className={lbl}>{T("Language")}</label>
            <div className="flex flex-wrap gap-2">{LANGS.map(([c, n]) => (<button key={c} type="button" onClick={() => setF({ ...f, language: c })} className={chip(f.language === c)}>{n}</button>))}</div>
          </div>
        </div>

        <div className={card + " space-y-4"}>
          <div>
            <label className={lbl}>{T("Booking mode")}</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setF({ ...f, defaultBookingMode: "SERIAL" })} className={chip(f.defaultBookingMode === "SERIAL")}>{T("Serial (token)")}</button>
              <button type="button" onClick={() => setF({ ...f, defaultBookingMode: "SLOT" })} className={chip(f.defaultBookingMode === "SLOT")}>{T("Time slot")}</button>
            </div>
          </div>
          <div>
            <label className={lbl}>{T("Who collects the fee")}</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setF({ ...f, feeCollector: "RECEPTION" })} className={chip(f.feeCollector === "RECEPTION")}>{T("Reception / assistant")}</button>
              <button type="button" onClick={() => setF({ ...f, feeCollector: "DOCTOR" })} className={chip(f.feeCollector === "DOCTOR")}>{T("Doctor")}</button>
            </div>
          </div>
          <div>
            <label className={lbl}>{T("Free report-visit days")}</label>
            <input className={inp} type="number" min={0} max={90} inputMode="numeric" value={f.reportVisitFreeDays} onChange={(e) => setF({ ...f, reportVisitFreeDays: Number(e.target.value) || 0 })} />
          </div>
          <div>
            <label className={lbl}>{region.licenseLabel}</label>
            <input className={inp} value={f.licenseNumber || ""} onChange={(e) => setF({ ...f, licenseNumber: e.target.value })} />
          </div>
        </div>

        <div className={card}>
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={!!f.agentCommissionEnabled} onChange={(e) => setF({ ...f, agentCommissionEnabled: e.target.checked })} /> {T("Enable agent commission")}</label>
          <div className="mt-3 flex gap-2 rounded-xl bg-amber-50 border border-amber-100 p-3 text-xs text-amber-800"><ShieldAlert size={16} className="shrink-0 mt-0.5" /><span>{AGENT_COMMISSION_NOTE}</span></div>
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-4 py-3">
        <div className="max-w-3xl mx-auto">
          <button disabled={saving} onClick={save} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"><Save size={16} /> {saving ? T("Saving...") : T("Save settings")}</button>
        </div>
      </div>
    </div>
  );
}
