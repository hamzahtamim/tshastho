// Tshastho: HR letter print page (hr/letter/[id]) er screen toolbar style (letter body/print layout ekdom bodlay na).
// Chalan: cd /workspaces/tshastho && node patch-letter-toolbar.js
const fs = require("fs");
const F = "src/app/diagnostic/hr/letter/[id]/page.tsx";
const CARD = "rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";
if (!fs.existsSync(F)) { console.error("Pai nai: " + F + " (project root theke chalan)"); process.exit(1); }
let s = fs.readFileSync(F, "utf8");
if (s.includes("p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden")) { console.log("Age-i kora hoyeche"); process.exit(0); }
let n = 0; const miss = [];
const rep = (a, b, label) => { if (s.includes(a)) { s = s.replace(a, () => b); n++; return true; } miss.push(label); return false; };
const hasBack = rep('import { Printer } from "lucide-react";', 'import { Printer, ArrowLeft } from "lucide-react";', "lucide import");
const back = hasBack ? '<button onClick={() => window.history.back()} className="flex items-center gap-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"><ArrowLeft size={14} /> Back</button>' : "";
rep('className="mx-auto mb-3 flex max-w-[800px] items-center justify-end print:hidden">',
  `className="mx-auto mb-3 flex max-w-[800px] flex-wrap items-center ${hasBack ? "justify-between" : "justify-end"} gap-2 ${CARD} print:hidden">${back}`, "toolbar wrapper");
rep('className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-2 text-sm font-bold text-white shadow"',
  'className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-5 py-2 text-sm font-bold text-white shadow"', "print button");
if (!n) { console.error("Kichu milchhe na, kichu bodlayni."); process.exit(1); }
const BK = "/tmp/before-letter-" + Date.now(); fs.mkdirSync(BK, { recursive: true });
fs.copyFileSync(F, BK + "/page.tsx"); fs.writeFileSync(F, s);
console.log("Bodlalam: " + F + " (" + n + "/3 ta style)");
miss.forEach((m) => console.log("  Milchhe na (chhere dilam): " + m));
console.log("Backup: " + BK + "\nHoyeche. Letter body/print layout bodlayni.");
