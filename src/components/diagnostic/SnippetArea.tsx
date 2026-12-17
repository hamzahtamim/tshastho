"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import ReportImages from "./ReportImages";
import ImagingTools from "./ImagingTools";
import TemplatePanel from "./TemplatePanel";

export type Snip = { id: string; code: string; title: string; body: string; modality: string; category?: string | null; scope?: string; mine?: boolean };
let CACHE: Snip[] | null = null;
let PENDING: Promise<Snip[]> | null = null;
function loadSnips(force = false): Promise<Snip[]> {
  if (force) CACHE = null;
  if (CACHE) return Promise.resolve(CACHE);
  if (!PENDING || force)
    PENDING = fetch("/api/diagnostic/snippets")
      .then((r) => r.json())
      .then((j) => (CACHE = (j.rows || []) as Snip[]))
      .catch(() => [] as Snip[])
      .then((x) => { PENDING = null; return x; });
  return PENDING;
}

const FEMALE = new Set(["ut", "ov", "fib", "ob1"]);
const MALE = new Set(["pro", "bph"]);
const ABD = ["liv", "gb", "cbd", "pan", "spl", "rk", "lk", "bl", "pro", "ut", "ov", "asc"];
const TABS = ["ALL", "USG", "ECHO", "CT", "MRI", "XRAY"];
const NUM = "\\d+(?:\\.\\d+)?";
const MEAS = new RegExp(`(^|\\s);?([A-Za-z0-9_.\\-]{1,24})(?::|\\s+)(${NUM}(?:\\s*[x×*]\\s*${NUM})*)$`);

const fillNums = (b: string, nums: string[]) => { let k = 0; return b.replace(/\[__\]/g, (m) => (k < nums.length ? nums[k++] : m)); };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default function SnippetArea({ value, onChange, className, placeholder, rows = 5, vars, sex, ageLabel, itemId, showImages, testId }: {
  value: string; onChange: (v: string) => void; className?: string; placeholder?: string; rows?: number; vars?: Record<string, any>; sex?: string | null; ageLabel?: string | null; itemId?: string | null; showImages?: boolean; testId?: string | null;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [raw, setRaw] = useState<Snip[]>(CACHE || []);
  const [caret, setCaret] = useState(0);
  const [hide, setHide] = useState(false);
  const [panel, setPanel] = useState(false);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("ALL");
  const [mine, setMine] = useState({ code: "", title: "" });
  const [note, setNote] = useState("");
  const [prior, setPrior] = useState<any[] | null>(null);
  const [showPrior, setShowPrior] = useState(false);
  const [tools, setTools] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const [rec, setRec] = useState(false);
  const [vlang, setVlang] = useState("en-US");
  const recRef = useRef<any>(null);
  useEffect(() => { let on = true; loadSnips().then((r) => on && setRaw(r)); return () => { on = false; }; }, []);
  const snips = useMemo(() => [...raw].sort((a, b) => Number(!!b.mine) - Number(!!a.mine)), [raw]);

  const sx = String(sex || "").toUpperCase();
  const male = sx.startsWith("M");
  const female = sx.startsWith("F");

  const wrapSel = () => {
    const el = ref.current;
    if (!el) return;
    const a = el.selectionStart ?? value.length;
    const z = el.selectionEnd ?? a;
    const sel = value.slice(a, z);
    const v = value.slice(0, a) + "**" + sel + "**" + value.slice(z);
    onChange(v);
    const pos = sel ? z + 4 : a + 2;
    setTimeout(() => { try { el.focus(); el.setSelectionRange(pos, pos); } catch {} }, 0);
  };

  const fill = (b: string) =>
    b.replace(/\{\{(\w+)\}\}/g, (_m, k) => (vars && vars[k] != null ? String(vars[k]) : k === "date" ? new Date().toLocaleDateString("en-GB") : ""));

  const tok = useMemo(() => {
    const before = value.slice(0, caret);
    const m = before.match(/(^|\s)([;\/]?)([A-Za-z0-9_.\-]{1,24})$/);
    if (!m) return null;
    return { start: before.length - (m[2].length + m[3].length), prefix: m[2], text: m[3] };
  }, [value, caret]);

  const matches = useMemo(() => {
    if (!tok || hide) return [] as Snip[];
    const t = tok.text.toLowerCase();
    if (!tok.prefix && t.length < 2) return [] as Snip[];
    const ex: Snip[] = [], pre: Snip[] = [], ti: Snip[] = [];
    for (const s of snips) {
      const c = s.code.toLowerCase();
      if (c === t) ex.push(s);
      else if (c.startsWith(t)) pre.push(s);
      else if (t.length >= 3 && s.title.toLowerCase().includes(t)) ti.push(s);
    }
    return [...ex, ...pre, ...ti].slice(0, 6);
  }, [tok, snips, hide]);

  function put(base: string, body: string, from: number, to: number) {
    const txt = fill(body);
    onChange(base.slice(0, from) + txt + base.slice(to));
    const i = txt.indexOf("[__]");
    const pos = from + (i >= 0 ? i : txt.length);
    setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(pos, pos + (i >= 0 ? 4 : 0));
      setCaret(pos);
    }, 0);
    setHide(false);
  }
  const expand = (s: Snip) => { if (tok) put(value, s.body, tok.start, caret); };
  function insertText(txt: string) {
    const pos = ref.current ? ref.current.selectionStart : value.length;
    const before = value.slice(0, pos);
    put(value, (before && !before.endsWith("\n") ? "\n" : "") + txt, pos, pos);
  }
  function jump(from: number) {
    let i = value.indexOf("[__]", from);
    if (i < 0) i = value.indexOf("[__]");
    if (i < 0) return false;
    ref.current?.setSelectionRange(i, i + 4);
    return true;
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "F3" && matches[0] && tok) { e.preventDefault(); expand(matches[0]); return; }
    if (e.key === "Tab" && !e.shiftKey) {
      if (matches[0] && tok && (tok.prefix || matches[0].code.toLowerCase() === tok.text.toLowerCase())) { e.preventDefault(); expand(matches[0]); return; }
      if (value.includes("[__]")) { e.preventDefault(); jump(e.currentTarget.selectionEnd); return; }
    }
    if (e.key === "F2") { e.preventDefault(); jump(e.currentTarget.selectionEnd); return; }
    if (e.key === " " && e.ctrlKey) { e.preventDefault(); setPanel(true); return; }
    if (e.key === "Escape") setHide(true);
  }

  function onText(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const v = e.target.value;
    const pos = e.target.selectionStart ?? v.length;
    if (v.length === value.length + 1 && v[pos - 1] === " ") {
      const before = v.slice(0, pos - 1);
      // measurement: "rk 98x45 " or ";rk:98x45 "
      const mm = before.match(MEAS);
      if (mm) {
        const s = snips.find((x) => x.code.toLowerCase() === mm[2].toLowerCase() && x.body.includes("[__]"));
        if (s) {
          const nums = mm[3].split(/[x×*]/).map((x) => x.trim());
          const start = before.length - (mm[0].length - mm[1].length);
          put(v, fillNums(s.body, nums), start, pos);
          return;
        }
      }
      // ;code + Space
      const m = before.match(/(^|\s);([A-Za-z0-9_.\-]{1,24})$/);
      const s = m && snips.find((x) => x.code.toLowerCase() === m[2].toLowerCase());
      if (m && s) { put(v, s.body, before.length - m[2].length - 1, pos); return; }
    }
    onChange(v); setCaret(pos); setHide(false);
  }

  function normalAll() {
    const lines = ABD.map((c) => snips.find((s) => s.code === c && s.modality === "USG"))
      .filter((s): s is Snip => !!s)
      .filter((s) => !(MALE.has(s.code) && !male) && !(FEMALE.has(s.code) && !female))
      .map((s) => s.body);
    if (!lines.length) { setNote("Starter library is not loaded (owner: Snippets page)"); return; }
    insertText(lines.join("\n"));
  }

  function autoImpression() {
    const t = value.toLowerCase();
    const lines: string[] = [];
    const add = (x: string) => { const k = x.trim().toLowerCase(); if (k && !lines.some((l) => l.toLowerCase() === k)) lines.push(x.trim()); };
    for (const s of snips.filter((x) => x.category === "ABN")) {
      const pre = s.body.split("[__]")[0].trim().toLowerCase();
      if (pre.length >= 15 && t.includes(pre.slice(0, 60))) {
        const m = s.body.match(/suggestive of ([^.]+)\./i);
        add(m ? m[1].replace(/\[__\]/g, "").trim() : s.title);
      }
    }
    for (const m of value.matchAll(/suggestive of ([^.\n]+)\./gi)) add(m[1].replace(/\[__\]/g, "").trim());
    const idx = value.search(/\n?\s*IMPRESSION\s*:/i);
    const base = (idx >= 0 ? value.slice(0, idx) : value).trimEnd();
    const imp = lines.length ? "IMPRESSION:\n" + lines.map((l, i) => `${i + 1}. ${cap(l)}`).join("\n") : "IMPRESSION: No significant abnormality detected.";
    onChange(base + (base ? "\n\n" : "") + imp);
  }

  const heardRef = useRef<(t: string) => void>(() => {});
  function heard(t: string) {
    const low = t.toLowerCase().replace(/[.,!?]+$/, "").trim();
    const el = ref.current;
    if (low === "next field" || low === "next") { jump(el ? el.selectionEnd : 0); return; }
    if (low === "auto impression" || low === "impression") { autoImpression(); return; }
    const m = low.match(/^(?:insert|add|snippet)\s+(.+)$/);
    if (m) {
      const key = m[1].replace(/\s+/g, "");
      const s = snips.find((x) => x.code.toLowerCase() === key) || snips.find((x) => x.title.toLowerCase() === m[1]);
      if (s) { insertText(s.body); return; }
    }
    if (el && value.slice(el.selectionStart, el.selectionEnd) === "[__]" && /^[\d.\s]+$/.test(low)) {
      const a = el.selectionStart, n = low.replace(/\s+/g, "");
      onChange(value.slice(0, a) + n + value.slice(el.selectionEnd));
      setTimeout(() => { const e2 = ref.current; if (!e2) return; const i = e2.value.indexOf("[__]", a + n.length); if (i >= 0) { e2.focus(); e2.setSelectionRange(i, i + 4); } }, 0);
      return;
    }
    const pos = el ? el.selectionStart : value.length;
    const before = value.slice(0, pos);
    put(value, (before && !/\s$/.test(before) ? " " : "") + t, pos, pos);
  }
  heardRef.current = heard;
  function toggleVoice() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setNote("Voice input is not available in this browser (use Chrome)"); setPanel(true); return; }
    if (rec) { recRef.current?.stop(); return; }
    const r = new SR();
    r.lang = vlang; r.continuous = true; r.interimResults = false;
    r.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) heardRef.current(String(e.results[i][0].transcript).trim()); };
    r.onend = () => setRec(false);
    r.onerror = () => setRec(false);
    recRef.current = r; r.start(); setRec(true);
  }

  async function saveMine() {
    const el = ref.current;
    const sel = el && el.selectionEnd > el.selectionStart ? value.slice(el.selectionStart, el.selectionEnd) : value;
    if (!mine.code || !mine.title || !sel.trim()) return setNote("Code, title and text are required (select text, or the whole text is saved)");
    const r = await fetch("/api/diagnostic/snippets", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: mine.code, title: mine.title, body: sel, modality: tab === "ALL" ? "ANY" : tab, scope: "PERSONAL" }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setNote("❌ " + (j.message || "Error"));
    setNote("✅ Shortcut saved"); setMine({ code: "", title: "" });
    setRaw(await loadSnips(true));
  }
  async function loadPrior() {
    setShowPrior((v) => !v);
    if (prior || !itemId) return;
    const r = await fetch(`/api/diagnostic/lab/prior?itemId=${itemId}`);
    const j = await r.json().catch(() => ({}));
    setPrior(j.rows || []);
  }
  async function delMine(id: string) {
    if (!confirm("Delete this shortcut?")) return;
    await fetch(`/api/diagnostic/snippets?id=${id}`, { method: "DELETE" });
    setRaw(await loadSnips(true));
  }

  const warns = useMemo(() => {
    const w: string[] = [];
    const t = value.toLowerCase();
    if (!t.trim()) return w;
    if (male && /\b(uterus|uterine|ovar(y|ies)|endometri|fibroid|gestation|fetus|fetal|pregnan)/.test(t)) w.push("Female organ/pregnancy mentioned for a male patient");
    if (female && /\b(prostate|prostatic|seminal|testis|testes|scrot)/.test(t)) w.push("Male organ mentioned for a female patient");
    for (const org of ["kidney", "ovary", "lobe", "breast", "ureter"]) {
      const re = (side: string) => new RegExp(`${side} ${org === "ovary" ? "ovar(?:y|ies)" : org}`, "g");
      const r = (t.match(re("right")) || []).length, l = (t.match(re("left")) || []).length;
      const both = new RegExp(`both ${org === "ovary" ? "ovar(?:y|ies)" : org}`).test(t);
      if (!both && ((r > 0 && l === 0) || (l > 0 && r === 0))) w.push(`${r ? "Right" : "Left"} ${org} is mentioned, but ${r ? "Left" : "Right"} ${org} is not mentioned`);
      if (r > 1 || l > 1) w.push(`${r > 1 ? "Right" : "Left"} ${org} mentioned more than once (Right/Left mixed up?)`);
    }
    const yrs = (() => { const s = String(ageLabel || ""); const m = s.match(/(\d+)/); if (!m) return null; if (/\b(mo|month|months|day|days|d|m)\b/i.test(s) && !/y/i.test(s)) return 0; return +m[1]; })();
    if (yrs === null || yrs >= 16) {
      for (const m of value.matchAll(/(right|left) kidney measures\s*(\d+(?:\.\d+)?)\s*[x×]/gi)) { const L = +m[2]; if (L < 90 || L > 120) w.push(`${cap(m[1].toLowerCase())} kidney length ${L} mm, adult normal range 90-120 mm-er baire`); }
      for (const m of value.matchAll(/common bile duct[^.]*?\((\d+(?:\.\d+)?)\s*mm\)/gi)) if (+m[1] > 6) w.push(`CBD ${m[1]} mm (over 6 mm), may be dilated`);
      for (const m of value.matchAll(/prostate[^.]*?volume\s*(\d+(?:\.\d+)?)\s*cc[^.]*\./gi)) if (+m[1] > 25 && /normal in size/i.test(m[0])) w.push(`Prostate ${m[1]} cc (over 25 cc) but "normal in size" written`);
    }
    const ph = (value.match(/\[__\]/g) || []).length;
    if (ph) w.push(`${ph} ta fill-in [__] ekhono baki (print-e [__] chhapbe)`);
    if (t.length > 180 && !/impression|conclusion|opinion/.test(t)) w.push("Impression is missing");
    return w;
  }, [value, male, female, ageLabel]);

  const list = snips
    .filter((s) => (tab === "ALL" || s.modality === tab || s.modality === "ANY") && (!q || (s.code + " " + s.title + " " + s.modality).toLowerCase().includes(q.toLowerCase())))
    .slice(0, 40);

  return (
    <div>
      <textarea ref={ref} rows={rows} className={className} placeholder={placeholder} value={value}
        onChange={onText} onKeyDown={onKey} onSelect={(e) => setCaret(e.currentTarget.selectionStart)} />
      {matches.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {matches.map((s) => (
            <button type="button" key={s.id} onPointerDown={(e) => e.preventDefault()} onClick={() => expand(s)}
              className="rounded-full bg-gradient-to-r from-blue-600 to-teal-500 px-3 py-1 text-xs font-medium text-white shadow">
              <b>{s.code}</b> · {s.title}{s.mine ? " ★" : ""}
            </button>
          ))}
          <span className="self-center text-[10px] text-slate-400">tap / F3 / Tab</span>
        </div>
      )}
      {warns.length > 0 && (
        <div className="mt-1 space-y-0.5 rounded-xl bg-amber-50 p-2 text-xs text-amber-800">
          {warns.map((w, i) => <div key={i}>⚠ {w}</div>)}
        </div>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <button type="button" onClick={wrapSel} title="Bold + underline (red) in report" className="rounded-full border border-red-500 px-3 py-0.5 text-xs font-black text-red-700 underline">B/U</button>
        <button type="button" onClick={() => setPanel((p) => !p)} className="rounded-full border border-teal-500 px-3 py-0.5 text-xs text-teal-700">⚡ Snippets</button>
        <button type="button" onClick={autoImpression} className="rounded-full border border-blue-500 px-3 py-0.5 text-xs text-blue-700">✨ Auto impression</button>
        <button type="button" onClick={() => setTools((v) => !v)} className="rounded-full border border-violet-500 px-3 py-0.5 text-xs text-violet-700">🧮 Calculators</button>
        <button type="button" onClick={() => setTplOpen((v) => !v)} className="rounded-full border border-teal-600 px-3 py-0.5 text-xs text-teal-700">📋 Template</button>
        <button type="button" onClick={toggleVoice} className={"rounded-full border px-3 py-0.5 text-xs " + (rec ? "border-red-500 bg-red-50 text-red-600" : "border-slate-400 text-slate-700")}>{rec ? "⏹ Stop" : "🎤 Voice"}</button>
        <button type="button" onClick={() => setVlang((l) => (l === "en-US" ? "bn-BD" : "en-US"))} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px]">{vlang === "en-US" ? "EN" : "বাং"}</button>
        {itemId && <button type="button" onClick={loadPrior} className="rounded-full border border-slate-400 px-3 py-0.5 text-xs text-slate-700">🕘 Ager report</button>}
        <span className="text-[10px] text-slate-400">;code+Space · rk 98x45+Space · F3 · Tab/F2 next [__]</span>
      </div>
      {tplOpen && <TemplatePanel testId={testId} sex={sex} onInsert={insertText} />}
      {tools && <ImagingTools onInsert={insertText} />}
      {itemId && showImages && <ReportImages itemId={itemId} />}
      {showPrior && (
        <div className="mt-1 space-y-2 rounded-2xl border border-blue-200 bg-blue-50 p-2 text-xs">
          {prior === null && <div>Loading...</div>}
          {prior && prior.length === 0 && <div>No previous report of this test for this patient.</div>}
          {prior && prior.map((p: any, i: number) => (
            <div key={i} className="rounded-xl bg-white p-2">
              <div className="mb-1 flex items-center justify-between">
                <b>{new Date(p.date).toLocaleDateString("en-GB")} · #{p.orderNo}</b>
                <button type="button" onClick={() => insertText(`Comparison: Previous study dated ${new Date(p.date).toLocaleDateString("en-GB")} was reviewed.`)} className="rounded-full border border-blue-500 px-2 text-blue-700">+ Comparison line</button>
              </div>
              <div className="whitespace-pre-wrap text-slate-600">{p.text || "(no findings)"}</div>
              {p.interpretation && <div className="mt-1 whitespace-pre-wrap text-slate-800"><b>Impression:</b> {p.interpretation}</div>}
            </div>
          ))}
        </div>
      )}
      {panel && (
        <div className="mt-1 space-y-2 rounded-2xl border border-slate-200 bg-white p-2 shadow">
          <div className="flex flex-wrap gap-1">
            {TABS.map((m) => (
              <button type="button" key={m} onClick={() => setTab(m)} className={"rounded-full px-3 py-0.5 text-xs " + (tab === m ? "bg-teal-600 text-white" : "bg-slate-100")}>{m}</button>
            ))}
            {(tab === "USG" || tab === "ALL") && (
              <button type="button" onClick={normalAll} className="rounded-full bg-emerald-600 px-3 py-0.5 text-xs text-white">✅ Whole abdomen normal</button>
            )}
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search code / title..." className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm outline-none focus:border-teal-500" />
          <div className="max-h-56 space-y-1 overflow-auto">
            {list.length === 0 && <div className="p-2 text-xs text-slate-500">No snippets. Owner: load the Starter library from the Snippets page.</div>}
            {list.map((s) => (
              <div key={s.id} className="flex items-start gap-2 rounded-xl border border-slate-100 p-2 text-xs hover:border-teal-400">
                <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => insertText(s.body)} className="flex min-w-0 flex-1 items-start gap-2 text-left">
                  <span className="rounded bg-teal-50 px-1.5 py-0.5 font-bold text-teal-700">{s.code}</span>
                  <span className="min-w-0 flex-1"><b>{s.title}</b> <span className="text-slate-400">{s.modality}{s.mine ? " · ★ mine" : ""}</span><br /><span className="line-clamp-2 text-slate-500">{s.body}</span></span>
                </button>
                {s.mine && <button type="button" onClick={() => delMine(s.id)} className="text-rose-600">✕</button>}
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <div className="mb-1 text-[11px] text-slate-500">★ My shortcut: select text (or the whole text is used), then enter code + title</div>
            <div className="flex gap-1">
              <input value={mine.code} onChange={(e) => setMine({ ...mine, code: e.target.value })} placeholder="code" className="w-20 rounded-lg border px-2 py-1 text-xs" />
              <input value={mine.title} onChange={(e) => setMine({ ...mine, title: e.target.value })} placeholder="title" className="min-w-0 flex-1 rounded-lg border px-2 py-1 text-xs" />
              <button type="button" onClick={saveMine} className="rounded-lg bg-gradient-to-r from-blue-600 to-teal-500 px-3 text-xs text-white">Save</button>
            </div>
          </div>
          {note && <div className="text-xs">{note}</div>}
        </div>
      )}
    </div>
  );
}
