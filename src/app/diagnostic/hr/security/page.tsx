"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, ShieldCheck, LogOut, KeyRound, History, MonitorSmartphone } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const TYPE_STYLE: Record<string, string> = {
  LOGIN: "bg-emerald-50 text-emerald-700",
  LOGOUT: "bg-slate-100 text-slate-600",
  LOGIN_FAILED: "bg-rose-50 text-rose-700",
  FORCE_LOGOUT: "bg-amber-50 text-amber-700",
  PIN_SET: "bg-sky-50 text-sky-700",
  PIN_FAILED: "bg-rose-50 text-rose-700",
  PIN_REMOVED: "bg-amber-50 text-amber-700",
};
const fmt = (d: string) =>
  new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const device = (ua?: string | null) => {
  if (!ua) return "Unknown";
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iOS" : /Windows/i.test(ua) ? "Windows" : /Mac/i.test(ua) ? "Mac" : /Linux/i.test(ua) ? "Linux" : "Device";
  const br = /Edg/i.test(ua) ? "Edge" : /Chrome/i.test(ua) ? "Chrome" : /Firefox/i.test(ua) ? "Firefox" : /Safari/i.test(ua) ? "Safari" : "Browser";
  return os + " · " + br;
};

export default function SecurityPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER"]);
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState<"events" | "sessions" | "pin">("sessions");
  const [msg, setMsg] = useState("");
  const [pin, setPin] = useState("");
  const [cur, setCur] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/diagnostic/hr/security", { credentials: "include" });
    if (r.ok) setD(await r.json());
  }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function post(body: any, ok: string) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/hr/security", { ...J, method: "POST", body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? ok : j.error || "Error");
    if (r.ok) { setPin(""); setCur(""); load(); }
  }

  if (loading || !d) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;
  const nm = (id: string) => d.who[id]?.name || d.who[id]?.email || "—";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Security" sub="Login history, active sessions, force logout and sensitive-action PIN" icon={ShieldCheck}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
      </PageHead>

      <div className="flex flex-wrap gap-2">
        {(([["sessions", "Sessions", MonitorSmartphone], ["events", "Login history", History], ["pin", "PIN", KeyRound]]) as any[]).map(([k, l, I]) => (
          <button key={k} onClick={() => { setTab(k); setMsg(""); }}
            className={tab === k ? ui.btn : ui.btnGhost}><I size={14} className="inline mr-1" />{l}</button>
        ))}
      </div>
      {msg && <div className={CARD + " !p-3 text-sm"}>{msg}</div>}

      {tab === "sessions" && (
        <div className="space-y-2">
          {d.sessions.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No active sessions</div>}
          {d.sessions.map((s: any) => (
            <div key={s.id} className={CARD + " !p-4 flex items-center justify-between gap-3"}>
              <div className="min-w-0">
                <div className="text-sm font-medium">{nm(s.userId)} <span className={ui.pill}>{d.who[s.userId]?.role}</span></div>
                <div className="text-xs text-slate-500">{device(s.userAgent)} · {s.ipAddress || "ip?"} · {fmt(s.createdAt)}</div>
              </div>
              {s.userId !== d.me && (
                <button disabled={busy} className={ui.btnGhost}
                  onClick={() => confirm(nm(s.userId) + " — force logout?") && post({ action: "force_logout", userId: s.userId }, "Force logout done")}>
                  <LogOut size={14} className="inline mr-1" />Logout
                </button>
              )}
            </div>
          ))}
          <div className="text-xs text-slate-400">Note: force logout kaj korte ~15 second lagte pare.</div>
        </div>
      )}

      {tab === "events" && (
        <div className="space-y-2">
          {d.events.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No events yet</div>}
          {d.events.map((e: any) => (
            <div key={e.id} className={CARD + " !p-4 flex items-center justify-between gap-3"}>
              <div className="min-w-0">
                <div className="text-sm font-medium">{nm(e.userId)}</div>
                <div className="text-xs text-slate-500">{device(e.userAgent)} · {e.ip || "ip?"}{e.note ? " · " + e.note : ""}</div>
              </div>
              <div className="text-right shrink-0">
                <span className={"text-[11px] px-2 py-0.5 rounded-full " + (TYPE_STYLE[e.type] || "bg-slate-100")}>{e.type}</span>
                <div className="text-[11px] text-slate-400 mt-1">{fmt(e.createdAt)}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "pin" && (
        <div className={CARD + " space-y-3"}>
          <div className="text-sm text-slate-600">
            {d.hasPin ? "PIN is set. This PIN is required for sensitive actions (payroll lock/pay, advance, salary change)." : "No PIN set. Once set, sensitive actions will ask for it."}
          </div>
          {d.hasPin && <input className={ui.field} type="password" inputMode="numeric" placeholder="Current PIN" value={cur} onChange={(e) => setCur(e.target.value)} />}
          <input className={ui.field} type="password" inputMode="numeric" placeholder="New PIN (4-8 digit)" value={pin} onChange={(e) => setPin(e.target.value)} />
          <div className="flex gap-2">
            <button disabled={busy} className={ui.btn} onClick={() => post({ action: "set_pin", pin, currentPin: cur }, "PIN saved")}>
              {d.hasPin ? "Change PIN" : "Set PIN"}
            </button>
            {d.hasPin && (
              <button disabled={busy} className={ui.btnGhost} onClick={() => post({ action: "remove_pin", currentPin: cur }, "PIN removed")}>Remove PIN</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
