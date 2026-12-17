// Tshastho: Payslip (hr/payslip/[id]) page-er screen toolbar-er style (print layout ekdom bodlay na).
// Chalan: cd /workspaces/tshastho && node patch-payslip-toolbar.js
const fs = require("fs");
const F = "src/app/diagnostic/hr/payslip/[id]/page.tsx";
const CARD = "rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";
const R = [
  ['className="mx-auto mb-3 flex max-w-[800px] items-center justify-between print:hidden"', `className="mx-auto mb-3 flex max-w-[800px] flex-wrap items-center justify-between gap-2 ${CARD} print:hidden"`],
  ['className="flex items-center gap-1 text-sm font-semibold text-blue-600"><ArrowLeft size={14} /> Back</Link>', 'className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-4 py-2 text-sm font-bold text-white shadow"><ArrowLeft size={14} /> Back</Link>'],
  ['className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"', 'className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold"'],
  ['className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-blue-600 to-teal-500 px-4 py-2 text-sm font-bold text-white"', 'className="flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0d3fa8] to-[#1383c9] px-4 py-2 text-sm font-bold text-white shadow"'],
  ['className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white"', 'className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-bold text-white"'],
  ['className="rounded-xl bg-slate-700 px-4 py-2 text-sm font-bold text-white"', 'className="rounded-full bg-slate-700 px-4 py-2 text-sm font-bold text-white"'],
];
if (!fs.existsSync(F)) { console.error("Pai nai: " + F + " (project root theke chalan)"); process.exit(1); }
let s = fs.readFileSync(F, "utf8");
if (s.includes("p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden")) { console.log("Age-i kora hoyeche"); process.exit(0); }
let n = 0; const miss = [];
for (const [a, b] of R) { if (s.includes(a)) { s = s.replace(a, () => b); n++; } else miss.push(a.slice(0, 70)); }
if (!n) { console.error("Kichu milchhe na, kichu bodlayni."); process.exit(1); }
const BK = "/tmp/before-payslip-" + Date.now(); fs.mkdirSync(BK, { recursive: true });
fs.copyFileSync(F, BK + "/page.tsx"); fs.writeFileSync(F, s);
console.log("Bodlalam: " + F + " (" + n + "/" + R.length + " ta style)");
miss.forEach((m) => console.log("  Milchhe na (chhere dilam): " + m));
console.log("Backup: " + BK + "\nHoyeche. Print layout bodlayni.");
