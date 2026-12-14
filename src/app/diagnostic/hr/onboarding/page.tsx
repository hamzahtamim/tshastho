"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, ClipboardCheck, Check } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const KINDS = ["DOCUMENT", "ASSET", "TRAINING", "SYSTEM", "OTHER"];
const today = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

export default function OnboardingPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const isOwner = user?.role === "DIAGNOSTIC_OWNER";
  const [staff, setStaff] = useState<any[]>([]);
  const [sid, setSid] = useState("");
  const [items, setItems] = useState<any[]>([]);
  const [tpls, setTpls] = useState<any[]>([]);
  const [t, setT] = useState({ title: "", kind: "DOCUMENT", dueDays: "7" });
  const [it, setIt] = useState({ title: "", kind: "OTHER", dueDate: "" });
  const [join, setJoin] = useState(today());
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const loadTpl = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/onboarding?templates=1", { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setTpls(d.templates || []);
  }, []);
  const loadItems = useCallback(async () => {
    if (!sid) return setItems([]);
    const r = await fetch("/api/diagnostic/hr/onboarding?staffId=" + sid, { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setItems(d.items || []); else setMsg(d.message || "Load hoyni");
  }, [sid]);
  useEffect(() => { if (user) loadTpl(); }, [user, loadTpl]);
  useEffect(() => { loadItems(); }, [loadItems]);
  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/staff", { credentials: "include" }).then((r) => r.json()).then((sd) => {
      const arr = Array.isArray(sd) ? sd : sd?.staff || sd?.data || [];
      setStaff(arr.filter((s: any) => s.isActive !== false));
    }).catch(() => {});
  }, [user]);

  async function post(body: any, after?: () => void) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/onboarding", { ...J, method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Hoyni");
    if (typeof j.added === "number") setMsg(j.added + " item(s) added");
    after?.();
  }
  async function toggle(x: any) {
    await fetch("/api/diagnostic/hr/onboarding/" + x.id, { ...J, method: "PATCH", body: JSON.stringify({ done: !x.done }) });
    loadItems();
  }
  async function del(x: any) {
    if (!confirm(x.title + " muchben?")) return;
    await fetch("/api/diagnostic/hr/onboarding/" + x.id, { ...J, method: "DELETE" });
    loadItems();
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  const doneN = items.filter((x) => x.done).length;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Onboarding" sub="Notun staff-er joining checklist" icon={ClipboardCheck}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
      </PageHead>
      {msg && <div className={CARD + " text-sm text-rose-600"}>{msg}</div>}

      {isOwner && (
        <div className={CARD + " space-y-2"}>
          <div className="font-black">Checklist template</div>
          {tpls.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span>{x.title} <span className="text-xs text-slate-400">{x.kind} · {x.dueDays} din</span></span>
              <button className="text-xs font-bold text-rose-600 underline" onClick={() => confirm("Template muchben?") && post({ action: "DEL_TEMPLATE", id: x.id }, loadTpl)}>Delete</button>
            </div>
          ))}
          <div className="grid grid-cols-6 gap-2">
            <input className={ui.field + " col-span-6"} placeholder="Notun item (e.g. NID copy joma)" value={t.title} onChange={(e) => setT({ ...t, title: e.target.value })} />
            <select className={ui.field + " col-span-3"} value={t.kind} onChange={(e) => setT({ ...t, kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
            <input className={ui.field + " col-span-3 min-[500px]:col-span-2"} type="number" min={0} value={t.dueDays} onChange={(e) => setT({ ...t, dueDays: e.target.value })} />
            <button disabled={busy || t.title.trim().length < 2} className={ui.btn + " col-span-6 min-[500px]:col-span-1"} onClick={() => post({ action: "ADD_TEMPLATE", title: t.title, kind: t.kind, dueDays: Number(t.dueDays) || 0 }, () => { setT({ ...t, title: "" }); loadTpl(); })}>Add</button>
          </div>
          <div className="text-xs text-slate-400">Number = joining-er koto din-er moddhe</div>
        </div>
      )}

      <div className={CARD + " space-y-3"}>
        <select className={ui.field} value={sid} onChange={(e) => setSid(e.target.value)}>
          <option value="">Select a staff member</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name || s.user?.name || s.id}</option>)}
        </select>
        {sid && (
          <>
            <div className="flex items-center gap-2">
              <input className={ui.field} type="date" value={join} onChange={(e) => setJoin(e.target.value)} />
              <button disabled={busy} className={ui.btn + " whitespace-nowrap"} onClick={() => post({ action: "APPLY", staffId: sid, joinDate: join }, loadItems)}>Template theke</button>
            </div>
            <div className="text-xs font-bold text-slate-500">{doneN}/{items.length} complete</div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-gradient-to-r from-blue-600 to-teal-500" style={{ width: (items.length ? (doneN / items.length) * 100 : 0) + "%" }} /></div>
            {items.map((x) => (
              <div key={x.id} className="flex items-center gap-3 py-1">
                <button onClick={() => toggle(x)} className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full border " + (x.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300")}>{x.done && <Check size={14} />}</button>
                <div className="min-w-0 flex-1">
                  <div className={"text-sm " + (x.done ? "text-slate-400 line-through" : "")}>{x.title}</div>
                  <div className="text-xs text-slate-400">{x.kind}{x.dueDate ? " · due " + x.dueDate : ""}{!x.done && x.dueDate && x.dueDate < today() ? " · OVERDUE" : ""}</div>
                </div>
                <button className="text-xs text-rose-600 underline" onClick={() => del(x)}>x</button>
              </div>
            ))}
            <div className="grid grid-cols-6 gap-2 border-t pt-2">
              <input className={ui.field + " col-span-6"} placeholder="Ekta alada item" value={it.title} onChange={(e) => setIt({ ...it, title: e.target.value })} />
              <select className={ui.field + " col-span-3"} value={it.kind} onChange={(e) => setIt({ ...it, kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
              <input className={ui.field + " col-span-3 min-[500px]:col-span-2"} type="date" value={it.dueDate} onChange={(e) => setIt({ ...it, dueDate: e.target.value })} />
              <button disabled={busy || it.title.trim().length < 2} className={ui.btn + " col-span-6 min-[500px]:col-span-1"} onClick={() => post({ action: "ADD_ITEM", staffId: sid, title: it.title, kind: it.kind, dueDate: it.dueDate || null }, () => { setIt({ ...it, title: "" }); loadItems(); })}>Add</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
