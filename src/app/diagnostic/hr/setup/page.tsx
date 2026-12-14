"use client";

import { QRCodeSVG } from "qrcode.react";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Clock, MapPin, CalendarOff, PartyPopper, Plus, Trash2, Crosshair, ArrowLeft, Copy } from "lucide-react";

async function api(url: string, method = "GET", body?: any) {
  const r = await fetch(url, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.message || "Hoyni");
  return d;
}

export default function HrSetup() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [tab, setTab] = useState<"shift" | "geo" | "leave" | "holiday">("shift");
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const tabs = [["shift", "Shift", Clock], ["geo", "Location", MapPin], ["leave", "Leave", CalendarOff], ["holiday", "Holiday", PartyPopper]] as const;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="HR Setup" sub="Shifts, branch location, leave and holidays" icon={Clock}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Staff HR</Link>
      </PageHead>
      <div className="flex gap-2 overflow-x-auto">
        {tabs.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k as any)}
            className={"flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold " + (tab === k ? "bg-gradient-to-r from-blue-600 to-teal-500 text-white shadow" : "border border-slate-200 bg-white text-slate-600")}>
            <I size={14} /> {l}
          </button>
        ))}
      </div>
      {tab === "shift" && <Shifts />}
      {tab === "geo" && <Geo />}
      {tab === "leave" && <Leaves />}
      {tab === "holiday" && <Holidays />}
    </div>
  );
}

function Shifts() {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState<any>({ name: "", startTime: "09:00", endTime: "17:00", graceMin: 10, isNight: false });
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/api/diagnostic/hr/shifts").then(setRows).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function add() {
    setMsg("");
    try { await api("/api/diagnostic/hr/shifts", "POST", { ...f, graceMin: Number(f.graceMin) }); setF({ ...f, name: "" }); load(); } catch (e: any) { setMsg(e.message); }
  }
  return (
    <div className="space-y-3">
      <div className={CARD + " space-y-3"}>
        <div className="font-black">Notun shift</div>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Naam (Morning / Evening / Night)" className={ui.field} />
        <div className="grid grid-cols-3 gap-2">
          <div><label className={ui.label}>Shuru</label><input type="time" value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} className={ui.field} /></div>
          <div><label className={ui.label}>Shesh</label><input type="time" value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} className={ui.field} /></div>
          <div><label className={ui.label}>Grace (min)</label><input type="number" value={f.graceMin} onChange={(e) => setF({ ...f, graceMin: e.target.value })} className={ui.field} /></div>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.isNight} onChange={(e) => setF({ ...f, isNight: e.target.checked })} /> Night shift (crosses midnight)</label>
        {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
        <button onClick={add} className={ui.btn + " flex items-center gap-1"}><Plus size={14} /> Shift add</button>
      </div>
      {rows.map((s) => (
        <div key={s.id} className={CARD + " !p-3 flex items-center justify-between " + (s.isActive ? "" : "opacity-50")}>
          <div><div className="font-bold">{s.name}{s.isNight ? " 🌙" : ""}</div><div className="text-xs text-slate-500">{s.startTime} - {s.endTime} · grace {s.graceMin}m</div></div>
          <button onClick={() => api("/api/diagnostic/hr/shifts", "PATCH", { id: s.id, isActive: !s.isActive }).then(load)} className={ui.btnGhost}>{s.isActive ? "Bondho" : "Chalu"}</button>
        </div>
      ))}
    </div>
  );
}

function Geo() {
  const [rows, setRows] = useState<any[]>([]);
  const [ed, setEd] = useState<Record<string, any>>({});
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/api/diagnostic/hr/geo").then(setRows).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  const cur = (b: any) => ed[b.id] || { lat: b.geo?.lat ?? "", lng: b.geo?.lng ?? "", radiusM: b.geo?.radiusM ?? 100 };
  const set = (b: any, v: any) => setEd({ ...ed, [b.id]: { ...cur(b), ...v } });
  function here(b: any) {
    navigator.geolocation.getCurrentPosition(
      (p) => set(b, { lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) }),
      () => setMsg("Allow location permission"), { enableHighAccuracy: true, timeout: 15000 });
  }
  async function save(b: any, rotateQr = false) {
    setMsg("");
    const v = cur(b);
    try { await api("/api/diagnostic/hr/geo", "POST", { branchId: b.id, lat: v.lat, lng: v.lng, radiusM: v.radiusM, rotateQr }); setMsg("Saved ✓"); load(); } catch (e: any) { setMsg(e.message); }
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500">Stand at the branch, press "Use current location", then Save. Staff can check in only within this radius.</p>
      {msg && <div className="rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">{msg}</div>}
      {rows.map((b) => {
        const v = cur(b);
        const link = b.geo?.qrToken ? `${location.origin}/diagnostic/attendance?qr=${b.geo.qrToken}` : "";
        return (
          <div key={b.id} className={CARD + " space-y-3"}>
            <div className="flex items-center justify-between"><div className="font-bold">{b.name || b.id}</div>
              <span className={ui.pill + (b.geo ? " bg-emerald-100 text-emerald-700" : " bg-amber-100 text-amber-700")}>{b.geo ? "Set" : "Not set"}</span></div>
            <div className="grid grid-cols-3 gap-2">
              <div><label className={ui.label}>Lat</label><input value={v.lat} onChange={(e) => set(b, { lat: e.target.value })} className={ui.field} /></div>
              <div><label className={ui.label}>Lng</label><input value={v.lng} onChange={(e) => set(b, { lng: e.target.value })} className={ui.field} /></div>
              <div><label className={ui.label}>Radius (m)</label><input type="number" value={v.radiusM} onChange={(e) => set(b, { radiusM: e.target.value })} className={ui.field} /></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => here(b)} className={ui.btnGhost + " flex items-center gap-1"}><Crosshair size={14} /> Use current location</button>
              <button onClick={() => save(b)} className={ui.btn}>Save</button>
              {b.geo && <button onClick={() => save(b, true)} className={ui.btnGhost}>QR reset</button>}
            </div>
            {link && (
              <div className="rounded-xl bg-slate-50 p-2 text-xs text-slate-600">
                <div className="mb-1 font-bold">Ajker QR link (protidin bodlay)</div>
                <div className="mb-2 flex justify-center rounded-xl bg-white p-3"><QRCodeSVG value={link} size={168} id={"qr-" + b.id} /></div>
                <button className={ui.btnGhost + " mb-2 w-full"} onClick={() => {
                  const el = document.getElementById("qr-" + b.id); if (!el) return;
                  const w = window.open("", "_blank"); if (!w) return;
                  const svg = el.outerHTML.replace(/width="\d+"/, 'width="360"').replace(/height="\d+"/, 'height="360"');
                  w.document.write(`<html><body style="font-family:sans-serif;text-align:center;padding:40px"><h2>${b.name || ""} - Attendance QR</h2>${svg}<p>Scan to check in</p></body></html>`);
                  w.document.close(); w.print();
                }}>QR print</button>
                <div className="flex items-center gap-2"><span className="truncate">{link}</span>
                  <button onClick={() => navigator.clipboard?.writeText(link)}><Copy size={14} /></button></div>
              </div>
            )}
          </div>
        );
      })}
      {rows.length === 0 && <div className={CARD + " text-center text-slate-500"}>No branches</div>}
    </div>
  );
}

function Leaves() {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState<any>({ name: "", daysPerYear: 0, isPaid: true });
  const [ed, setEd] = useState<Record<string, any>>({});
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/api/diagnostic/hr/leave-types").then(setRows).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function add() { setMsg(""); try { await api("/api/diagnostic/hr/leave-types", "POST", { ...f, daysPerYear: Number(f.daysPerYear) }); setF({ name: "", daysPerYear: 0, isPaid: true }); load(); } catch (e: any) { setMsg(e.message); } }
  async function patch(id: string, data: any) { try { await api("/api/diagnostic/hr/leave-types", "PATCH", { id, ...data }); setEd({ ...ed, [id]: undefined }); load(); } catch (e: any) { setMsg(e.message); } }
  return (
    <div className="space-y-3">
      {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
      {rows.map((t) => (
        <div key={t.id} className={CARD + " !p-3 flex items-center gap-2 " + (t.isActive ? "" : "opacity-50")}>
          <div className="min-w-0 flex-1"><div className="truncate font-bold">{t.name}</div><div className="text-xs text-slate-500">{t.isPaid ? "Paid" : "Unpaid"} · bochorey</div></div>
          <input type="number" value={ed[t.id] ?? Number(t.daysPerYear)} onChange={(e) => setEd({ ...ed, [t.id]: e.target.value })} className={ui.field + " !w-20"} />
          {ed[t.id] !== undefined && <button onClick={() => patch(t.id, { daysPerYear: Number(ed[t.id]) })} className={ui.btn}>Save</button>}
          <button onClick={() => patch(t.id, { isActive: !t.isActive })} className={ui.btnGhost}>{t.isActive ? "Off" : "On"}</button>
        </div>
      ))}
      <div className={CARD + " space-y-3"}>
        <div className="font-bold">Notun leave type</div>
        <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Naam" className={ui.field} />
        <div className="flex items-center gap-3">
          <input type="number" value={f.daysPerYear} onChange={(e) => setF({ ...f, daysPerYear: e.target.value })} className={ui.field + " !w-28"} />
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.isPaid} onChange={(e) => setF({ ...f, isPaid: e.target.checked })} /> Paid</label>
        </div>
        <button onClick={add} className={ui.btn + " flex items-center gap-1"}><Plus size={14} /> Add</button>
      </div>
    </div>
  );
}

function Holidays() {
  const [rows, setRows] = useState<any[]>([]);
  const [f, setF] = useState({ date: "", name: "" });
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/api/diagnostic/hr/holidays").then(setRows).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function add() { setMsg(""); try { await api("/api/diagnostic/hr/holidays", "POST", f); setF({ date: "", name: "" }); load(); } catch (e: any) { setMsg(e.message); } }
  async function del(id: string) { if (!confirm("Chhuti-ta muchben?")) return; try { await api("/api/diagnostic/hr/holidays?id=" + id, "DELETE"); load(); } catch (e: any) { setMsg(e.message); } }
  return (
    <div className="space-y-3">
      <div className={CARD + " space-y-3"}>
        <div className="font-black">Chhuti add (Eid, National day...)</div>
        <div className="grid grid-cols-2 gap-2">
          <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={ui.field} />
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Naam" className={ui.field} />
        </div>
        {msg && <div className="text-sm font-semibold text-red-600">{msg}</div>}
        <button onClick={add} className={ui.btn + " flex items-center gap-1"}><Plus size={14} /> Add</button>
      </div>
      {rows.map((h) => (
        <div key={h.id} className={CARD + " !p-3 flex items-center justify-between"}>
          <div><div className="font-bold">{h.name}</div><div className="text-xs text-slate-500">{h.date}</div></div>
          <button onClick={() => del(h.id)} className="text-red-500"><Trash2 size={16} /></button>
        </div>
      ))}
      {rows.length === 0 && <div className={CARD + " text-center text-slate-500"}>No holidays this year</div>}
    </div>
  );
}
