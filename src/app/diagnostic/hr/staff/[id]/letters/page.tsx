"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { LETTER_TYPES, templateFor, fillLetter, fmtDate, salaryText, Lang } from "@/lib/diagnostic/letterTemplates";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Printer, FileText } from "lucide-react";

const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);

export default function LettersPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<any>(null);
  const [type, setType] = useState("APPOINTMENT");
  const [lang, setLang] = useState<Lang>("EN");
  const [date, setDate] = useState(today());
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/diagnostic/hr/letters?staffId=${id}`, { credentials: "include" });
    const j = await r.json();
    if (r.ok) setD(j); else setMsg(j.message || "Failed");
  }, [id]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const fill = useCallback(() => {
    if (!d) return;
    const t = templateFor(type, lang), v = d.vars;
    setTitle(t.title);
    setBody(fillLetter(t.body, { today: fmtDate(date), name: v.name, designation: v.designation, joinDate: fmtDate(v.joinDate), exitDate: fmtDate(v.exitDate), salary: salaryText(v.gross, lang), center: v.center }));
  }, [d, type, lang, date]);
  useEffect(() => { fill(); }, [d, type, lang]);

  async function issue() {
    if (body.includes("{{") && !window.confirm("The letter still has empty {{...}} placeholders. Issue anyway?")) return;
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/diagnostic/hr/letters", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ staffId: id, type, title, body, lang, issuedDate: date }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Failed");
      setMsg("Letter issued: " + j.refNo); await load();
    } catch (e: any) { setMsg(e.message); } finally { setBusy(false); }
  }
  async function voidIt(lid: string) {
    const reason = window.prompt("Reason for voiding (required)");
    if (!reason) return;
    const r = await fetch("/api/diagnostic/hr/letters", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: lid, reason }) });
    const j = await r.json();
    setMsg(r.ok ? "Voided" : j.message || "Failed"); await load();
  }
  if (loading || !user || !d) return <div className="p-8 text-center text-slate-500">Loading...</div>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageHead title={d.vars.name} sub={d.vars.designation || "Designation not set"} icon={FileText}>
        <Link href={`/diagnostic/hr/staff/${id}/career`} className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> Career</Link>
      </PageHead>
      <div className={CARD + " space-y-3"}>
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2 min-w-0"><label className={ui.label}>Letter type</label>
            <select className={ui.field} value={type} onChange={(e) => setType(e.target.value)}>{LETTER_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}</select></div>
          <div className="min-w-0"><label className={ui.label}>Bhasha</label>
            <select className={ui.field} value={lang} onChange={(e) => setLang(e.target.value as Lang)}><option value="EN">English</option><option value="BN">বাংলা</option></select></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0"><label className={ui.label}>Tarikh</label><input type="date" className={ui.field} value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="flex min-w-0 items-end"><button onClick={fill} className={ui.btnGhost + " w-full"}>Template abar boshan</button></div>
        </div>
        <div><label className={ui.label}>Title</label><input className={ui.field} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label className={ui.label}>Body (editable)</label><textarea className={ui.area} rows={14} value={body} onChange={(e) => setBody(e.target.value)} /></div>
        {msg && <div className="text-sm font-semibold text-blue-700">{msg}</div>}
        <button onClick={issue} disabled={busy || title.trim().length < 2 || body.trim().length < 10} className={ui.btn + " flex w-full items-center justify-center gap-2"}>{busy && <Loader2 className="animate-spin" size={16} />} Issue</button>
      </div>
      <div className="space-y-2">
        <div className="px-1 text-sm font-black text-slate-700">Issue kora letter</div>
        {d.letters.map((l: any) => (
          <div key={l.id} className={CARD + " flex items-center justify-between gap-2 !p-3 " + (l.voidedAt ? "opacity-50" : "")}>
            <div className="min-w-0">
              <div className="truncate font-bold">{l.title} {l.voidedAt && <span className="text-xs text-red-600">(VOID)</span>}</div>
              <div className="text-xs text-slate-500">{l.refNo} · {fmtDate(l.issuedDate)}</div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link href={`/diagnostic/hr/letter/${l.id}`} className={ui.btnGhost + " flex items-center gap-1"}><Printer size={14} /> Print</Link>
              {!l.voidedAt && <button onClick={() => voidIt(l.id)} className={ui.btnGhost}>Void</button>}
            </div>
          </div>
        ))}
        {d.letters.length === 0 && <div className={CARD + " text-center text-slate-400"}>Kono letter issue kora hoyni</div>}
      </div>
    </div>
  );
}
