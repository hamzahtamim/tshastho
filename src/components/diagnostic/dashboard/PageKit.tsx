"use client";
import type { ReactNode, ComponentType } from "react";

export const CARD = "rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";

export function PageHead({ title, sub, icon: Icon, children }: { title: string; sub?: ReactNode; icon: ComponentType<any>; children?: ReactNode }) {
  return (
    <div className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2a78] via-[#0d3fa8] to-[#1383c9] px-6 py-7 text-white shadow-[0_20px_50px_-15px_rgba(10,42,120,.6)] min-[900px]:px-8">
      <Icon size={160} strokeWidth={0.8} className="pointer-events-none absolute -bottom-6 right-6 text-white/10" />
      <div className="relative min-w-0">
        <p className="text-[11px] font-black uppercase tracking-[.2em] text-cyan-200">Diagnostic Panel</p>
        <h1 className="mt-1 text-[28px] font-black tracking-tight">{title}</h1>
        {sub && <p className="mt-1 max-w-xl text-sm text-blue-100">{sub}</p>}
      </div>
      {children && <div className="relative flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export type Tile = { l: string; v: ReactNode; ic: ComponentType<any>; c: string; bg: string };
export const TONES = {
  blue: ["from-blue-500 to-blue-600", "from-blue-50 to-white"],
  green: ["from-emerald-400 to-teal-500", "from-emerald-50 to-white"],
  rose: ["from-rose-400 to-pink-500", "from-rose-50 to-white"],
  amber: ["from-amber-400 to-orange-500", "from-amber-50 to-white"],
  slate: ["from-slate-400 to-slate-500", "from-slate-50 to-white"],
  violet: ["from-violet-500 to-fuchsia-500", "from-violet-50 to-white"],
};

export function Tiles({ items }: { items: { l: string; v: ReactNode; ic: ComponentType<any>; tone: keyof typeof TONES }[] }) {
  return (
    <div className={`grid gap-3 min-[900px]:gap-4 ${items.length === 4 ? "grid-cols-2 min-[900px]:grid-cols-4" : "grid-cols-3"}`}>
      {items.map((t) => (
        <div key={t.l} className={`flex ${items.length === 4 ? "items-center" : "flex-col items-start"} gap-2 rounded-3xl border border-white bg-gradient-to-br ${TONES[t.tone][1]} p-3.5 shadow-[0_10px_40px_-12px_rgba(15,23,42,.12)] min-[900px]:flex-row min-[900px]:items-center min-[900px]:gap-3 min-[900px]:p-4`}>
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg min-[900px]:h-[50px] min-[900px]:w-[50px] min-[900px]:rounded-2xl ${TONES[t.tone][0]}`}><t.ic size={21} /></span>
          <div className="min-w-0"><p className="text-[11px] font-bold leading-tight text-slate-600 min-[900px]:text-[12px]">{t.l}</p><p className="text-[19px] font-black leading-tight text-slate-900 min-[900px]:text-[24px]">{t.v}</p></div>
        </div>
      ))}
    </div>
  );
}

export function Sheet({ title, children, onClose, wide }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm md:items-center md:p-3" onClick={onClose}>
      <div className={`max-h-[90vh] w-full overflow-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl md:rounded-3xl ${wide ? "max-w-3xl" : "max-w-md"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-2"><h3 className="font-black">{title}</h3><button onClick={onClose} className="rounded-full px-2 py-1 text-slate-500 hover:bg-slate-100">✕</button></div>
        <div className="space-y-2">{children}</div>
      </div>
    </div>
  );
}
