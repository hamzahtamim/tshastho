"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Upload, Fingerprint } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };

function parseCsv(text: string): string[][] {
  const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  if (!lines.length) return [];
  const delim = ([",", "\t", ";"] as const).map((d) => [d, lines[0].split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  return lines.map((l) => l.split(delim).map((x) => x.trim().replace(/^"|"$/g, "")));
}
function parseDate(s: string, fmt: string): string | null {
  const t = s.trim();
  let y = "", m = "", d = "";
  if (fmt === "YMD") { const x = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (!x) return null; [, y, m, d] = x; }
  else { const x = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); if (!x) return null; y = x[3]; if (fmt === "DMY") { d = x[1]; m = x[2]; } else { m = x[1]; d = x[2]; } }
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}
function parseTime(s: string): string | null {
  const x = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!x) return null;
  let h = Number(x[1]); const ap = (x[3] || "").toUpperCase();
  if (ap === "PM" && h < 12) h += 12; if (ap === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${x[2]}`;
}
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export default function BiometricPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [tab, setTab] = useState<"map" | "import">("map");
  const [staff, setStaff] = useState<any[]>([]);
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [raw, setRaw] = useState<string[][]>([]);
  const [hasHeader, setHasHeader] = useState(true);
  const [cId, setCId] = useState(0), [cDt, setCDt] = useState(1), [cTime, setCTime] = useState(-1);
  const [fmt, setFmt] = useState("YMD");
  const [overwrite, setOverwrite] = useState(false);
  const [res, setRes] = useState<any>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/biometric", { credentials: "include" });
    const j = await r.json();
    if (r.ok) { setStaff(j.staff); setEdit(Object.fromEntries(j.staff.map((s: any) => [s.id, s.deviceUserId]))); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function saveMap(id: string) {
    const r = await fetch("/api/diagnostic/hr/biometric", { method: "PUT", ...J, body: JSON.stringify({ staffId: id, deviceUserId: edit[id] || "" }) });
    const j = await r.json();
    setMsg(r.ok ? "Saved" : j.message || "Failed"); if (r.ok) await load();
  }
  const body = hasHeader ? raw.slice(1) : raw;
  const rows = useMemo(() => {
    const out: { deviceUserId: string; at: string }[] = [];
    for (const r of body) {
      const id = (r[cId] || "").trim(); if (!id) continue;
      const dtCell = r[cDt] || "";
      const dateStr = cTime >= 0 ? dtCell : dtCell.split(/[ T]/)[0];
      const timeStr = cTime >= 0 ? r[cTime] || "" : dtCell.split(/[ T]/).slice(1).join(" ");
      const date = parseDate(dateStr, fmt), time = parseTime(timeStr);
      if (date && time) out.push({ deviceUserId: id, at: `${date} ${time}` });
    }
    return out;
  }, [body, cId, cDt, cTime, fmt]);

  async function onFile(f: File | undefined) {
    if (!f) return;
    const t = await f.text();
    setRaw(parseCsv(t)); setRes(null); setMsg("");
  }
  async function run(dryRun: boolean) {
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/hr/biometric", { method: "POST", ...J, body: JSON.stringify({ rows, overwrite, dryRun }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Failed");
      setRes(j); if (!dryRun) setMsg("Import shesh");
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const head = raw[0] || [];
  const Col = ({ v, set, none }: { v: number; set: (n: number) => void; none?: boolean }) => (
    <select className={ui.field} value={v} onChange={(e) => set(Number(e.target.value))}>
      {none && <option value={-1}>(none)</option>}
      {head.map((h, i) => <option key={i} value={i}>{i + 1}: {hasHeader ? h : raw[0]?.[i]}</option>)}
    </select>
  );
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title="Biometric machine" sub="Match machine user IDs to staff, then import attendance from a CSV." icon={Fingerprint}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>
      <div className="flex gap-2">
        {([["map", "ID mapping"], ["import", "CSV import"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={"rounded-full px-4 py-2 text-sm font-bold " + (tab === k ? "bg-gradient-to-r from-[#0a2a78] to-[#1383c9] text-white shadow" : "border border-slate-200 bg-white text-slate-600")}>{l}</button>
        ))}
      </div>
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">{msg}</div>}

      {tab === "map" && staff.map((s) => (
        <div key={s.id} className={CARD + " flex items-center gap-2 !p-3"}>
          <div className="min-w-0 flex-1"><div className="truncate font-bold">{s.name}</div><div className="text-xs text-slate-500">{s.role}</div></div>
          <input className={ui.field + " !w-28"} placeholder="Machine ID" value={edit[s.id] ?? ""} onChange={(e) => setEdit({ ...edit, [s.id]: e.target.value })} />
          <button onClick={() => saveMap(s.id)} disabled={(edit[s.id] ?? "") === s.deviceUserId} className={ui.btn}>Save</button>
        </div>
      ))}

      {tab === "import" && (
        <div className={CARD + " space-y-3"}>
          <label className={ui.btnGhost + " flex cursor-pointer items-center justify-center gap-2"}><Upload size={16} /> Select CSV file
            <input type="file" accept=".csv,.txt,.tsv" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
          {raw.length > 0 && (
            <>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} /> First row has column names</label>
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0"><label className={ui.label}>Machine user ID column</label><Col v={cId} set={setCId} /></div>
                <div className="min-w-0"><label className={ui.label}>Date (ba date+time) column</label><Col v={cDt} set={setCDt} /></div>
                <div className="min-w-0"><label className={ui.label}>Alada Time column</label><Col v={cTime} set={setCTime} none /></div>
                <div className="min-w-0"><label className={ui.label}>Date format</label>
                  <select className={ui.field} value={fmt} onChange={(e) => setFmt(e.target.value)}><option value="YMD">2026-11-30</option><option value="DMY">30/11/2026</option><option value="MDY">11/30/2026</option></select></div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">Parsed: <b>{rows.length}</b> punch / {body.length} line{rows[0] ? ` · first: ${rows[0].deviceUserId} @ ${rows[0].at}` : ""}</div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} /> Ager attendance thakle replace korbo</label>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => run(true)} disabled={busy || !rows.length} className={ui.btnGhost + " flex items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Preview</button>
                <button onClick={() => window.confirm("Import now?") && run(false)} disabled={busy || !res || !res.dryRun || (!res.create && !res.update)} className={ui.btn}>Import</button>
              </div>
            </>
          )}
          {res && (
            <div className="space-y-2 text-sm">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-emerald-50 p-2"><div className="text-xl font-black text-emerald-600">{res.create}</div><div className="text-[11px]">notun</div></div>
                <div className="rounded-xl bg-amber-50 p-2"><div className="text-xl font-black text-amber-600">{res.update}</div><div className="text-[11px]">update</div></div>
                <div className="rounded-xl bg-slate-100 p-2"><div className="text-xl font-black">{res.skipped}</div><div className="text-[11px]">skipped (already exists)</div></div>
              </div>
              {res.unmatchedCount > 0 && <div className="rounded-xl bg-red-50 p-2 text-xs text-red-700">No mapping ({res.unmatchedCount}): {res.unmatched.join(", ")}</div>}
              {res.inactive > 0 && <div className="text-xs text-slate-500">Inactive staff skip: {res.inactive}</div>}
              {res.futureSkipped > 0 && <div className="text-xs text-slate-500">Future tarikh skip: {res.futureSkipped}</div>}
              {res.sample.map((x: any, i: number) => (
                <div key={i} className="flex justify-between rounded-lg bg-slate-50 px-2 py-1 text-xs"><span>{x.name} · {x.date}</span><span>{hm(x.in)}{x.out != null ? ` – ${hm(x.out)}` : ""} · {x.status}{x.lateMin ? ` (${x.lateMin}m late)` : ""}</span></div>
              ))}
              <div className="text-[11px] text-slate-400">Punches of night shifts (after midnight) are counted as a separate day; review those staff manually.</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
