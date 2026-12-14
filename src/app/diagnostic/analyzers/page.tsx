"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD, Sheet as Modal } from "@/components/diagnostic/dashboard/PageKit";
import { Cpu, Plus, Inbox, Download, Cable, CheckCircle2, Link2 } from "lucide-react";

const inp = ui.field;
const CATS = ["HEMATOLOGY", "BIOCHEMISTRY", "IMMUNOASSAY", "URINE", "COAGULATION", "BLOOD_GAS", "ELECTROLYTE", "OTHER"];
const CBC = [["WBC", "WBC"], ["RBC", "RBC"], ["HGB", "Hemoglobin"], ["HCT", "HCT"], ["MCV", "MCV"], ["MCH", "MCH"], ["MCHC", "MCHC"], ["PLT", "Platelet"], ["RDW-CV", "RDW-CV"]];
const post = (url: string, method: string, body: any) => fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const btn2 = "rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200";

export default function AnalyzersPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [add, setAdd] = useState<any>(null);
  const [keyShown, setKeyShown] = useState<string | null>(null);
  const [map, setMap] = useState<{ a: any; rows: any[] } | null>(null);
  const [paste, setPaste] = useState<{ a: any; raw: string } | null>(null);
  const [conn, setConn] = useState<any>(null);
  const [setup, setSetup] = useState<{ ids: string[] } | null>(null);

  const load = useCallback(async () => {
    const j = await fetch("/api/diagnostic/analyzers").then((r) => r.json()).catch(() => ({}));
    if (j.success) { setRows(j.rows); setCatalog(j.catalog); }
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);
  const options = useMemo(() => catalog.flatMap((r: any) => r.models.map((m: string) => ({ company: r.company, model: m, category: r.category, protocol: r.protocol }))), [catalog]);
  const companies = useMemo(() => [...new Set(options.map((o: any) => o.company))], [options]);
  if (loading || !user) return null;
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3500); };

  const pickModel = (model: string) => {
    const o = options.find((x: any) => x.company === add.company && x.model === model);
    setAdd({ ...add, model, ...(o ? { category: o.category, protocol: o.protocol } : {}) });
  };
  const create = async () => {
    const company = add.company === "__other" ? add.companyText : add.company;
    const model = add.model === "__other" || add.company === "__other" ? add.modelText : add.model;
    const r = await post("/api/diagnostic/analyzers", "POST", { name: add.name || `${company} ${model}`, company, model, category: add.category, protocol: add.protocol, connection: add.connection, notes: add.notes || undefined });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setAdd(null); setKeyShown(j.key); load(); } else flash(j.message || "Could not save");
  };
  const openMap = async (a: any) => {
    const r = await fetch(`/api/diagnostic/analyzers/${a.id}/map`);
    const j = await r.json().catch(() => ({}));
    setMap({ a, rows: j.rows || [] });
  };
  const saveMap = async () => {
    if (!map) return;
    const r = await post(`/api/diagnostic/analyzers/${map.a.id}/map`, "PUT", { rows: map.rows.filter((x) => x.instrumentCode && x.rowName).map((x) => ({ ...x, factor: Number(x.factor) || 1 })) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setMap(null); load(); flash("Mapping saved"); } else flash(j.message || "Could not save");
  };
  const doPaste = async () => {
    if (!paste) return;
    const r = await post(`/api/diagnostic/analyzers/${paste.a.id}/import`, "POST", { raw: paste.raw });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setPaste(null); load(); flash(`Inbox-e gelo: ${j.stored}ta (duplicate ${j.duplicate})`); } else flash(j.message || "Hoyni");
  };

  const pendingSum = rows.reduce((n, r) => n + Number(r.pending || 0), 0);

  return (
    <div className="space-y-5">
      <PageHead title="Lab Analyzers" sub="Any company/model: select it and connect." icon={Cpu}>
        <a href="/diagnostic/analyzers/inbox" className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-2.5 text-[13px] font-bold text-white backdrop-blur hover:bg-white/30"><Inbox size={15} /> Result Inbox</a>
        <button onClick={() => setSetup({ ids: rows.filter((x) => x.bridgeConfig && x.isActive).map((x) => x.id) })} className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-4 py-2.5 text-[13px] font-bold text-white backdrop-blur hover:bg-white/30"><Download size={15} /> Lab PC Setup</button>
        <button onClick={() => setAdd({ company: companies[1] || "", model: "", modelText: "", companyText: "", name: "", category: "OTHER", protocol: "ASTM", connection: "BRIDGE", notes: "" })} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-black text-blue-800 shadow-lg hover:bg-blue-50"><Plus size={15} /> Machine</button>
      </PageHead>

      <Tiles items={[
        { l: "Machines", v: rows.length, ic: Cpu, tone: "blue" },
        { l: "Active", v: rows.filter((r) => r.isActive).length, ic: CheckCircle2, tone: "green" },
        { l: "Connection set", v: rows.filter((r) => r.bridgeConfig).length, ic: Link2, tone: "violet" },
        { l: "Inbox pending", v: pendingSum, ic: Inbox, tone: "amber" },
      ]} />

      {msg && <div className="rounded-2xl bg-teal-50 p-3 text-sm font-semibold text-teal-800">{msg}</div>}

      <div className="grid gap-4 min-[900px]:grid-cols-2">
        {rows.map((r) => (
          <div key={r.id} className={CARD + " !p-4 " + (r.isActive ? "" : "opacity-60")}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25"><Cpu size={19} /></span>
                <div className="min-w-0"><div className="font-black text-slate-900">{r.name}</div><div className="text-xs text-slate-500">{r.company} {r.model} · {r.category}</div></div>
              </div>
              <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{r.protocol}</span>
            </div>
            <div className="mt-2 text-xs text-slate-500">Key: azk_…{r.keyHint} · Last seen: {r.lastSeenAt ? new Date(r.lastSeenAt).toLocaleString("en-GB") : "kokhono na"}</div>
            <div className="mt-1 text-xs">Mapped codes: <b>{r.mapCount}</b> · Inbox pending: <b className={r.pending ? "text-amber-600" : ""}>{r.pending}</b></div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => openMap(r)} className={btn2}>Mapping</button>
              <button onClick={() => setConn({ a: r, c: r.bridgeConfig || { type: "tcp-server", port: 5001, baudRate: 9600, parity: "none" } })} className={btn2}>Connection{r.bridgeConfig ? " ✓" : ""}</button>
              <button onClick={() => setPaste({ a: r, raw: "" })} className={btn2}>Test paste</button>
              <button onClick={async () => { if (!confirm("Notun key nile purano key kaj korbe na. Nishchit?")) return; const j = await (await post(`/api/diagnostic/analyzers?id=${r.id}`, "PATCH", { regenerateKey: true })).json(); if (j.key) setKeyShown(j.key); load(); }} className={btn2}>New key</button>
              <button onClick={async () => { await post(`/api/diagnostic/analyzers?id=${r.id}`, "PATCH", { isActive: !r.isActive }); load(); }} className={btn2}>{r.isActive ? "Deactivate" : "Activate"}</button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="col-span-full rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Ekhono kono machine jora hoyni</div>}
      </div>

      {add && (
        <Modal title="Notun machine" onClose={() => setAdd(null)}>
          <label className="text-xs font-bold text-slate-700">Company</label>
          <select className={inp} value={add.company} onChange={(e) => setAdd({ ...add, company: e.target.value, model: "" })}>
            {companies.map((c: any) => <option key={c} value={c}>{c}</option>)}<option value="__other">Other (nijer lekho)</option>
          </select>
          {add.company === "__other" ? (
            <><input className={inp} placeholder="Company name" value={add.companyText} onChange={(e) => setAdd({ ...add, companyText: e.target.value })} />
              <input className={inp} placeholder="Model" value={add.modelText} onChange={(e) => setAdd({ ...add, modelText: e.target.value })} /></>
          ) : (
            <><label className="text-xs font-bold text-slate-700">Model</label>
              <select className={inp} value={add.model} onChange={(e) => pickModel(e.target.value)}>
                <option value="">Select</option>{options.filter((o: any) => o.company === add.company).map((o: any) => <option key={o.model}>{o.model}</option>)}<option value="__other">Other model (nijer lekho)</option>
              </select>
              {add.model === "__other" && <input className={inp} placeholder="Model name" value={add.modelText} onChange={(e) => setAdd({ ...add, modelText: e.target.value })} />}</>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div><label className="text-xs font-bold text-slate-700">Category</label><select className={inp} value={add.category} onChange={(e) => setAdd({ ...add, category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
            <div><label className="text-xs font-bold text-slate-700">Protocol</label><select className={inp} value={add.protocol} onChange={(e) => setAdd({ ...add, protocol: e.target.value })}><option>ASTM</option><option>HL7</option><option>CSV</option></select></div>
          </div>
          <input className={inp} placeholder="Display name (optional, e.g. Lab-1 CBC)" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
          <div className="text-[11px] text-slate-500">Protocol is only a suggestion. Check the machine manual (ASTM/HL7) and set it correctly.</div>
          <button onClick={create} className={ui.btn + " w-full"}>Add machine</button>
        </Modal>
      )}

      {keyShown && (
        <Modal title="Machine key (ekbar-i dekhabe)" onClose={() => setKeyShown(null)}>
          <div className="break-all rounded-xl bg-slate-100 p-3 font-mono text-xs">{keyShown}</div>
          <button onClick={() => navigator.clipboard?.writeText(keyShown)} className={ui.btn + " w-full"}>Copy</button>
          <div className="text-[11px] text-slate-500">This key must be set in the lab PC bridge. If lost, generate a &quot;New key&quot;.</div>
          <pre className="overflow-auto rounded-xl bg-slate-900 p-3 text-[11px] text-teal-200">{`{ "server": "${typeof window !== "undefined" ? window.location.origin : ""}",\n  "channels": [ { "name": "machine", "type": "tcp-server", "port": 5001, "key": "${keyShown}" } ] }`}</pre>
        </Modal>
      )}

      {map && (
        <Modal title={`Mapping — ${map.a.name}`} onClose={() => setMap(null)} wide>
          <div className="text-[11px] text-slate-500">Instrument code (machine parameter) → Lab report row name. Factor: to match units (default 1).</div>
          {map.rows.map((x, i) => (
            <div key={i} className="grid grid-cols-6 gap-2">
              <input className={`${inp} col-span-2`} placeholder="Code (HGB)" value={x.instrumentCode} onChange={(e) => setMap({ ...map, rows: map.rows.map((y, j) => (j === i ? { ...y, instrumentCode: e.target.value } : y)) })} />
              <input className={`${inp} col-span-3`} placeholder="Row name (Hemoglobin)" value={x.rowName} onChange={(e) => setMap({ ...map, rows: map.rows.map((y, j) => (j === i ? { ...y, rowName: e.target.value } : y)) })} />
              <input className={inp} placeholder="x1" value={x.factor ?? 1} onChange={(e) => setMap({ ...map, rows: map.rows.map((y, j) => (j === i ? { ...y, factor: e.target.value } : y)) })} />
            </div>
          ))}
          <div className="flex gap-2">
            <button onClick={() => setMap({ ...map, rows: [...map.rows, { instrumentCode: "", rowName: "", factor: 1 }] })} className="rounded-xl bg-slate-100 px-3 py-2 text-sm">+ Row</button>
            <button onClick={() => setMap({ ...map, rows: [...map.rows, ...CBC.filter(([c]) => !map.rows.some((y) => y.instrumentCode.toUpperCase() === c)).map(([c, n]) => ({ instrumentCode: c, rowName: n, factor: 1 }))] })} className="rounded-xl bg-slate-100 px-3 py-2 text-sm">CBC starter</button>
          </div>
          <button onClick={saveMap} className={ui.btn + " w-full"}>Save mapping</button>
        </Modal>
      )}

      {conn && (
        <Modal title={`Connection — ${conn.a.name}`} onClose={() => setConn(null)}>
          <select className={inp} value={conn.c.type} onChange={(e) => setConn({ ...conn, c: { ...conn.c, type: e.target.value } })}>
            <option value="tcp-server">LAN: machine amader PC-te pathay (TCP server)</option>
            <option value="tcp-client">LAN: amra machine-e connect kori (TCP client)</option>
            <option value="serial">Serial / USB (COM port)</option>
            <option value="folder">Folder (machine exports CSV/text files)</option>
          </select>
          {conn.c.type === "tcp-client" && <input className={inp} placeholder="Machine IP (192.168.1.50)" value={conn.c.host || ""} onChange={(e) => setConn({ ...conn, c: { ...conn.c, host: e.target.value } })} />}
          {(conn.c.type === "tcp-server" || conn.c.type === "tcp-client") && <input type="number" className={inp} placeholder="Port" value={conn.c.port || ""} onChange={(e) => setConn({ ...conn, c: { ...conn.c, port: e.target.value } })} />}
          {conn.c.type === "serial" && (
            <>
              <input className={inp} placeholder="COM port (COM3)" value={conn.c.path || ""} onChange={(e) => setConn({ ...conn, c: { ...conn.c, path: e.target.value } })} />
              <div className="grid grid-cols-2 gap-2">
                <select className={inp} value={conn.c.baudRate || 9600} onChange={(e) => setConn({ ...conn, c: { ...conn.c, baudRate: e.target.value } })}>{[1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200].map((b) => <option key={b}>{b}</option>)}</select>
                <select className={inp} value={conn.c.parity || "none"} onChange={(e) => setConn({ ...conn, c: { ...conn.c, parity: e.target.value } })}><option>none</option><option>even</option><option>odd</option></select>
              </div>
            </>
          )}
          {conn.c.type === "folder" && <input className={inp} placeholder="Folder (C:\\LabExport\\cbc)" value={conn.c.path || ""} onChange={(e) => setConn({ ...conn, c: { ...conn.c, path: e.target.value } })} />}
          <div className="text-[11px] text-slate-500">Baud rate/parity are in the machine manual. If unsure, try 9600 / none.</div>
          <button onClick={async () => {
            const c = conn.c;
            const body: any = { type: c.type };
            if (c.port) body.port = Number(c.port);
            if (c.host) body.host = c.host;
            if (c.path) body.path = c.path;
            if (c.type === "serial") { body.baudRate = Number(c.baudRate) || 9600; body.parity = c.parity || "none"; }
            const r = await post(`/api/diagnostic/analyzers?id=${conn.a.id}`, "PATCH", { bridgeConfig: body });
            const j = await r.json().catch(() => ({}));
            if (r.ok) { setConn(null); load(); flash("Connection saved"); } else flash(j.message || "Could not save");
          }} className={ui.btn + " w-full"}>Save</button>
        </Modal>
      )}

      {setup && (
        <Modal title="Lab PC Setup (ek file, double-click)" onClose={() => setSetup(null)}>
          <div className="text-[12px] text-slate-600">Tick the machines that will connect to this PC. Double-click the downloaded .bat file on the lab PC and choose Yes; the rest happens automatically.</div>
          {rows.map((r) => (
            <label key={r.id} className={`flex items-center gap-2 rounded-xl border p-2 text-sm ${r.bridgeConfig ? "" : "opacity-50"}`}>
              <input type="checkbox" disabled={!r.bridgeConfig || !r.isActive} checked={setup.ids.includes(r.id)} onChange={(e) => setSetup({ ids: e.target.checked ? [...setup.ids, r.id] : setup.ids.filter((x) => x !== r.id) })} />
              <span>{r.name} <span className="text-xs text-slate-500">{r.bridgeConfig ? r.bridgeConfig.type : "Connection set koro"}</span></span>
            </label>
          ))}
          <div className="rounded-xl bg-amber-50 p-2 text-[11px] text-amber-800">Downloading with this ticked generates a new machine key. A running bridge will stop, and the new file must be run.</div>
          <button disabled={!setup.ids.length} onClick={async () => {
            const r = await post("/api/diagnostic/analyzers/bridge-setup", "POST", { ids: setup.ids, server: window.location.origin });
            const j = await r.json().catch(() => ({}));
            if (!r.ok) return flash(j.message || "Hoyni");
            const a = document.createElement("a");
            a.href = URL.createObjectURL(new Blob([j.content], { type: "application/octet-stream" }));
            a.download = j.filename;
            a.click();
            setSetup(null); load();
            flash("Downloaded. Double-click the file on the lab PC (if Windows shows a warning, choose More info, Run anyway)");
          }} className={ui.btn + " inline-flex w-full items-center justify-center gap-1.5 disabled:opacity-40"}><Download size={15} /> Setup file download</button>
        </Modal>
      )}

      {paste && (
        <Modal title={`Test paste — ${paste.a.name} (${paste.a.protocol})`} onClose={() => setPaste(null)} wide>
          <div className="text-[11px] text-slate-500">Raw machine {paste.a.protocol} text or CSV (sampleId,code,value,unit) paste here. It goes to the Inbox.</div>
          <textarea rows={10} className={`${ui.area} font-mono text-xs`} value={paste.raw} onChange={(e) => setPaste({ ...paste, raw: e.target.value })} />
          <button onClick={doPaste} className={ui.btn + " w-full"}>Inbox-e pathao</button>
        </Modal>
      )}
    </div>
  );
}
