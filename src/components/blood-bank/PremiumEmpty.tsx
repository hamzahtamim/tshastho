"use client";
import Link from "next/link";
import { Droplet } from "lucide-react";

export default function PremiumEmpty({ title, sub, href, actionLabel, onAction }: {
  title: string; sub?: string; href?: string; actionLabel?: string; onAction?: () => void;
}) {
  const btn = "inline-block mt-4 bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md shadow-red-200 active:scale-95 transition";
  return (
    <div className="text-center py-12 px-5 bg-gradient-to-b from-red-50/80 via-white to-white rounded-3xl border border-red-100 shadow-sm">
      <div className="mx-auto mb-3 w-16 h-16 rounded-[1.25rem] bg-white shadow-md shadow-red-100 flex items-center justify-center">
        <Droplet className="text-red-500" size={30} />
      </div>
      <p className="font-extrabold text-slate-800">{title}</p>
      {sub && <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">{sub}</p>}
      {actionLabel && (href
        ? <Link href={href} className={btn}>{actionLabel}</Link>
        : onAction && <button type="button" onClick={onAction} className={btn}>{actionLabel}</button>)}
    </div>
  );
}
