"use client";
import { useEffect, useState } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Link2, Search, Users, CheckCircle2, Unlink, Copy, MessageCircle, RefreshCw, Ban, Loader2 } from "lucide-react";

const wa = (p: string) => { let x = (p || "").replace(/\D/g, ""); if (x.startsWith("0")) x = "88" + x; return x; };

export default function ReferrerPortalAdmin() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const j = await fetch("/api/diagnostic/referrer-portal", { credentials: "include" }).then((r) => r.json()).catch(() => ({}));
    setRows(j.rows || []);
  }
  useEffect(() => { if (user) load(); }, [user]);

  async function act(id: string, action: "generate" | "revoke") {
    if (action === "revoke" && !window.confirm("Link bondho korben? Purono link r kaj korbe na.")) return;
    const r = await fetch("/api/diagnostic/referrer-portal", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ referrerId: id, action }) });
    setMsg(r.ok ? "✅ Hoyeche" : "❌ Hoyni"); load();
  }
  const link = (t: string) => `${window.location.origin}/ref/${t}`;
  const text = (r: any) => `Assalamu alaikum ${r.name}, apnar referral o commission dekhar link: ${link(r.portalToken)}`;
  const list = rows.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()) || (r.phone || "").includes(q));

  if (loading || !user) return <div className="flex justify-center p-10"><Loader2 className="animate-spin text-slate-400" /></div>;
  const withLink = rows.filter((r) => r.portalToken).length;

  return (
    <div className="space-y-5">
      <PageHead title="Referrer Portal Link" sub="Doctor/agent-ke ekta private link dao: tader refer, report ready ki na, commission dekhte parbe. Patient-er result dekhabe na." icon={Link2} />
      <Tiles items={[
        { l: "Referrers", v: rows.length, ic: Users, tone: "blue" },
        { l: "Link active", v: withLink, ic: CheckCircle2, tone: "green" },
        { l: "No link", v: rows.length - withLink, ic: Unlink, tone: "slate" },
      ]} />
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam / phone" className={ui.field + " pl-10"} />
      </div>
      {msg && <div className="rounded-2xl bg-blue-50 p-3 text-sm font-semibold text-blue-800">{msg}</div>}
      <div className="grid gap-3 min-[900px]:grid-cols-2">
        {list.map((r) => (
          <div key={r.id} className={CARD + " !p-4 space-y-2"}>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0"><b className="text-slate-900">{r.name}</b> <span className="text-xs text-slate-500">{r.type}{r.phone ? ` · ${r.phone}` : ""}</span></div>
              <span className={"shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold " + (r.portalToken ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{r.portalToken ? "Link active" : "No link"}</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
              {!r.portalToken && <button className="rounded-full bg-teal-600 px-3 py-1.5 text-white" onClick={() => act(r.id, "generate")}>Link toiri</button>}
              {r.portalToken && (
                <>
                  <button className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5" onClick={() => { navigator.clipboard?.writeText(link(r.portalToken)).catch(() => {}); setMsg("✅ Link copied"); }}><Copy size={12} /> Copy</button>
                  {r.phone && <button className="inline-flex items-center gap-1 rounded-full border border-emerald-500 px-3 py-1.5 text-emerald-700" onClick={() => window.open(`https://wa.me/${wa(r.phone)}?text=${encodeURIComponent(text(r))}`, "_blank")}><MessageCircle size={12} /> WhatsApp</button>}
                  <button className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5" onClick={() => act(r.id, "generate")}><RefreshCw size={12} /> Notun link (purono bondho)</button>
                  <button className="inline-flex items-center gap-1 rounded-full border border-rose-400 px-3 py-1.5 text-rose-600" onClick={() => act(r.id, "revoke")}><Ban size={12} /> Bondho</button>
                </>
              )}
            </div>
          </div>
        ))}
        {list.length === 0 && <div className="col-span-full rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No referrers</div>}
      </div>
    </div>
  );
}
