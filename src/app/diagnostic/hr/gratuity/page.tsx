"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { ui } from "@/lib/diagnostic/ui";
import { PageHead, Tiles, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { ArrowLeft, Loader2, Landmark, Users, BadgeCheck } from "lucide-react";

const money = (n: number) => "৳ " + Number(n || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });

export default function GratuityPage() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF"]);
  const [d, setD] = useState<any>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!user) return;
    fetch("/api/diagnostic/hr/gratuity", { credentials: "include" })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => (ok ? setD(j) : setMsg(j.message || "Load hoyni")))
      .catch(() => setMsg("Load hoyni"));
  }, [user]);

  if (loading || !user) return <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHead title="Gratuity" sub="Service year onujayi joma hoa gratuity-r hisab" icon={Landmark}>
        <Link href="/diagnostic/hr" className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2a78] shadow-lg"><ArrowLeft size={15} /> HR</Link>
      </PageHead>
      {d && (
        <Tiles items={[
          { l: "Mot gratuity dayitto (eligible staff)", v: money(d.total), ic: Landmark, tone: "blue" },
          { l: "Eligible staff", v: (d.rows || []).filter((r: any) => r.eligible).length, ic: BadgeCheck, tone: "green" },
          { l: "Total staff", v: (d.rows || []).length, ic: Users, tone: "slate" },
        ]} />
      )}
      {msg && <div className={CARD + " text-sm text-rose-600"}>{msg}</div>}
      {d && !d.enabled && <div className={CARD + " text-sm text-amber-700"}>Gratuity is currently disabled. Enable it in HR Policy to see eligible staff amounts.</div>}
      {d && d.enabled && <div className="rounded-2xl bg-blue-50 px-4 py-3 text-xs font-semibold text-slate-600">Rule: {d.afterYears} years of service to be eligible, then {d.daysPerYear} days of basic per full year. (Eta ekta hisab, final amount-er age ain/chukti milie nin.)</div>}

      <div className="space-y-2">
        {d?.rows?.length === 0 && <div className={CARD + " text-sm text-slate-500"}>No staff</div>}
        {d?.rows?.map((r: any) => (
          <div key={r.staffId} className={CARD + " flex items-start justify-between gap-3 !p-4"}>
            <div className="min-w-0">
              <div className="font-black text-sm">{r.name} <span className="text-xs font-bold text-slate-400">{r.status}</span></div>
              <div className="text-xs text-slate-500">
                {r.joinDate ? "Join " + r.joinDate : "No join date"}{r.exitDate ? " · Exit " + r.exitDate : ""}
              </div>
              <div className="text-xs text-slate-500">Service {r.years.toFixed(1)} bochor ({r.fullYears} full) · Basic {money(r.basic)}</div>
            </div>
            <div className="text-right shrink-0">
              <div className={"font-black " + (r.eligible ? "text-emerald-700" : "text-slate-400")}>{r.eligible ? money(r.amount) : "-"}</div>
              <div className="text-[11px] text-slate-400">{r.eligible ? "Eligible" : r.joinDate ? "Not yet" : "Add the join date in the profile"}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
