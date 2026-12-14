"use client";

import { useEffect, useState, useCallback } from "react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Pin, AlertTriangle, CheckCircle2, Bell } from "lucide-react";

export default function NoticesPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_STAFF"]);
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/notices?mine=1", { credentials: "include" });
    if (r.ok) setD(await r.json());
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function markRead(id: string) {
    await fetch("/api/diagnostic/hr/notices", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    await load();
  }
  if (loading || !user || !d) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <PageHead title="Notice board" sub={<>{d.unread} ta notun notice</>} icon={Bell} />
      {d.notices.map((n: any) => (
        <div key={n.id} className={CARD + " !p-4 space-y-2 " + (n.important ? "!border-2 !border-red-200" : "")}>
          <button className="flex w-full items-start gap-2 text-left" onClick={() => setOpen(open === n.id ? null : n.id)}>
            {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500" />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1 font-bold">
                {n.pinned && <Pin size={14} className="text-amber-500" />}
                {n.important && <AlertTriangle size={14} className="text-red-500" />}
                {n.title}
              </div>
              <div className="text-xs text-slate-500">{new Date(n.createdAt).toLocaleDateString("en-GB")}{n.expiresOn ? ` · ${n.expiresOn} porjonto` : ""}</div>
            </div>
          </button>
          {open === n.id && (
            <>
              <div className="whitespace-pre-wrap text-sm text-slate-700">{n.body}</div>
              {n.read ? <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><CheckCircle2 size={14} /> Porechen</div>
                : <button onClick={() => markRead(n.id)} className="w-full rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-2.5 font-semibold text-white shadow-lg">Porechi</button>}
            </>
          )}
        </div>
      ))}
      {d.notices.length === 0 && <div className={CARD + " text-center text-slate-400"}>No notices</div>}
    </div>
  );
}
