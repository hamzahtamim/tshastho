"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { Loader2, CalendarCheck, Phone, Home, MapPin, Search, Clock, CheckCircle2, XCircle, UserX, Hourglass, MessageCircle, MessageSquare, FlaskConical, FilePlus2 } from "lucide-react";

const J = { credentials: "include" as const, headers: { "Content-Type": "application/json" } };
const TABS = ["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW", "ALL"];
const SLOT: Record<string, string> = { MORNING: "Shokal", NOON: "Dupur", EVENING: "Bikel" };
const STYLE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700",
  CONFIRMED: "bg-sky-50 text-sky-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-rose-50 text-rose-700",
  NO_SHOW: "bg-slate-100 text-slate-600",
};
const TILE: Record<string, { ic: any; c: string; bg: string }> = {
  PENDING: { ic: Hourglass, c: "from-amber-400 to-orange-500", bg: "from-amber-50 to-white" },
  CONFIRMED: { ic: CalendarCheck, c: "from-sky-400 to-blue-500", bg: "from-sky-50 to-white" },
  COMPLETED: { ic: CheckCircle2, c: "from-emerald-400 to-teal-500", bg: "from-emerald-50 to-white" },
  CANCELLED: { ic: XCircle, c: "from-rose-400 to-rose-500", bg: "from-rose-50 to-white" },
  NO_SHOW: { ic: UserX, c: "from-slate-400 to-slate-500", bg: "from-slate-50 to-white" },
};
const money = (n: number) => "৳" + Math.round(n).toLocaleString("en-US");
const tabLabel = (t: string) => (t === "NO_SHOW" ? "No-show" : t[0] + t.slice(1).toLowerCase());

export default function BookingsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [tab, setTab] = useState("PENDING");
  const [date, setDate] = useState("");
  const [q, setQ] = useState("");
  const [list, setList] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const p = new URLSearchParams({ status: tab });
    if (date) p.set("date", date);
    if (q.trim()) p.set("q", q.trim());
    const r = await fetch("/api/diagnostic/bookings?" + p.toString(), { credentials: "include" });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setList(d.bookings); setCounts(d.counts || {}); }
    else setMsg(d.message || "Load hoyni");
  }, [tab, date, q]);
  useEffect(() => { if (user) load(); }, [user, load]);

  async function act(b: any, action: string, extra: any = {}) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/diagnostic/bookings/" + b.id, { ...J, method: "PATCH", body: JSON.stringify({ action, ...extra }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setMsg(j.message || "Hoyni");
    load();
  }
  function cancel(b: any) {
    const reason = window.prompt("Cancel-er karon:");
    if (reason && reason.trim()) act(b, "CANCEL", { reason: reason.trim() });
  }
  function notifyText(b: any) {
    const slot = b.preferredSlot ? " (" + (SLOT[b.preferredSlot] || b.preferredSlot) + ")" : "";
    const when = b.preferredDate + slot;
    const hi = "Dear " + b.name + ", ";
    if (b.status === "CONFIRMED") return hi + "your booking " + b.bookingNo + " is confirmed for " + when + "." + (b.homeCollection ? " Our team will collect the sample at your address." : " Please visit us at the scheduled time.") + " Thank you.";
    if (b.status === "CANCELLED") return hi + "your booking " + b.bookingNo + " has been cancelled." + (b.cancelReason ? " Reason: " + b.cancelReason + "." : "") + " You can book again anytime.";
    if (b.status === "NO_SHOW") return hi + "we missed you for booking " + b.bookingNo + " (" + when + "). Please call us to reschedule.";
    if (b.status === "COMPLETED") return hi + "thank you for visiting us. Booking " + b.bookingNo + " is complete.";
    return hi + "we received your booking " + b.bookingNo + " for " + when + ". We will confirm shortly.";
  }
  function notify(b: any, ch: "WHATSAPP" | "SMS") {
    const text = notifyText(b);
    const d = String(b.phone || "").replace(/\D/g, "");
    const num = d.startsWith("880") ? d : d.startsWith("0") ? "88" + d : "880" + d;
    if (ch === "WHATSAPP") window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(text), "_blank");
    else window.location.href = "sms:" + b.phone + "?body=" + encodeURIComponent(text);
  }
  function resched(b: any) {
    const d = window.prompt("Notun tarikh (YYYY-MM-DD):", b.preferredDate);
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) act(b, "EDIT", { preferredDate: d });
  }

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
        <CalendarCheck size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative">
          <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
          <h1 className="mt-1 text-[30px] font-black tracking-tight">Patient Bookings</h1>
          <p className="mt-1 text-sm text-blue-100">Online booking confirm, reschedule, cancel ar order toiri</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-5 min-[900px]:gap-4">
        {TABS.filter((t) => t !== "ALL").map((t) => {
          const u = TILE[t]; const on = tab === t;
          return (
            <button key={t} onClick={() => setTab(t)} className={`flex items-center gap-2.5 rounded-3xl border bg-gradient-to-br p-3.5 text-left shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] transition ${u.bg} ${on ? "border-blue-500 ring-4 ring-blue-100" : "border-white hover:border-blue-200"}`}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-11 min-[900px]:w-11 min-[900px]:rounded-2xl ${u.c}`}><u.ic size={20} /></span>
              <span className="min-w-0"><span className="block truncate text-[12px] font-bold text-slate-600">{tabLabel(t)}</span><span className="block text-[22px] font-black leading-tight text-slate-900">{counts[t] || 0}</span></span>
            </button>
          );
        })}
      </div>

      <section className="space-y-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setTab("ALL")} className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${tab === "ALL" ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>All{counts.ALL ? ` (${counts.ALL})` : ""}</button>
          {TABS.filter((t) => t !== "ALL").map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${tab === t ? "bg-slate-900 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}>{tabLabel(t)}{counts[t] ? ` (${counts[t]})` : ""}</button>
          ))}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 min-[900px]:grid-cols-[220px_minmax(0,1fr)]">
          <input className={ui.field + " min-w-0"} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className={ui.field + " pl-10"} placeholder="Name / phone / BK no" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
      </section>
      {msg && <div className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">{msg}</div>}

      {list.length === 0 && <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No bookings</div>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[1100px]:grid-cols-2">
        {list.map((b) => {
          const items: any[] = Array.isArray(b.items) ? b.items : [];
          const open = b.status === "PENDING" || b.status === "CONFIRMED";
          return (
            <div key={b.id} className="flex flex-col gap-2.5 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-base font-black text-white">{String(b.name || "?").trim().charAt(0).toUpperCase()}</span>
                  <div className="min-w-0">
                    <div className="truncate font-black text-slate-900">{b.name} <span className="text-xs font-semibold text-slate-400">{b.age ? b.age + "y" : ""} {b.gender ? "· " + b.gender : ""}</span></div>
                    <a href={"tel:" + b.phone} className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700"><Phone size={12} /> {b.phone}</a>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className={"rounded-full px-2.5 py-1 text-[11px] font-black " + (STYLE[b.status] || "bg-slate-100")}>{b.status}</span>
                  <div className="mt-1 text-[11px] text-slate-400">{b.bookingNo}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1 font-semibold"><Clock size={13} className="text-blue-600" />{b.preferredDate}{b.preferredSlot ? " · " + SLOT[b.preferredSlot] : ""}</span>
                {b.homeCollection && <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700"><Home size={12} /> Home collection</span>}
              </div>
              {b.homeCollection && b.address && <div className="flex items-start gap-1 text-xs text-slate-500"><MapPin size={12} className="mt-0.5 shrink-0" /> {b.address}</div>}
              {items.length > 0 && <div className="flex items-start gap-1.5 text-xs text-slate-600"><FlaskConical size={13} className="mt-0.5 shrink-0 text-slate-400" />{items.map((i) => i.name).join(", ")}</div>}
              <div className="flex gap-4 pt-0.5">
                <button className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 underline" onClick={() => notify(b, "WHATSAPP")}><MessageCircle size={13} />WhatsApp patient-ke</button>
                <button className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 underline" onClick={() => notify(b, "SMS")}><MessageSquare size={13} />SMS</button>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5">
                <div className="font-black text-blue-700">{money(Number(b.total))}</div>
                {b.note && <div className="max-w-[60%] truncate text-xs text-slate-500">Note: {b.note}</div>}
              </div>
              {b.cancelReason && <div className="text-xs font-semibold text-rose-600">Karon: {b.cancelReason}</div>}
              {b.orderId && <div className="text-xs font-bold text-emerald-700">Order created</div>}
              {open && (
                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  {b.status === "PENDING" && <button disabled={busy} className={ui.btn} onClick={() => act(b, "CONFIRM")}>Confirm</button>}
                  <Link href={"/diagnostic/reception?booking=" + b.id} className={ui.btn}><span className="inline-flex items-center gap-1"><FilePlus2 size={14} />Order toiri</span></Link>
                  <button disabled={busy} className={ui.btnGhost} onClick={() => resched(b)}>Reschedule</button>
                  <button disabled={busy} className={ui.btnGhost} onClick={() => act(b, "NO_SHOW")}>No-show</button>
                  <button disabled={busy} className={ui.btnGhost} onClick={() => cancel(b)}>Cancel</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
