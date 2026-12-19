"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Settings2, UserRound, Mail, Phone, ShieldCheck, KeyRound, Eye, EyeOff, Building2, MapPin, Clock, Palette, FileText, CreditCard, BadgeCheck, Users, CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useVisibleNav } from "@/components/diagnostic/dashboard/nav";

const Card = ({ title, sub, icon: Ic, children, className = "" }: any) => (
  <section className={`rounded-3xl border border-slate-100 bg-white p-6 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] ${className}`}>
    <div className="mb-5"><h3 className="flex items-center gap-2 text-[17px] font-black tracking-tight text-slate-900">{Ic && <Ic size={19} className="text-blue-600" />}{title}</h3>{sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}</div>
    {children}
  </section>
);
const Row = ({ icon: Ic, label, value }: any) => (
  <div className="flex items-center gap-3 rounded-2xl bg-slate-50/70 px-4 py-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm"><Ic size={17} /></span>
    <div className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="truncate text-[14px] font-bold text-slate-800">{value || "—"}</p></div>
  </div>
);

export default function AccountSettingsPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const groups = useVisibleNav(user?.role);
  const hrefs = new Set(groups.flatMap((g) => g.items.map((i) => i.href)));
  const [center, setCenter] = useState<any>(null);
  const [cur, setCur] = useState(""), [nw, setNw] = useState(""), [cf, setCf] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/profile", { credentials: "include" }).then((r) => r.json()).then((d) => { if (d.success) setCenter(d); }).catch(() => {});
  }, [user]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  const staff = user.role === "DIAGNOSTIC_STAFF";
  const c = center?.diagnostic;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null);
    if (nw !== cf) return setMsg({ ok: false, t: "New password and confirmation do not match" });
    setBusy(true);
    try {
      const r = await fetch("/api/user/change-password", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: cur, newPassword: nw }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.message || "Could not change password");
      setMsg({ ok: true, t: "Password updated successfully" }); setCur(""); setNw(""); setCf("");
    } catch (er: any) { setMsg({ ok: false, t: er.message || "Could not change password" }); }
    setBusy(false);
  };

  const links = [
    { href: "/diagnostic/settings", icon: Palette, label: "Branding", sub: "Logo, colors and public page look" },
    { href: "/diagnostic/letterhead", icon: FileText, label: "Letterhead", sub: "Header and footer on printed reports" },
    { href: "/diagnostic/payment-setup", icon: CreditCard, label: "Payment Setup", sub: "Online payment methods" },
    { href: "/diagnostic/signers", icon: BadgeCheck, label: "Signatories", sub: "Who signs the reports" },
    { href: "/diagnostic/staff", icon: Users, label: "Staff", sub: "Accounts and permissions" },
    { href: "/diagnostic/branches", icon: Building2, label: "Branches", sub: "Branch add, switch ar per-branch report" },
  ].filter((l) => hrefs.has(l.href));

  return (
    <div className="mx-auto max-w-[1230px] space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-8 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)]">
        <Settings2 size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
        <div className="relative"><p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p><h1 className="mt-1 text-[30px] font-black tracking-tight">Settings</h1><p className="mt-1 text-sm text-blue-100">Your account, your center details and password.</p></div>
      </div>

      <div className="grid gap-5 min-[900px]:grid-cols-2">
        <Card title="My Account" sub="Sign-in details" icon={UserRound}>
          <div className="mb-4 flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-600 text-2xl font-black text-white shadow-lg shadow-blue-500/30">{(user.name || "?").trim().charAt(0).toUpperCase()}</span>
            <div><p className="text-lg font-black text-slate-900">{user.name}</p><span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700"><ShieldCheck size={13} />{staff ? "Staff" : "Owner"}</span></div>
          </div>
          <div className="space-y-2.5"><Row icon={Mail} label="Email" value={user.email} /><Row icon={Phone} label="Phone" value={user.phone} /></div>
        </Card>

        <Card title="Change Password" sub="Use a strong password you don't use elsewhere" icon={KeyRound}>
          <form onSubmit={submit} className="space-y-3">
            {[["Current password", cur, setCur, "current-password"], ["New password", nw, setNw, "new-password"], ["Confirm new password", cf, setCf, "new-password"]].map(([l, v, set, ac]: any) => (
              <label key={l} className="block"><span className="mb-1 block text-xs font-bold text-slate-600">{l}</span>
                <input type={show ? "text" : "password"} autoComplete={ac} value={v} onChange={(e) => set(e.target.value)} required className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" /></label>
            ))}
            <div className="flex items-center justify-between pt-1">
              <button type="button" onClick={() => setShow(!show)} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800">{show ? <EyeOff size={14} /> : <Eye size={14} />}{show ? "Hide" : "Show"} passwords</button>
              <button disabled={busy || !cur || !nw || !cf} className="h-11 rounded-full bg-gradient-to-r from-blue-600 to-cyan-600 px-7 text-sm font-black text-white shadow-md shadow-blue-500/30 transition hover:brightness-110 disabled:opacity-50">{busy ? "Saving…" : "Update Password"}</button>
            </div>
            {msg && <p className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{msg.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}{msg.t}</p>}
          </form>
        </Card>
      </div>

      <Card title="Center Details" sub="As registered on Tshastho" icon={Building2}>
        {!c ? <div className="h-24 animate-pulse rounded-2xl bg-slate-50" /> : (
          <div className="grid gap-3 min-[900px]:grid-cols-3">
            <Row icon={Building2} label="Center name" value={c.centerName} />
            <Row icon={MapPin} label="Address" value={[c.address, c.area, c.city].filter(Boolean).join(", ")} />
            <Row icon={Phone} label="Phone" value={c.phone} />
            <Row icon={Mail} label="Email" value={c.email} />
            <Row icon={Clock} label="Opening hours" value={c.openTime || c.closeTime ? `${c.openTime || "—"} – ${c.closeTime || "—"}` : ""} />
            <Row icon={ShieldCheck} label="Trade / DGHS license" value={[c.tradeLicense, c.dghsRegNo || c.dghsLicense].filter(Boolean).join(" · ")} />
          </div>
        )}
        {center?.counts && <div className="mt-4 flex flex-wrap gap-2.5">{[["Tests", center.counts.tests], ["Packages", center.counts.packages], ["Staff", center.counts.staff], ["Branches", center.counts.branches]].map(([l, v]: any) => <span key={l} className="rounded-full bg-slate-50 px-4 py-1.5 text-xs font-bold text-slate-600">{l} <b className="ml-1 text-blue-700">{v}</b></span>)}</div>}
      </Card>

      {links.length > 0 && (
        <Card title="Manage" sub="More center settings" icon={Settings2}>
          <div className="grid grid-cols-2 gap-3 min-[900px]:grid-cols-5">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="group rounded-2xl border border-slate-100 p-4 transition hover:-translate-y-0.5 hover:border-blue-100 hover:shadow-lg">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-white shadow-md"><l.icon size={20} /></span>
                <p className="mt-3 flex items-center gap-1 text-[14px] font-black text-slate-900">{l.label}<ArrowRight size={13} className="opacity-0 transition group-hover:opacity-100" /></p>
                <p className="mt-0.5 text-xs text-slate-500">{l.sub}</p>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
