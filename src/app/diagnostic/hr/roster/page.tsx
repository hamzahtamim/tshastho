"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, CalendarRange } from "lucide-react";

const today = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const addDay = (d: string, i: number) => new Date(Date.parse(d) + i * 86400000).toISOString().slice(0, 10);
const wd = (d: string) => new Date(d + "T00:00:00Z").getUTCDay();
const WD = ["Rob", "Som", "Mon", "Bud", "Bri", "Shu", "Sho"];

export default function RosterPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [from, setFrom] = useState(today());
  const [days, setDays] = useState(7);
  const [staff, setStaff] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [rows, setRows] = useState<any[]>([]);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<"shift" | "off">("shift");
  const [shiftId, setShiftId] = useState("");
  const [wds, setWds] = useState<Set<number>>(new Set([0, 1, 2, 3, 4, 5, 6]));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const dates = useMemo(() => Array.from({ length: days }, (_, i) => addDay(from, i)), [from, days]);
  const J = { credentials: "include" as const };

  const loadGrid = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/hr/roster?from=${dates[0]}&to=${dates[dates.length - 1]}`, J);
    if (r.ok) setRows(await r.json());
  }, [dates]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/staff", J).then((r) => r.json()).then((d) => d.success && setStaff(d.staff.filter((s: any) => s.isActive)));
    fetch("/api/diagnostic/hr/shifts", J).then((r) => r.json()).then((d) => { if (Array.isArray(d)) { const a = d.filter((s) => s.isActive); setShifts(a); if (a[0]) setShiftId(a[0].id); } });
  }, [user]);
  useEffect(() => { if (user) loadGrid(); }, [user, loadGrid]);

  const cell = useMemo(() => {
    const m = new Map<string, any>();
    rows.forEach((r) => m.set(r.staffId + "|" + r.date, r));
    return m;
  }, [rows]);
  const sname = new Map(shifts.map((s) => [s.id, s.name]));

  async function apply() {
    setMsg("");
    const ds = dates.filter((d) => wds.has(wd(d)));
    if (!sel.size) return setMsg("Select staff");
    if (!ds.length) return setMsg("No day selected");
    if (mode === "shift" && !shiftId) return setMsg("Age Setup-e shift banan");
    setBusy(true);
    const r = await fetch("/api/diagnostic/hr/roster", {
      ...J, method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ staffIds: [...sel], dates: ds, isOff: mode === "off", shiftId: mode === "off" ? null : shiftId }),
    });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setMsg(d.message || "Hoyni");
    setMsg(`${d.count} entries saved ✓`); loadGrid();
  }
  const tog = <T,>(s: Set<T>, v: T, set: (x: Set<T>) => void) => { const n = new Set(s); if (n.has(v)) n.delete(v); else n.add(v); set(n); };

  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <PageHead title="Duty Roster" sub="Assign shifts or days off to many staff across many days at once" icon={CalendarRange}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>

      <div className={CARD + " space-y-3"}>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={ui.label}>Shuru</label><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={ui.field} /></div>
          <div><label className={ui.label}>Koydin</label>
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={ui.field}>{[7, 14, 21, 31].map((n) => <option key={n} value={n}>{n} days</option>)}</select></div>
        </div>
        <div>
          <label className={ui.label}>Kon kon bar-e apply</label>
          <div className="flex flex-wrap gap-1.5">
            {WD.map((n, i) => (
              <button key={i} onClick={() => tog(wds, i, setWds)} className={"rounded-full px-3 py-1 text-xs font-bold " + (wds.has(i) ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500")}>{n}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setMode("shift")} className={"flex-1 rounded-xl py-2 text-sm font-bold " + (mode === "shift" ? "bg-blue-600 text-white" : "bg-slate-100")}>Shift</button>
          <button onClick={() => setMode("off")} className={"flex-1 rounded-xl py-2 text-sm font-bold " + (mode === "off" ? "bg-slate-700 text-white" : "bg-slate-100")}>Off day</button>
        </div>
        {mode === "shift" && (
          <select value={shiftId} onChange={(e) => setShiftId(e.target.value)} className={ui.field}>
            {shifts.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.startTime}-{s.endTime})</option>)}
          </select>
        )}
        <div>
          <div className="mb-1 flex items-center justify-between"><label className={ui.label + " !mb-0"}>Staff ({sel.size})</label>
            <button onClick={() => setSel(sel.size === staff.length ? new Set() : new Set(staff.map((s) => s.id)))} className="text-xs font-semibold text-blue-600">{sel.size === staff.length ? "Clear" : "Shob select"}</button></div>
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-slate-200 p-2">
            {staff.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={sel.has(s.id)} onChange={() => tog(sel, s.id, setSel)} /> {s.name || s.email} <span className="text-xs text-slate-400">{s.role}</span></label>
            ))}
          </div>
        </div>
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button onClick={apply} disabled={busy} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Roster save</button>
      </div>

      <div className={CARD + " overflow-x-auto !p-0"}>
        <table className="min-w-full text-xs">
          <thead><tr className="bg-slate-50">
            <th className="sticky left-0 bg-slate-50 p-2 text-left">Staff</th>
            {dates.map((d) => <th key={d} className="p-2 text-center font-semibold"><div>{d.slice(8)}</div><div className="text-[10px] text-slate-400">{WD[wd(d)]}</div></th>)}
          </tr></thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="sticky left-0 whitespace-nowrap bg-white p-2 font-bold">{s.name || s.email}</td>
                {dates.map((d) => {
                  const c = cell.get(s.id + "|" + d);
                  return (
                    <td key={d} className="p-1 text-center">
                      {c ? c.isOff ? <span className="rounded bg-slate-200 px-1.5 py-0.5 font-bold text-slate-600">OFF</span>
                        : <span className="rounded bg-blue-100 px-1.5 py-0.5 font-bold text-blue-700">{(sname.get(c.shiftId) || "?").slice(0, 3)}</span>
                        : <span className="text-slate-300">-</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
