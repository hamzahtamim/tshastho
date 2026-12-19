"use client";
import Link from "next/link";
import { BadgeCheck, ChevronRight, Droplet, MapPin, Phone } from "lucide-react";
import { GROUPS } from "@/lib/bd-locations";
import { STATUS_TILE, ago, hoursText, joinAddr, stockStale } from "@/lib/blood-bank-ui";

/** Premium bank card: home/directory/detail-e ek-i full address, stale badge shoho. */
export default function BankCard({ bank: b, group, tr, single }: {
  bank: any; group?: string; tr: (k: string, f: string) => string; single?: boolean;
}) {
  const address = joinAddr(b.address, b.area, b.district);
  const stale = stockStale(b.stockUpdatedAt);
  const have = GROUPS.filter((g) => b.stock?.[g.v] && b.stock[g.v] !== "OUT").length;
  return (
    <article className={`snap-start shrink-0 ${single ? "w-full" : "w-72"} md:w-auto bg-white rounded-3xl border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-4 flex flex-col`}>
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-rose-700 flex items-center justify-center shrink-0 shadow-md shadow-red-200">
          <Droplet size={22} className="text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-extrabold text-slate-900 flex items-start gap-1 break-words">{b.name}<BadgeCheck size={16} className="text-blue-500 shrink-0 mt-0.5" /></p>
          {address && (
            <p className="text-sm text-slate-500 flex items-start gap-1 mt-0.5">
              <MapPin size={13} className="shrink-0 mt-0.5" /><span className="break-words">{address}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${b.isOpen ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${b.isOpen ? "bg-emerald-500" : "bg-slate-400"}`} />
              {b.isOpen ? hoursText(b) : tr("bb.closedNow", "Closed now")}
            </span>
            <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${stale ? "bg-amber-100 text-amber-800" : "bg-slate-50 text-slate-400"}`}>
              {tr("bb.stockActivity", "Stock")} {ago(b.stockUpdatedAt)}{stale ? ` · ${tr("bb.callConfirm", "call to confirm")}` : ""}
            </span>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5 mt-3">
        {GROUPS.map((g) => (
          <div key={g.v} className={`rounded-lg border py-1.5 text-center ${STATUS_TILE[b.stock?.[g.v] || "OUT"]} ${group === g.v ? "ring-2 ring-red-400" : ""}`}>
            <p className="text-xs font-extrabold leading-none"><bdi dir="ltr">{g.l}</bdi></p>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-400 mt-2">{have} {tr("bb.of8", "of 8 blood groups in stock")}</p>
      <div className="grid grid-cols-2 gap-2 pt-3 mt-auto">
        <a href={`tel:${b.phone}`} className="flex items-center justify-center gap-1.5 bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm shadow-md shadow-emerald-200 active:scale-95 transition"><Phone size={15} />{tr("bb.call", "Call")}</a>
        <Link href={`/blood-bank/banks/${b.id}`} className="flex items-center justify-center gap-1 bg-white border border-slate-200 text-slate-800 font-bold py-3 rounded-xl text-sm active:scale-95 transition">{tr("bb.details", "View details")}<ChevronRight data-rtl-flip="" size={15} /></Link>
      </div>
    </article>
  );
}
