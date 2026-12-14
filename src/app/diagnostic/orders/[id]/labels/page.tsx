"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Barcode from "react-barcode";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { PageHead, CARD } from "@/components/diagnostic/dashboard/PageKit";
import { Tag, Printer } from "lucide-react";

const SIZES: Record<string, { w: number; h: number; label: string }> = {
  "50x30": { w: 50, h: 30, label: "50 x 30 mm" },
  "38x25": { w: 38, h: 25, label: "38 x 25 mm" },
  "70x40": { w: 70, h: 40, label: "70 x 40 mm" },
};

const sel = "rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500";

export default function Labels() {
  const { user, loading } = useRequireAuth(["DIAGNOSTIC_OWNER", "DIAGNOSTIC_STAFF", "SUPER_ADMIN"]);
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState("");
  const [size, setSize] = useState("50x30");
  const [mode, setMode] = useState<"item" | "order">("item");
  const [copies, setCopies] = useState(1);
  const [off, setOff] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!user) return;
    fetch(`/api/diagnostic/orders/${id}?memo=1`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => (d.success ? setData(d) : setErr(d.message || "Failed")))
      .catch(() => setErr("Failed to load"));
  }, [user, id]);

  const o = data?.order;
  const sz = SIZES[size];
  const labels = useMemo(() => {
    if (!o) return [] as { key: string; tests: string }[];
    const items = (o.items || []).filter((i: any) => !off[i.id]);
    const base = mode === "order"
      ? [{ key: "all", tests: items.map((i: any) => i.testCode).join(", ") }]
      : items.map((i: any) => ({ key: i.id, tests: `${i.testCode} · ${i.testName}` }));
    return base.flatMap((b: any) => Array.from({ length: Math.max(1, copies) }, (_, n) => ({ ...b, key: b.key + "-" + n })));
  }, [o, off, mode, copies]);

  if (loading || !user) return <p className="p-6 text-slate-500">Loading...</p>;
  if (err) return <p className="p-6 text-red-600">{err}</p>;
  if (!o) return <p className="p-6 text-slate-500">Loading...</p>;

  const p = o.patient || {};
  const when = new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  const ageTxt = p.age != null ? `${p.age}${p.ageUnit || "Y"}` : "";

  return (
    <div>
      <style>{`@media print { @page { size: ${sz.w}mm ${sz.h}mm; margin: 0 } body { background: #fff !important } .lb { page-break-after: always; border: none !important } }`}</style>
      <div className="mb-4 space-y-4 print:hidden">
        <PageHead title="Sample labels" sub={<>Memo {o.orderNo}</>} icon={Tag}>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-black text-[#0a2a78] shadow-lg"><Printer size={15} /> Print</button>
        </PageHead>
        <div className={CARD + " space-y-3"}>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <select value={size} onChange={(e) => setSize(e.target.value)} className={sel}>
              {Object.entries(SIZES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <select value={mode} onChange={(e) => setMode(e.target.value as any)} className={sel}>
              <option value="item">Prottek test-e 1ta</option>
              <option value="order">Order-e 1ta (sob test)</option>
            </select>
            <label className="flex items-center gap-2 font-semibold text-slate-600">Copy <input type="number" min={1} max={10} value={copies} onChange={(e) => setCopies(+e.target.value || 1)} className="w-16 rounded-full border border-slate-200 px-3 py-1.5 text-center" /></label>
          </div>
          {mode === "item" && (
            <div className="flex flex-wrap gap-1.5">
              {(o.items || []).map((i: any) => (
                <button key={i.id} onClick={() => setOff({ ...off, [i.id]: !off[i.id] })} className={"rounded-full px-3 py-1 text-xs font-bold " + (off[i.id] ? "bg-slate-100 text-slate-400 line-through" : "bg-teal-600 text-white")}>{i.testCode}</button>
              ))}
            </div>
          )}
          <div className="text-xs text-slate-500">Sticker printer-e (Zebra/TSC/Xprinter) label size set kore Print dao. Barcode = Order No ({o.orderNo}).</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 print:block">
        {labels.map((l: any) => (
          <div key={l.key} className="lb overflow-hidden rounded border border-slate-300 bg-white p-1 text-black" style={{ width: `${sz.w}mm`, height: `${sz.h}mm`, fontSize: 9, lineHeight: 1.15 }}>
            <div className="flex justify-between font-bold"><span className="truncate">{p.name}</span><span>{[ageTxt, String(p.gender || "").slice(0, 1).toUpperCase()].filter(Boolean).join("/")}</span></div>
            <div className="flex justify-center"><Barcode value={o.orderNo} width={1.2} height={Math.round(sz.h * 0.9 * 0.9) - 6 > 14 ? Math.round(sz.h * 0.9) - 16 : 14} fontSize={9} margin={0} displayValue /></div>
            <div className="truncate">{l.tests}</div>
            <div className="text-[8px] text-slate-600">{when}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
