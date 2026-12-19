"use client";

// Premium medicine autocomplete for e-prescription (Part B).
// 1-2 letter typing -> full name + strength + generic + form + company + price.
// Debounce 150ms, AbortController (stale replies dropped), keyboard
// Up/Down/Enter/Escape, mouse/touch pick, Bangla empty/loading states.
// Talks to GET /api/doctor/medicines/search?q=...

import { useEffect, useRef, useState } from "react";
import { Pill, Search } from "lucide-react";

export type MedicineSuggestion = {
  id: string;
  name: string;
  strength: string | null;
  generic: string | null;
  form: string | null;
  company: string | null;
  brand: string | null;
  price: number | null;
  pack?: string | null;
};

export const formatTaka = (v: number | string | null | undefined): string =>
  v == null || v === "" ? "" : "৳" + Number(v).toFixed(2);

// Naam-e strength thakle select-e obosshoi fill hobe (API na dileo).
export function strengthFromName(name: string): string {
  const hit = (name || "").match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)(?:\s*\/\s*\d+(?:\.\d+)?\s*(?:ml|g|mg))?)/i);
  return hit ? hit[1].replace(/\s+/g, "") : "";
}

const FORM_MAP: Record<string, string> = {
  tablet: "Tab", capsule: "Cap", syrup: "Syr", suspension: "Syr",
  injection: "Inj", drop: "Drop", drops: "Drop", cream: "Cream",
  ointment: "Cream", inhaler: "Inhaler", suppository: "Supp",
  powder: "Powder", sachet: "Sachet", gel: "Gel", lotion: "Lotion",
  spray: "Spray", solution: "Solution", granules: "Granules",
};

export function medicineFormShort(form: string | null | undefined): string {
  if (!form) return "";
  return FORM_MAP[form.trim().toLowerCase()] || form;
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.trim().toLowerCase());
  if (!q.trim() || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-amber-200 text-slate-900 rounded-sm px-0">{text.slice(i, i + q.trim().length)}</mark>
      {text.slice(i + q.trim().length)}
    </>
  );
}

export default function MedicineAutocomplete({
  value,
  onChange,
  onPick,
  placeholder,
  inputClassName,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  onPick: (m: MedicineSuggestion) => void;
  placeholder?: string;
  inputClassName?: string;
  autoFocus?: boolean;
}) {
  const [results, setResults] = useState<MedicineSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [searched, setSearched] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const pickedRef = useRef(false);

  useEffect(() => {
    const q = value.trim();
    if (pickedRef.current) { pickedRef.current = false; return; }
    if (q.length < 1) { setResults([]); setOpen(false); setSearched(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch(`/api/doctor/medicines/search?q=${encodeURIComponent(q)}&limit=20`, {
          credentials: "include",
          signal: ctrl.signal,
        });
        const data = await res.json();
        if (ctrl.signal.aborted) return;
        setResults(Array.isArray(data.medicines) ? data.medicines : []);
        setHighlight(0);
        setSearched(true);
        setOpen(true);
      } catch {
        /* aborted or offline: doctor can still type the name manually */
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [value]);

  const pick = (m: MedicineSuggestion) => {
    pickedRef.current = true;
    setOpen(false);
    setResults([]);
    onPick({ ...m, strength: (m.strength && m.strength.trim()) || strengthFromName(m.name) || null });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => {
        const n = Math.min(h + 1, results.length - 1);
        listRef.current?.children[n]?.scrollIntoView({ block: "nearest" });
        return n;
      });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => {
        const n = Math.max(h - 1, 0);
        listRef.current?.children[n]?.scrollIntoView({ block: "nearest" });
        return n;
      });
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[highlight]) pick(results[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
      <input
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder || "ওষুধের নাম লিখুন — ১-২ অক্ষরেই আসবে (e.g. Na, Se, Pa)"}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => { if (results.length) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 200)}
        className={(inputClassName || "w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 outline-none bg-white") + " pl-10"}
      />
      {open && value.trim().length >= 1 && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          {loading && results.length === 0 ? (
            <div className="px-4 py-3.5 text-sm text-slate-500 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-blue-500 border-t-transparent animate-spin" />
              খুঁজছি…
            </div>
          ) : results.length === 0 && searched ? (
            <div className="px-4 py-3.5 text-sm text-slate-500">
              কোনো ওষুধ পাওয়া যায়নি — নামটি নিজে লিখে দিলেও চলবে।
            </div>
          ) : (
            <div ref={listRef} className="max-h-80 overflow-y-auto">
              {results.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); pick(m); }}
                  onMouseEnter={() => setHighlight(i)}
                  className={"w-full text-left px-4 py-2.5 border-b border-slate-100 last:border-0 flex items-start gap-3 " + (i === highlight ? "bg-blue-50" : "bg-white")}
                >
                  <span className="mt-0.5 w-8 h-8 shrink-0 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                    <Pill size={16} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-slate-900 truncate">
                      <Highlight text={m.name} q={value} />
                      {m.strength ? <span className="text-blue-700"> {m.strength}</span> : null}
                      {m.form ? <span className="ml-2 text-[10px] font-bold uppercase tracking-wide bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{medicineFormShort(m.form)}</span> : null}
                    </span>
                    <span className="block text-xs text-slate-500 truncate mt-0.5">
                      {[m.generic, m.company, m.pack ? "Pack: " + m.pack : null].filter(Boolean).join("  ·  ") || "—"}
                    </span>
                  </span>
                  {m.price != null && (
                    <span className="shrink-0 text-xs font-bold text-teal-700 bg-teal-50 px-2 py-1 rounded-lg">{formatTaka(m.price)}</span>
                  )}
                </button>
              ))}
            </div>
          )}
          <div className="hidden sm:flex items-center gap-3 px-4 py-1.5 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400">
            <span>↑↓ বাছুন</span><span>Enter নিন</span><span>Esc বন্ধ</span>
          </div>
        </div>
      )}
    </div>
  );
}
