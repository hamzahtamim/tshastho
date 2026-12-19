"use client";
import { useState } from "react";
const TEMPLATE = "name,phone,age,gender,address,test,total,paid,date\nRahim Uddin,01712345678,45,Male,Rajshahi,CBC,400,400,2025-06-15\nFatema Begum,01812345678,32,Female,Dhaka,USG,1200,800,2025-06-20";
export default function ImportPage() {
  const [csv, setCsv] = useState(""); const [res, setRes] = useState<any>(null); const [busy, setBusy] = useState(false);
  async function run(mode: string) {
    setBusy(true);
    const r = await fetch("/api/diagnostic/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csv, mode }) });
    setRes(await r.json()); setBusy(false);
  }
  return (
    <div dir="ltr" className="mx-auto max-w-3xl p-6">
      <a href="/diagnostic" className="text-sm text-teal-700">← Diagnostic Dashboard</a>
      <h1 className="mt-3 text-3xl font-bold">📥 Purano Data Import</h1>
      <p className="mt-2 text-gray-600">Purano software-er patient, bill ar due harabe na. Phone number diye patient match hobe — duplicate hobe na. Hisab na mille row dhukbe na.</p>
      <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm">
        <li>Template download kore purano data bosan (Excel theke CSV save)</li>
        <li>File select ba paste kore <b>Preview</b> dekhen</li>
        <li>Thik thakle <b>Import Confirm</b> — sesh!</li>
      </ol>
      <a className="mt-4 inline-block rounded-full bg-teal-700 px-5 py-2 text-white" href={"data:text/csv;charset=utf-8," + encodeURIComponent(TEMPLATE)} download="tshastho-import-template.csv">⬇ Template CSV</a>
      <input type="file" accept=".csv" className="mt-4 block" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setCsv(await f.text()); }} />
      <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={8} className="mt-3 w-full rounded-xl border p-3 font-mono text-xs" placeholder={TEMPLATE} />
      <div className="mt-3 flex gap-3">
        <button disabled={busy || !csv} onClick={() => run("preview")} className="rounded-full bg-gray-900 px-6 py-2 text-white disabled:opacity-40">Preview Dekhi</button>
        <button disabled={busy || !csv} onClick={() => run("commit")} className="rounded-full bg-emerald-600 px-6 py-2 font-bold text-white disabled:opacity-40">✅ Import Confirm</button>
      </div>
      {res && <pre className="mt-4 overflow-auto rounded-xl bg-gray-50 p-4 text-xs">{JSON.stringify(res, null, 2)}</pre>}
    </div>
  );
}
