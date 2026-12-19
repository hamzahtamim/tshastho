import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/guards";
import { getDiagnosticFor } from "@/lib/diagnostic/context";
export const dynamic = "force-dynamic";
// CSV columns: name,phone,age,gender,address,test,total,paid,date
// mode=preview validates + counts; mode=commit imports. Phone = patient match (merge, no duplicate).
function parseCsv(text: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const head = lines[0].split(",").map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((l, i) => {
    const cells = l.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const row: any = { _line: i + 2 };
    head.forEach((h, j) => (row[h] = cells[j] ?? ""));
    return row;
  });
}
const bdPhone = (p: string) => { const d = String(p || "").replace(/\D/g, ""); const n = d.startsWith("880") ? "0" + d.slice(3) : d; return /^01[3-9]\d{8}$/.test(n) ? n : null; };
export async function POST(req: Request) {
  const auth = await requireRole(["DIAGNOSTIC_OWNER", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const d = await getDiagnosticFor(auth.user!);
  if (!d) return NextResponse.json({ message: "Diagnostic center not found" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const rows = parseCsv(String(body.csv || ""));
  if (!rows.length) return NextResponse.json({ message: "CSV khali — template onujayi data din" }, { status: 400 });
  if (rows.length > 5000) return NextResponse.json({ message: "Ekbare sorbochcho 5000 row" }, { status: 400 });
  const errors: any[] = []; const valid: any[] = [];
  for (const r of rows) {
    const phone = bdPhone(r.phone);
    const total = Number(r.total || 0), paid = Number(r.paid || 0);
    if (!r.name || r.name.length < 2) { errors.push({ line: r._line, karon: "Name nai" }); continue; }
    if (!phone) { errors.push({ line: r._line, karon: "Phone vul (01XXXXXXXXX)" }); continue; }
    if (isNaN(total) || isNaN(paid) || total < 0 || paid < 0 || paid > total) { errors.push({ line: r._line, karon: "Hisab mile na: paid total-er beshi hote parbe na" }); continue; }
    valid.push({ ...r, phone, total, paid, due: total - paid });
  }
  const phones = [...new Set(valid.map((v) => v.phone))];
  const existing = await prisma.diagnosticPatient.findMany({ where: { diagnosticId: d.id, phone: { in: phones } }, select: { id: true, phone: true } });
  const existSet = new Set(existing.map((e) => e.phone));
  const summary = { motRow: rows.length, thik: valid.length, vul: errors.length, notunPatient: phones.filter((p) => !existSet.has(p)).length, mergePatient: phones.filter((p) => existSet.has(p)).length, motBill: valid.reduce((s, v) => s + v.total, 0), motPaid: valid.reduce((s, v) => s + v.paid, 0), motDue: valid.reduce((s, v) => s + v.due, 0) };
  if (body.mode !== "commit") return NextResponse.json({ summary, errors: errors.slice(0, 50) });
  const batch = "IMP-" + Date.now().toString(36).toUpperCase();
  let patientCount = 0, orderCount = 0;
  const byPhone = new Map(existing.map((e) => [e.phone, e.id]));
  for (const v of valid) {
    let pid = byPhone.get(v.phone);
    if (!pid) {
      const n = (await prisma.diagnosticPatient.count({ where: { diagnosticId: d.id } })) + 1;
      const p = await prisma.diagnosticPatient.create({ data: { diagnosticId: d.id, patientNo: `P-${String(n).padStart(6, "0")}`, name: v.name, phone: v.phone, age: Number(v.age) || null, gender: v.gender || null, address: v.address || null } });
      pid = p.id; byPhone.set(v.phone, pid); patientCount++;
    }
    if (v.total > 0) {
      const on = (await prisma.diagnosticOrder.count({ where: { diagnosticId: d.id } })) + 1;
      await prisma.diagnosticOrder.create({ data: { diagnosticId: d.id, orderNo: `${batch}-${on}`, patientId: pid, source: "IMPORT", status: "COMPLETED" as any, payStatus: (v.due <= 0 ? "PAID" : v.paid > 0 ? "PARTIAL" : "UNPAID") as any, subtotal: v.total, total: v.total, paid: v.paid, due: v.due, note: `Purano software theke import (${batch})${v.test ? " — " + v.test : ""}`, createdAt: v.date && !isNaN(Date.parse(v.date)) ? new Date(v.date) : new Date() } });
      orderCount++;
    }
  }
  return NextResponse.json({ ok: true, batch, summary, notunPatient: patientCount, billImport: orderCount, errors: errors.slice(0, 50) });
}
