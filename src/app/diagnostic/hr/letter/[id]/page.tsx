"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { Printer, ArrowLeft } from "lucide-react";

export default function LetterPrint() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/hr/letters/${id}`, { credentials: "include" })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.message || "Hoyni"); setD(j); })
      .catch((e) => setErr(e.message));
  }, [user, id]);
  if (loading || !user) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  if (err) return <div className="p-8 text-center text-red-600">{err}</div>;
  if (!d) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  const { letter: l, center: c } = d;
  const dt = l.issuedDate ? l.issuedDate.slice(8) + "/" + l.issuedDate.slice(5, 7) + "/" + l.issuedDate.slice(0, 4) : "";
  return (
    <div className="bg-slate-100 p-3 print:bg-white print:p-0">
      <div className="mx-auto mb-3 flex max-w-[800px] flex-wrap items-center justify-between gap-2 rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden"><button onClick={() => window.history.back()} className="flex items-center gap-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"><ArrowLeft size={14} /> Back</button>
        <button onClick={() => window.print()} className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-5 py-2 text-sm font-bold text-white shadow"><Printer size={14} /> Print / PDF</button>
      </div>
      <div className="relative mx-auto min-h-[1000px] max-w-[800px] bg-white p-10 shadow print:min-h-0 print:shadow-none">
        {l.voidedAt && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-8xl font-black text-red-500/20 -rotate-12">VOID</div>}
        <div className="flex items-center gap-4 border-b-2 border-slate-800 pb-4">
          {c.logo && <img src={c.logo} alt="" className="h-16 w-16 object-contain" />}
          <div>
            <div className="text-2xl font-black text-slate-900">{c.centerName}</div>
            <div className="text-xs text-slate-600">{[c.address, c.area, c.city].filter(Boolean).join(", ")}</div>
            {c.phone && <div className="text-xs text-slate-600">{c.phone}</div>}
          </div>
        </div>
        <div className="mt-3 flex justify-between text-xs text-slate-500"><span>Ref: {l.refNo}</span><span>{dt}</span></div>
        <div className="mt-6 whitespace-pre-wrap text-[15px] leading-7 text-slate-900">{l.body}</div>
        <div className="mt-24 flex justify-between text-sm text-slate-700">
          <div className="w-56 border-t border-slate-500 pt-1">Employee signature</div>
          <div className="w-56 border-t border-slate-500 pt-1 text-right">Authorized signature</div>
        </div>
      </div>
    </div>
  );
}
