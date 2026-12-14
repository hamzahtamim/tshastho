"use client";

import { useCallback, useEffect, useState } from "react";

type Center = { id: string; centerName: string; area?: string | null; city?: string | null };
type Cat = { id: string; name: string; code?: string | null; price: number };
type Row = { wanted: string; status: "exact" | "suggest" | "none"; test: Cat | null; score: number };
type Req = { id: string; diagnosticName: string; tests: any; unmatched: any; status: string; createdAt: string };

const inp = "w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm text-slate-900 bg-white outline-none focus:ring-2 focus:ring-blue-500";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const dhaka = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

function printSlip(o: { rxNo: string; patient: string; center: string; tests: string[]; extra: string[] }) {
  const w = window.open("", "_blank");
  if (!w) return;
  const li = (a: string[]) => a.map((x) => "<li>" + esc(x) + "</li>").join("");
  const html =
    "<html><head><meta charset='utf-8'><title>Test slip</title>" +
    "<style>body{font-family:sans-serif;padding:24px;max-width:480px;margin:auto}h2{margin:0 0 4px}" +
    "li{margin:6px 0;font-size:16px}.m{color:#475569;font-size:13px}</style></head><body>" +
    "<h2>Test Slip</h2><div class='m'>Rx: " + esc(o.rxNo) + " &nbsp;|&nbsp; " + esc(new Date().toLocaleDateString("en-GB")) + "</div>" +
    "<p><b>Patient:</b> " + esc(o.patient) + "</p>" +
    (o.center ? "<p><b>Center:</b> " + esc(o.center) + "</p>" : "") +
    "<ol>" + li(o.tests) + "</ol>" +
    (o.extra.length ? "<p class='m'>Center-e paoa jayni (alada kore korben):</p><ul>" + li(o.extra) + "</ul>" : "") +
    "<script>window.onload=function(){window.print()}<\/script></body></html>";
  w.document.write(html);
  w.document.close();
}

export default function RxTestSendCard({
  rxId, rxNo, patientName, patientPhone, investigations,
}: { rxId: string; rxNo?: string; patientName?: string; patientPhone?: string; investigations?: string }) {
  const [centers, setCenters] = useState<Center[]>([]);
  const [centerId, setCenterId] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [catalog, setCatalog] = useState<Cat[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [phone, setPhone] = useState(patientPhone || "");
  const [date, setDate] = useState("");
  const [slot, setSlot] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [reqs, setReqs] = useState<Req[]>([]);

  const today = dhaka(new Date());
  const maxDate = dhaka(new Date(Date.now() + 30 * 86400000));

  const loadReqs = useCallback(async () => {
    try {
      const r = await fetch("/api/doctor/rx-tests?localPrescriptionId=" + rxId, { credentials: "include" });
      const d = await r.json();
      setReqs(d.requests || []);
    } catch {}
  }, [rxId]);

  useEffect(() => {
    loadReqs();
    fetch("/api/diagnostics").then((r) => r.json()).then((d) => setCenters(d.centers || [])).catch(() => {});
  }, [loadReqs]);

  if (!(investigations || "").trim()) return null;

  const onCenter = async (id: string) => {
    setCenterId(id); setRows([]); setCatalog([]); setPick({}); setMsg("");
    if (!id) return;
    try {
      const r = await fetch("/api/doctor/rx-tests/match?localPrescriptionId=" + rxId + "&diagnosticId=" + id, { credentials: "include" });
      const d = await r.json();
      if (!d.success) { setMsg(d.message || "Load hoyni"); return; }
      setRows(d.rows); setCatalog(d.catalog);
      const init: Record<string, string> = {};
      (d.rows as Row[]).forEach((x) => { init[x.wanted] = x.status === "exact" && x.test ? x.test.id : ""; });
      setPick(init);
    } catch { setMsg("Load hoyni"); }
  };

  const chosen = Array.from(new Set(Object.values(pick).filter(Boolean)));
  const unmatched = rows.filter((x) => !pick[x.wanted]).map((x) => x.wanted);
  const center = centers.find((c) => c.id === centerId);
  const nameOf = (id: string) => catalog.find((c) => c.id === id)?.name || "";

  const submit = async () => {
    setMsg("");
    if (!chosen.length) { setMsg("Kothao ekta test bachun"); return; }
    if (!date) { setMsg("Tarikh din"); return; }
    if (!consent) { setMsg("Rogi-r sommoti dorkar"); return; }
    setBusy(true);
    try {
      const r = await fetch("/api/doctor/rx-tests", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          localPrescriptionId: rxId, diagnosticId: centerId, testIds: chosen, unmatched,
          phone: phone || undefined, preferredDate: date, preferredSlot: slot || undefined,
          consent: true, consentNote: "Doctor confirmed patient consent",
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.success) {
        setMsg("Request pathano hoyeche. Booking: " + (d.booking?.bookingNo || ""));
        setConsent(false); loadReqs();
      } else setMsg(d.message || d.error?.message || "Request hoyni");
    } catch { setMsg("Network error"); }
    setBusy(false);
  };

  const slipAll = () =>
    printSlip({
      rxNo: rxNo || "", patient: patientName || "", center: "",
      tests: (investigations || "").split(/[,;\n|+]+/).map((x) => x.trim()).filter(Boolean), extra: [],
    });

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      <div className="font-bold text-slate-900 text-sm">Test pathan (diagnostic center)</div>

      <select className={inp} value={centerId} onChange={(e) => onCenter(e.target.value)}>
        <option value="">Center bachun</option>
        {centers.map((c) => (
          <option key={c.id} value={c.id}>{c.centerName}{c.area ? " - " + c.area : ""}</option>
        ))}
      </select>

      {rows.map((x) => (
        <div key={x.wanted} className="border border-slate-200 rounded-xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-900">{x.wanted}</span>
            <span className={"text-xs font-bold " + (pick[x.wanted] ? "text-green-600" : "text-red-500")}>
              {pick[x.wanted] ? "✓" : "✗ ei center-e nei"}
            </span>
          </div>
          <select className={inp} value={pick[x.wanted] || ""} onChange={(e) => setPick({ ...pick, [x.wanted]: e.target.value })}>
            <option value="">-- pathabo na --</option>
            {catalog.map((c) => (
              <option key={c.id} value={c.id}>{c.name} (৳{c.price})</option>
            ))}
          </select>
          {x.status === "suggest" && x.test && pick[x.wanted] !== x.test.id && (
            <button type="button" onClick={() => setPick({ ...pick, [x.wanted]: x.test!.id })}
              className="text-xs text-amber-700 underline text-left">
              Suggestion: {x.test.name}, eta nin
            </button>
          )}
        </div>
      ))}

      {rows.length > 0 && (
        <div className="space-y-2">
          <input className={inp} placeholder="Rogi-r mobile (01XXXXXXXXX)" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" />
          <input className={inp} type="date" min={today} max={maxDate} value={date} onChange={(e) => setDate(e.target.value)} />
          <select className={inp} value={slot} onChange={(e) => setSlot(e.target.value)}>
            <option value="">Shomoy (optional)</option>
            <option value="MORNING">Morning</option>
            <option value="NOON">Noon</option>
            <option value="EVENING">Evening</option>
          </select>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>Rogi sommoti diyechen je tar naam, phone ar test-er list {center?.centerName || "ei center"}-e pathano hobe.</span>
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={submit}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold disabled:opacity-50">
              {busy ? "..." : "Request pathan"}
            </button>
            <button type="button"
              onClick={() => printSlip({ rxNo: rxNo || "", patient: patientName || "", center: center?.centerName || "", tests: chosen.map(nameOf), extra: unmatched })}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-bold text-slate-700">
              Slip
            </button>
          </div>
        </div>
      )}

      {msg && <div className="text-xs font-semibold text-slate-700">{msg}</div>}

      <button type="button" onClick={slipAll} className="text-xs text-slate-600 underline">
        Center chhara test slip print korun
      </button>

      {reqs.length > 0 && (
        <div className="pt-2 border-t border-slate-100 space-y-1.5">
          {reqs.map((q) => (
            <div key={q.id} className="flex items-center justify-between text-xs text-slate-700">
              <span>{q.diagnosticName} ({Array.isArray(q.tests) ? q.tests.length : 0} test)</span>
              <span className="font-bold">{q.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
