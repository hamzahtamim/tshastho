"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { fileSrc } from "@/lib/diagnostic/fileUrl";
import { PageHead, Sheet, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Briefcase, Plus, Star, Link2 } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const STAGES = ["APPLIED", "SHORTLISTED", "INTERVIEW", "OFFER", "HIRED", "REJECTED"];
const SC: Record<string, string> = {
  APPLIED: "bg-slate-100 text-slate-600", SHORTLISTED: "bg-sky-50 text-sky-700", INTERVIEW: "bg-violet-50 text-violet-700",
  OFFER: "bg-amber-50 text-amber-700", HIRED: "bg-emerald-50 text-emerald-700", REJECTED: "bg-rose-50 text-rose-700",
};
const OS: Record<string, string> = { OPEN: "bg-emerald-50 text-emerald-700", ON_HOLD: "bg-amber-50 text-amber-700", CLOSED: "bg-slate-100 text-slate-500" };
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const money = (n: any) => (n == null || n === "" ? "-" : "৳" + Math.round(Number(n)).toLocaleString("en-BD"));
const waNum = (p: string) => { const d = String(p || "").replace(/\D/g, ""); return d.startsWith("880") ? d : d.startsWith("0") ? "88" + d : "880" + d; };

async function call(url: string, method: string, body?: any) {
  const r = await fetch(url, { ...J, method, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, j };
}

export default function RecruitmentPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [tab, setTab] = useState<"openings" | "pipeline">("openings");
  const [did, setDid] = useState("");
  const [openings, setOpenings] = useState<any[]>([]);
  const [cands, setCands] = useState<any[]>([]);
  const [oid, setOid] = useState("");
  const [stage, setStage] = useState("ALL");
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [nOpen, setNOpen] = useState<any>(null);
  const [nCand, setNCand] = useState<any>(null);
  const [cv, setCv] = useState<File | null>(null);
  const [sel, setSel] = useState("");
  const [det, setDet] = useState<any>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [offer, setOffer] = useState({ offerSalary: "", offerDate: today(), joinDate: "" });
  const [sch, setSch] = useState({ scheduledDate: today(), scheduledTime: "", mode: "ONSITE", interviewer: "" });
  const [hire, setHire] = useState({ staffId: "", joinDate: today() });
  const [ivf, setIvf] = useState<Record<string, any>>({});

  const loadOpenings = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/recruitment?view=openings", { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setOpenings(d.openings || []); setDid(d.diagnosticId || ""); } else setMsg(d.message || "Load hoyni");
  }, []);
  const loadCands = useCallback(async () => {
    const p = new URLSearchParams({ view: "candidates" });
    if (oid) p.set("openingId", oid);
    if (q.trim()) p.set("q", q.trim());
    const r = await fetch("/api/diagnostic/hr/recruitment?" + p.toString(), { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setCands(d.candidates || []);
  }, [oid, q]);
  const loadDet = useCallback(async (id: string) => {
    if (!id) return setDet(null);
    const r = await fetch("/api/diagnostic/hr/recruitment?view=candidate&id=" + id, { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setDet(d.candidate); else setMsg(d.message || "Load hoyni");
  }, []);

  useEffect(() => { if (user) loadOpenings(); }, [user, loadOpenings]);
  useEffect(() => { if (user) loadCands(); }, [user, loadCands]);
  useEffect(() => { loadDet(sel); }, [sel, loadDet]);
  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/staff", { credentials: "include" }).then((r) => r.json()).then((sd) => {
      const arr = Array.isArray(sd) ? sd : sd?.staff || sd?.data || [];
      setStaff(arr.filter((s: any) => s.isActive !== false));
    }).catch(() => {});
  }, [user]);

  const refresh = () => { loadOpenings(); loadCands(); if (sel) loadDet(sel); };

  async function post(body: any, okMsg = "") {
    setBusy(true); setMsg("");
    const { ok, j } = await call("/api/diagnostic/hr/recruitment", "POST", body);
    setBusy(false);
    if (!ok) { setMsg(j.message || "Hoyni"); return null; }
    if (okMsg) setMsg(okMsg);
    return j;
  }
  async function patch(entity: string, id: string, action: string, data: any = {}, okMsg = "") {
    setBusy(true); setMsg("");
    const { ok, j } = await call("/api/diagnostic/hr/recruitment/" + id, "PATCH", { entity, action, ...data });
    setBusy(false);
    if (!ok) { setMsg(j.message || "Hoyni"); return null; }
    if (okMsg) setMsg(okMsg);
    refresh();
    return j;
  }
  async function del(entity: string, id: string, label: string) {
    if (!confirm(label + " permanent muchben?")) return;
    const { ok, j } = await call("/api/diagnostic/hr/recruitment/" + id + "?entity=" + entity, "DELETE");
    if (!ok) return setMsg(j.message || "Hoyni");
    if (entity === "candidate") setSel("");
    refresh();
  }
  async function createOpening() {
    const o = nOpen;
    const j = await post({
      action: "CREATE_OPENING", title: o.title, department: o.department || null, vacancies: Number(o.vacancies) || 1,
      description: o.description || null, requirements: o.requirements || null,
      salaryMin: o.salaryMin === "" ? null : Number(o.salaryMin), salaryMax: o.salaryMax === "" ? null : Number(o.salaryMax), closeDate: o.closeDate || null,
    });
    if (j) { setNOpen(null); refresh(); }
  }
  async function addCandidate() {
    const c = nCand;
    setBusy(true); setMsg("");
    let cvUrl: string | null = null;
    try {
      if (cv) {
        const fd = new FormData(); fd.append("file", cv);
        const u = await fetch("/api/upload?private=1", { method: "POST", credentials: "include", body: fd });
        const ud = await u.json().catch(() => ({}));
        if (!u.ok || !ud.url) throw new Error(ud.error || "CV upload hoyni");
        cvUrl = ud.url;
      }
    } catch (e: any) { setBusy(false); return setMsg(e.message || "Hoyni"); }
    setBusy(false);
    const j = await post({
      action: "ADD_CANDIDATE", openingId: c.openingId, name: c.name, phone: c.phone, email: c.email || null, experience: c.experience || null,
      expectedSalary: c.expectedSalary === "" ? null : Number(c.expectedSalary), source: c.source, note: c.note || null, cvUrl,
    });
    if (j) { setNCand(null); setCv(null); refresh(); }
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  const shown = cands.filter((x) => stage === "ALL" || x.stage === stage);
  const cnt = (s: string) => cands.filter((x) => x.stage === s).length;
  const careersUrl = typeof window !== "undefined" && did ? window.location.origin + "/diagnostics/" + did + "/jobs" : "";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Recruitment" sub="Opening → candidate → interview → offer → hire" icon={Briefcase}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
        {careersUrl && (
          <button className="flex items-center gap-1 rounded-full bg-white/15 px-4 py-2 text-sm font-bold text-white ring-1 ring-white/30" onClick={() => { navigator.clipboard?.writeText(careersUrl); setMsg("Public careers link copied"); }}>
            <Link2 size={14} /> Public careers link copy
          </button>
        )}
      </PageHead>
      {msg && <div className={CARD + " !p-3 text-sm text-slate-700"}>{msg}</div>}

      <div className="flex gap-2">
        <button className={tab === "openings" ? ui.btn : ui.btnGhost} onClick={() => setTab("openings")}>Openings</button>
        <button className={tab === "pipeline" ? ui.btn : ui.btnGhost} onClick={() => setTab("pipeline")}>Candidates ({cands.length})</button>
      </div>

      {tab === "openings" && (
        <div className="space-y-3">
          <button className={ui.btn} onClick={() => setNOpen({ title: "", department: "", vacancies: "1", description: "", requirements: "", salaryMin: "", salaryMax: "", closeDate: "" })}><Plus size={14} className="inline mr-1" />Notun opening</button>
          {nOpen && (
            <div className={CARD + " space-y-2"}>
              <input className={ui.field} placeholder="Position (e.g. Lab Technician)" value={nOpen.title} onChange={(e) => setNOpen({ ...nOpen, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className={ui.field} placeholder="Department (optional)" value={nOpen.department} onChange={(e) => setNOpen({ ...nOpen, department: e.target.value })} />
                <input className={ui.field} type="number" min={1} placeholder="Vacancies" value={nOpen.vacancies} onChange={(e) => setNOpen({ ...nOpen, vacancies: e.target.value })} />
                <input className={ui.field} type="number" placeholder="Salary min" value={nOpen.salaryMin} onChange={(e) => setNOpen({ ...nOpen, salaryMin: e.target.value })} />
                <input className={ui.field} type="number" placeholder="Salary max" value={nOpen.salaryMax} onChange={(e) => setNOpen({ ...nOpen, salaryMax: e.target.value })} />
              </div>
              <div><div className="mb-1 text-xs text-slate-500">Application deadline (optional)</div><input className={ui.field} type="date" value={nOpen.closeDate} onChange={(e) => setNOpen({ ...nOpen, closeDate: e.target.value })} /></div>
              <textarea className={ui.field} rows={3} placeholder="Job description" value={nOpen.description} onChange={(e) => setNOpen({ ...nOpen, description: e.target.value })} />
              <textarea className={ui.field} rows={3} placeholder="Joggota / requirements" value={nOpen.requirements} onChange={(e) => setNOpen({ ...nOpen, requirements: e.target.value })} />
              <div className="flex gap-2">
                <button disabled={busy || nOpen.title.trim().length < 2} className={ui.btn} onClick={createOpening}>Save</button>
                <button className={ui.btnGhost} onClick={() => setNOpen(null)}>Cancel</button>
              </div>
            </div>
          )}
          {openings.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No openings</div>}
          {openings.map((o) => (
            <div key={o.id} className={CARD + " space-y-2 !p-4"}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-black">{o.title}</div>
                  <div className="text-xs text-slate-500">{o.department ? o.department + " · " : ""}{o.vacancies} needed · {money(o.salaryMin)} – {money(o.salaryMax)}{o.closeDate ? " · shesh " + o.closeDate : ""}</div>
                </div>
                <span className={"shrink-0 text-[11px] px-2.5 py-1 rounded-full font-bold " + (OS[o.status] || "")}>{o.status}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {STAGES.filter((s) => o.counts[s]).map((s) => <span key={s} className={"text-[11px] px-2 py-0.5 rounded-full font-semibold " + SC[s]}>{s}: {o.counts[s]}</span>)}
              </div>
              <div className="flex flex-wrap gap-2">
                <button className={ui.btnGhost} onClick={() => { setOid(o.id); setTab("pipeline"); }}>Candidates</button>
                <button className={ui.btnGhost} onClick={() => { setNCand({ openingId: o.id, name: "", phone: "", email: "", experience: "", expectedSalary: "", source: "WALKIN", note: "" }); setTab("pipeline"); }}>+ Candidate</button>
                {o.status !== "OPEN" && <button className={ui.btnGhost} onClick={() => patch("OPENING", o.id, "STATUS", { status: "OPEN" })}>Open</button>}
                {o.status === "OPEN" && <button className={ui.btnGhost} onClick={() => patch("OPENING", o.id, "STATUS", { status: "ON_HOLD" })}>Hold</button>}
                {o.status !== "CLOSED" && <button className={ui.btnGhost} onClick={() => patch("OPENING", o.id, "STATUS", { status: "CLOSED" })}>Close</button>}
                {isOwner && <button className="text-xs font-bold text-rose-600 underline" onClick={() => del("opening", o.id, o.title + " and all its candidates")}>Delete</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "pipeline" && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <select className={ui.field} value={oid} onChange={(e) => setOid(e.target.value)}>
              <option value="">Shob opening</option>
              {openings.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
            </select>
            <button className={ui.btn + " whitespace-nowrap"} onClick={() => setNCand({ openingId: oid || openings[0]?.id || "", name: "", phone: "", email: "", experience: "", expectedSalary: "", source: "WALKIN", note: "" })}>+ Candidate</button>
          </div>
          <input className={ui.field} placeholder="Search name / phone" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="flex gap-2 overflow-x-auto pb-1">
            {["ALL", ...STAGES].map((s) => (
              <button key={s} onClick={() => setStage(s)} className={(stage === s ? ui.btn : ui.btnGhost) + " whitespace-nowrap"}>
                {s[0] + s.slice(1).toLowerCase()}{s !== "ALL" ? " (" + cnt(s) + ")" : ""}
              </button>
            ))}
          </div>

          {nCand && (
            <div className={CARD + " space-y-2"}>
              <select className={ui.field} value={nCand.openingId} onChange={(e) => setNCand({ ...nCand, openingId: e.target.value })}>
                <option value="">Select opening</option>
                {openings.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
              </select>
              <input className={ui.field} placeholder="Nam" value={nCand.name} onChange={(e) => setNCand({ ...nCand, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className={ui.field} placeholder="Phone" value={nCand.phone} onChange={(e) => setNCand({ ...nCand, phone: e.target.value })} />
                <input className={ui.field} placeholder="Email (optional)" value={nCand.email} onChange={(e) => setNCand({ ...nCand, email: e.target.value })} />
                <input className={ui.field} placeholder="Obhiggota" value={nCand.experience} onChange={(e) => setNCand({ ...nCand, experience: e.target.value })} />
                <input className={ui.field} type="number" placeholder="Expected salary" value={nCand.expectedSalary} onChange={(e) => setNCand({ ...nCand, expectedSalary: e.target.value })} />
              </div>
              <select className={ui.field} value={nCand.source} onChange={(e) => setNCand({ ...nCand, source: e.target.value })}>
                {["WALKIN", "REFERRAL", "MANUAL", "OTHER"].map((s) => <option key={s}>{s}</option>)}
              </select>
              <input className={ui.field} placeholder="Note (optional)" value={nCand.note} onChange={(e) => setNCand({ ...nCand, note: e.target.value })} />
              <input type="file" accept="image/*,application/pdf" className="w-full min-w-0 text-sm" onChange={(e) => setCv(e.target.files?.[0] || null)} />
              <div className="flex gap-2">
                <button disabled={busy || !nCand.openingId || nCand.name.trim().length < 2 || nCand.phone.trim().length < 6} className={ui.btn} onClick={addCandidate}>{busy ? "Saving..." : "Save"}</button>
                <button className={ui.btnGhost} onClick={() => { setNCand(null); setCv(null); }}>Cancel</button>
              </div>
            </div>
          )}

          {shown.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No candidates</div>}
          {shown.map((x) => (
            <button key={x.id} onClick={() => setSel(x.id)} className={CARD + " w-full text-left flex items-start justify-between gap-3 !p-4"}>
              <div className="min-w-0">
                <div className="font-black text-sm">{x.name} <span className="text-xs font-semibold text-slate-400">{x.phone}</span></div>
                <div className="text-xs text-slate-500">{x.opening?.title} · {x.source}{x.expectedSalary != null ? " · chay " + money(x.expectedSalary) : ""}</div>
                {x.rating ? <div className="text-xs text-amber-600">{"★".repeat(x.rating)}</div> : null}
              </div>
              <div className="text-right shrink-0">
                <span className={"text-[11px] px-2.5 py-1 rounded-full font-bold " + (SC[x.stage] || "")}>{x.stage}</span>
                {x.interviews?.length > 0 && <div className="text-[11px] text-slate-400 mt-1">{x.interviews.length} interview</div>}
              </div>
            </button>
          ))}
        </div>
      )}

      {det && (
        <Sheet title={det.name} wide onClose={() => setSel("")}>
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs text-slate-500">{det.opening?.title} · {det.source}</div>
              </div>
              <span className={"text-[11px] px-2.5 py-1 rounded-full font-bold " + (SC[det.stage] || "")}>{det.stage}</span>
            </div>
            <div className="flex flex-wrap gap-3 text-sm">
              <a className="text-blue-700 underline" href={"tel:" + det.phone}>{det.phone}</a>
              <a className="text-emerald-700 underline" target="_blank" rel="noreferrer" href={"https://wa.me/" + waNum(det.phone)}>WhatsApp</a>
              {det.email && <a className="text-blue-700 underline" href={"mailto:" + det.email}>{det.email}</a>}
              {det.cvUrl && <a className="text-blue-700 underline" target="_blank" rel="noreferrer" href={fileSrc(det.cvUrl)}>CV</a>}
            </div>
            <div className="text-sm text-slate-600 space-y-0.5">
              {det.experience && <div>Obhiggota: {det.experience}</div>}
              <div>Expected salary: {money(det.expectedSalary)}</div>
              {det.note && <div>Note: {det.note}</div>}
              {det.rejectReason && <div className="text-rose-600">Rejection reason: {det.rejectReason}</div>}
              {det.offerSalary != null && <div>Offer: {money(det.offerSalary)}{det.offerDate ? " (" + det.offerDate + ")" : ""}{det.joinDate ? " · join " + det.joinDate : ""}</div>}
            </div>

            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => patch("CANDIDATE", det.id, "RATE", { rating: n })}><Star size={22} className={n <= (det.rating || 0) ? "fill-amber-400 text-amber-400" : "text-slate-300"} /></button>
              ))}
            </div>

            {det.stage !== "HIRED" && (
              <div className="flex flex-wrap gap-2">
                {["APPLIED", "SHORTLISTED", "INTERVIEW", "OFFER"].map((s) => (
                  <button key={s} disabled={busy || det.stage === s} className={det.stage === s ? ui.btn : ui.btnGhost} onClick={() => patch("CANDIDATE", det.id, "STAGE", { stage: s })}>{s[0] + s.slice(1).toLowerCase()}</button>
                ))}
                {det.stage !== "REJECTED" && <button disabled={busy} className="rounded-2xl border border-rose-200 px-3 text-sm text-rose-600" onClick={() => { const r = window.prompt("Rejection reason (optional):"); if (r !== null) patch("CANDIDATE", det.id, "REJECT", { reason: r }); }}>Reject</button>}
              </div>
            )}

            <div className="space-y-2">
              <div className="text-sm font-semibold">Interview</div>
              {det.interviews.length === 0 && <div className="text-xs text-slate-400">No interviews yet</div>}
              {det.interviews.map((iv: any) => {
                const f = ivf[iv.id] || { score: iv.score ?? "", result: iv.result || "", feedback: iv.feedback || "" };
                const setF = (v: any) => setIvf({ ...ivf, [iv.id]: { ...f, ...v } });
                return (
                  <div key={iv.id} className="rounded-2xl bg-slate-50 p-3 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <div>Round {iv.round} · {iv.scheduledDate}{iv.scheduledTime ? " " + iv.scheduledTime : ""} · {iv.mode}{iv.interviewer ? " · " + iv.interviewer : ""}</div>
                      <span className="text-xs text-slate-500">{iv.status}{iv.result ? " · " + iv.result : ""}{iv.score != null ? " · " + iv.score + "/10" : ""}</span>
                    </div>
                    {iv.feedback && <div className="text-xs text-slate-500">{iv.feedback}</div>}
                    {iv.status === "SCHEDULED" && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <input className={ui.field} type="number" min={0} max={10} placeholder="Score /10" value={f.score} onChange={(e) => setF({ score: e.target.value })} />
                          <select className={ui.field} value={f.result} onChange={(e) => setF({ result: e.target.value })}>
                            <option value="">Result</option><option>PASS</option><option>FAIL</option><option>HOLD</option>
                          </select>
                        </div>
                        <input className={ui.field} placeholder="Feedback" value={f.feedback} onChange={(e) => setF({ feedback: e.target.value })} />
                        <div className="flex gap-2">
                          <button disabled={busy} className={ui.btn} onClick={() => patch("INTERVIEW", iv.id, "EDIT", { status: "DONE", score: f.score === "" ? null : Number(f.score), result: f.result, feedback: f.feedback })}>Done</button>
                          <button disabled={busy} className={ui.btnGhost} onClick={() => patch("INTERVIEW", iv.id, "EDIT", { status: "NO_SHOW" })}>No-show</button>
                          <button disabled={busy} className={ui.btnGhost} onClick={() => patch("INTERVIEW", iv.id, "EDIT", { status: "CANCELLED" })}>Cancel</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {det.stage !== "HIRED" && det.stage !== "REJECTED" && (
                <div className="rounded-2xl border border-slate-200 p-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input className={ui.field} type="date" value={sch.scheduledDate} onChange={(e) => setSch({ ...sch, scheduledDate: e.target.value })} />
                    <input className={ui.field} type="time" value={sch.scheduledTime} onChange={(e) => setSch({ ...sch, scheduledTime: e.target.value })} />
                    <select className={ui.field} value={sch.mode} onChange={(e) => setSch({ ...sch, mode: e.target.value })}><option>ONSITE</option><option>PHONE</option><option>VIDEO</option></select>
                    <input className={ui.field} placeholder="Interviewer" value={sch.interviewer} onChange={(e) => setSch({ ...sch, interviewer: e.target.value })} />
                  </div>
                  <button disabled={busy || !sch.scheduledDate} className={ui.btn} onClick={async () => {
                    const j = await post({ action: "SCHEDULE", candidateId: det.id, ...sch, scheduledTime: sch.scheduledTime || null, interviewer: sch.interviewer || null }, "Interview scheduled"); if (j) refresh();
                  }}>Interview schedule</button>
                </div>
              )}
            </div>

            {det.stage !== "HIRED" && det.stage !== "REJECTED" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 space-y-2">
                <div className="text-sm font-semibold">Offer</div>
                <div className="grid grid-cols-3 gap-2">
                  <input className={ui.field} type="number" placeholder="Offer salary" value={offer.offerSalary} onChange={(e) => setOffer({ ...offer, offerSalary: e.target.value })} />
                  <input className={ui.field} type="date" value={offer.offerDate} onChange={(e) => setOffer({ ...offer, offerDate: e.target.value })} />
                  <input className={ui.field} type="date" value={offer.joinDate} onChange={(e) => setOffer({ ...offer, joinDate: e.target.value })} />
                </div>
                <div className="text-[11px] text-slate-500">Offer tarikh · Join tarikh (3rd box)</div>
                <button disabled={busy || !offer.offerSalary} className={ui.btn} onClick={() => patch("CANDIDATE", det.id, "OFFER", { offerSalary: Number(offer.offerSalary), offerDate: offer.offerDate, joinDate: offer.joinDate || null }, "Offer saved")}>Offer made</button>
              </div>
            )}

            {det.stage === "HIRED" ? (
              <div className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800">Hired · join {det.joinDate || "-"} · staff linked{det.hiredStaffId ? "" : " na"}</div>
            ) : det.stage !== "REJECTED" && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
                <div className="text-sm font-semibold">Hire (link to staff)</div>
                <div className="text-[11px] text-slate-500">Age <Link className="underline text-blue-700" href="/diagnostic/staff">Staff</Link> page, create an account for this person, then select and link it here. The onboarding checklist is created automatically.</div>
                <select className={ui.field} value={hire.staffId} onChange={(e) => setHire({ ...hire, staffId: e.target.value })}>
                  <option value="">Select staff</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.user?.name || s.id}</option>)}
                </select>
                <input className={ui.field} type="date" value={hire.joinDate} onChange={(e) => setHire({ ...hire, joinDate: e.target.value })} />
                <button disabled={busy || !hire.staffId} className={ui.btn} onClick={async () => { const j = await patch("CANDIDATE", det.id, "LINK_STAFF", hire); if (j) setMsg("Hired. Onboarding item " + (j.onboarding ?? 0) + " item(s) created"); }}>Hired mark + link</button>
              </div>
            )}

            <div className="flex justify-between pt-1">
              <button className={ui.btnGhost} onClick={() => setSel("")}>Bondho</button>
              {isOwner && <button className="text-xs font-bold text-rose-600 underline" onClick={() => del("candidate", det.id, det.name)}>Delete</button>}
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}
