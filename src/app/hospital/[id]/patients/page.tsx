"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Entry = { type: "VISIT" | "BILL" | "ADMISSION"; id: string; at: string; patient: string; phone: string | null; title: string; detail: string; branch: string };

const card =
  "rounded-3xl border border-white/70 bg-white/95 backdrop-blur-xl shadow-[0_8px_30px_rgba(30,64,175,0.08)]";
const input =
  "w-full rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500";
const tone: Record<string, string> = {
  VISIT: "bg-blue-50 text-blue-700",
  BILL: "bg-emerald-50 text-emerald-700",
  ADMISSION: "bg-amber-50 text-amber-700",
};

export default function PatientsPage() {
  const id = useParams().id as string;
  const [q, setQ] = useState("");
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function search(recent=false) {
    if (!recent && q.trim().length < 3) { setError("Type at least 3 characters"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/hospitals/${id}/patients?q=${encodeURIComponent(recent ? "" : q.trim())}`, { credentials: "include" });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message || d.error || "Search failed");
        setEntries(null);
      } else setEntries(d.entries || []);
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(()=>{search(true)},[]); // eslint-disable-line
  const [type,setType]=useState("");
  const shown=(entries||[]).filter(e=>!type||e.type===type);
  const csv=()=>{const s="Patient,Phone,Type,Title,Detail,Date,Branch\n"+shown.map(e=>[e.patient,e.phone,e.type,e.title,e.detail,e.at.slice(0,10),e.branch].map(x=>`"${String(x||"").replace(/"/g,'""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([s],{type:"text/csv"}));a.download="hospital-patients.csv";a.click()};
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 pb-20">
      <Link href="/hospital" className="text-sm font-semibold text-blue-700">
        ← Dashboard
      </Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Patient history</h1>
      <p className="text-sm text-slate-600">Recent patients below. Search by name, phone or invoice number. Searches are logged.</p><div className="mt-3 flex flex-wrap gap-2"><select value={type} onChange={e=>setType(e.target.value)} className="rounded-2xl border border-blue-200 bg-white px-3 py-2 text-sm"><option value="">All types</option><option>VISIT</option><option>BILL</option><option>ADMISSION</option></select><button onClick={csv} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-bold text-white">Export CSV</button><Link href={`/hospital/${id}/queue`} className="rounded-2xl border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700">Register walk-in patient</Link></div>

      <div className={`${card} mt-4 flex gap-2 p-4`}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
          placeholder="Name, phone or invoice no (min 3 characters)" aria-label="Patient search"
          className={input}
        />
        <button onClick={()=>search()} disabled={loading || q.trim().length < 3} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {loading ? "…" : "Search"}
        </button>
      </div>

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
      {entries && shown.length === 0 && <p className={`${card} mt-4 p-6 text-center text-sm text-slate-600`}>Nothing found.</p>}

      <div className="mt-4 space-y-2">
        {shown.map((e) => (
          <div key={e.type + e.id} className={`${card} p-4`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{e.patient}</p>
                {e.phone && <p className="text-xs text-slate-500">{e.phone}</p>}
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${tone[e.type]}`}>{e.type}</span>
            </div>
            <p className="mt-2 text-sm text-slate-800">{e.title}</p>
            {e.detail && <p className="text-xs text-slate-500">{e.detail}</p>}
            <p className="mt-1 text-xs text-slate-400">
              {new Date(e.at).toLocaleDateString("en-GB")} · {e.branch}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}
