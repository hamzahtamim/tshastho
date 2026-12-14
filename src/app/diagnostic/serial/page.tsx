"use client";
import { useCallback, useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Hash, Stethoscope, Users, UserCheck, Printer } from "lucide-react";

const todayBd = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

function printToken(s: any, a: any, date: string) {
  const w = window.open("", "_blank", "width=380,height=520");
  if (!w) return;
  w.document.write(`<html><body style="font-family:sans-serif;width:300px;margin:8px auto;text-align:center">
  <div style="font-size:12px">Doctor Serial</div>
  <div style="font-size:54px;font-weight:800;line-height:1.1">#${a.serialNo}</div>
  <div style="font-size:16px;font-weight:700">${s.doctor}</div>
  <div style="font-size:12px;color:#555">${[s.degrees, s.specialty].filter(Boolean).join(" · ")}</div>
  <hr><div style="font-size:14px">${a.name || ""}${a.phone ? "<br/>" + a.phone : ""}</div>
  <div style="font-size:13px;margin-top:6px">Date: ${date} &nbsp; Time: ${a.time || ""}</div>
  ${s.room ? `<div style="font-size:13px">Room: ${s.room}</div>` : ""}
  <div style="font-size:13px;margin-top:4px">Fee: ৳${a.fee} ${a.feeCollected ? "(Paid)" : "(Due)"}</div>
  <script>window.onload=()=>{window.print()}</script></body></html>`);
  w.document.close();
}

export default function SerialDeskPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const [date, setDate] = useState(todayBd());
  const [sessions, setSessions] = useState<any[]>([]);
  const [form, setForm] = useState<Record<string, any>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/serial?date=${date}`);
    const j = await r.json().catch(() => ({}));
    if (j.success) setSessions(j.sessions);
  }, [date]);
  useEffect(() => { if (user) load(); }, [user, load]);
  if (loading || !user) return null;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };
  const book = async (s: any) => {
    const f = form[s.scheduleId] || {};
    if (!f.name) return flash("Enter the patient name");
    const r = await fetch("/api/diagnostic/serial", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scheduleId: s.scheduleId, date, name: f.name, phone: f.phone || undefined, collectNow: !!f.collect }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return flash(j.message || "Could not issue the serial");
    setForm({ ...form, [s.scheduleId]: {} });
    await load();
    printToken(s, { serialNo: j.serialNo, time: j.time, name: f.name, phone: f.phone, fee: s.fee, feeCollected: !!f.collect }, date);
  };
  const act = async (id: string, action: string) => {
    await fetch(`/api/diagnostic/serial?id=${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    load();
  };

  const liveOf = (s: any) => s.appointments.filter((a: any) => !["CANCELLED", "NO_SHOW"].includes(a.status));
  const issued = sessions.reduce((n, s) => n + liveOf(s).length, 0);
  const arrivedN = sessions.reduce((n, s) => n + liveOf(s).filter((a: any) => a.arrived).length, 0);

  return (
    <div className="space-y-5">
      <PageHead title="Doctor Serial Desk" sub="Doctor er serial dao, token print koro, fee nao" icon={Hash}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-800 shadow-lg outline-none" />
      </PageHead>
      <Tiles items={[
        { l: "Doctor sessions", v: sessions.length, ic: Stethoscope, tone: "blue" },
        { l: "Serial dewa", v: issued, ic: Users, tone: "violet" },
        { l: "Arrived", v: arrivedN, ic: UserCheck, tone: "green" },
      ]} />
      {msg && <div className="rounded-2xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">{msg}</div>}
      {sessions.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No doctor schedule on this day</div>}

      <div className="grid gap-4 min-[1100px]:grid-cols-2">
        {sessions.map((s) => {
          const f = form[s.scheduleId] || {};
          const live = liveOf(s);
          return (
            <div key={s.scheduleId} className={CARD + " !p-4"}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-black text-slate-900">{s.doctor} <span className="text-xs font-normal text-slate-500">{[s.degrees, s.specialty].filter(Boolean).join(" · ")}</span></div>
                  <div className="text-xs text-slate-500">{s.startTime}-{s.endTime} · Fee ৳{s.fee}{s.room ? ` · Room ${s.room}` : ""} · Serial {live.length}{s.maxSerials ? `/${s.maxSerials}` : ""}</div>
                </div>
                {s.onLeave && <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">Doctor leave-e</span>}
              </div>
              {!s.onLeave && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input className={ui.field} placeholder="Patient name" value={f.name || ""} onChange={(e) => setForm({ ...form, [s.scheduleId]: { ...f, name: e.target.value } })} />
                  <input className={ui.field} placeholder="Phone" value={f.phone || ""} onChange={(e) => setForm({ ...form, [s.scheduleId]: { ...f, phone: e.target.value } })} />
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.collect} onChange={(e) => setForm({ ...form, [s.scheduleId]: { ...f, collect: e.target.checked } })} />Fee nilam</label>
                  <button onClick={() => book(s)} className={ui.btn + " col-span-2 inline-flex items-center justify-center gap-1.5"}><Printer size={15} /> Serial dao + Token print</button>
                </div>
              )}
              <div className="mt-3 divide-y divide-slate-100 text-sm">
                {s.appointments.map((a: any) => (
                  <div key={a.id} className={`flex flex-wrap items-center justify-between gap-2 py-2 ${["CANCELLED", "NO_SHOW"].includes(a.status) ? "opacity-50" : ""}`}>
                    <div><b>#{a.serialNo}</b> {a.name} <span className="text-xs text-slate-500">{a.phone} · {a.time} · {a.status}{a.arrived ? " · arrived" : ""}</span></div>
                    <div className="flex flex-wrap gap-1 text-xs">
                      <button onClick={() => printToken(s, a, date)} className="rounded-lg bg-slate-100 px-2 py-1">Token</button>
                      {!a.arrived && <button onClick={() => act(a.id, "ARRIVED")} className="rounded-lg bg-blue-50 px-2 py-1 text-blue-700">Arrived</button>}
                      {!a.feeCollected && <button onClick={() => act(a.id, "COLLECT_FEE")} className="rounded-lg bg-teal-50 px-2 py-1 text-teal-700">Fee ৳{a.fee}</button>}
                      {a.status === "CONFIRMED" && <button onClick={() => act(a.id, "DONE")} className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-700">Done</button>}
                      {a.status === "CONFIRMED" && <button onClick={() => act(a.id, "NO_SHOW")} className="rounded-lg bg-amber-50 px-2 py-1 text-amber-700">No-show</button>}
                      {a.status === "CONFIRMED" && <button onClick={() => { if (confirm("Cancel korben?")) act(a.id, "CANCEL"); }} className="rounded-lg bg-rose-50 px-2 py-1 text-rose-600">Cancel</button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
