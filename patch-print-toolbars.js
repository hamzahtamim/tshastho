// Tshastho: Memo ar Report page-er screen toolbar-er style (print layout ekdom bodlay na).
// Chalan: cd /workspaces/tshastho && node patch-print-toolbars.js
const fs = require("fs");
const GRAD = "bg-gradient-to-r from-[#0d3fa8] to-[#1383c9]";
const CARD = "rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]";
const JOBS = [
  {
    f: "src/app/diagnostic/orders/[id]/memo/page.tsx",
    r: [
      ['className="mb-4 flex flex-wrap items-center gap-2 print:hidden"', `className="mb-4 flex flex-wrap items-center gap-2 ${CARD} print:hidden"`],
      ['`rounded-lg px-3 py-1.5 text-sm font-semibold ${on ? "bg-orange-600 text-white" : "bg-white border border-slate-300 text-slate-700"}`', '`rounded-full px-4 py-1.5 text-sm font-semibold ${on ? "' + GRAD + ' text-white shadow" : "bg-white border border-slate-300 text-slate-700"}`'],
      ['className="rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-bold text-white"', `className="rounded-full ${GRAD} px-5 py-1.5 text-sm font-bold text-white shadow"`],
      ['className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700"', 'className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700"', true],
    ],
  },
  {
    f: "src/app/diagnostic/orders/[id]/report/page.tsx",
    r: [
      ['className="print:hidden mb-4 flex flex-wrap gap-2"', `className="print:hidden mb-4 flex flex-wrap items-center gap-2 ${CARD}"`],
      ['className={ui.btn}>Print report</button>', 'className={ui.btn + " !rounded-full"}>Print report</button>'],
      ['className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm"', 'className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm"'],
    ],
  },
];
const out = [];
for (const j of JOBS) {
  if (!fs.existsSync(j.f)) { console.error("Pai nai: " + j.f + " (project root theke chalan)"); process.exit(1); }
  let s = fs.readFileSync(j.f, "utf8");
  if (s.includes("shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)] print:hidden") || s.includes("p-3 shadow-[0_10px_40px_-12px_rgba(15,23,42,.10)]\"")) { console.log("Age-i kora hoyeche: " + j.f); continue; }
  for (const [a, b, all] of j.r) {
    if (!s.includes(a)) { console.error("Milchhe na (kichu bodlayni): " + j.f + "\n  khujchilam: " + a); process.exit(1); }
    s = all ? s.split(a).join(b) : s.replace(a, () => b);
  }
  out.push([j.f, s]);
}
const stamp = Date.now();
const BK = "/tmp/before-print-" + stamp; fs.mkdirSync(BK, { recursive: true });
for (const [f, s] of out) { fs.copyFileSync(f, BK + "/" + f.replace(/[\/\[\]]/g, "_")); fs.writeFileSync(f, s); console.log("Bodlalam: " + f); }
if (out.length) console.log("Backup: " + BK);
console.log(out.length ? "\nHoyeche. Print layout bodlayni." : "\nKichu korar nei.");
