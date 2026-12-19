import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { rangeOf, n, r2, dead } from "@/lib/diagnostic/accounts";
import { paidByOrder, dueOf, methodTotals } from "@/lib/diagnostic/hisab";

// Per-branch report from EXISTING data (orders.branchId / payments via order /
// staff.branchId / bookings.branchId). Orders with branchId=null (pre-branch
// or owner-created without staff) go to an explicit "Unassigned" bucket so
// totals always reconcile with Finance. Expenses have no branchId yet, so
// this report intentionally shows collection/due, never a fake per-branch net.
export async function GET(req: Request) {
  const c: any = await diagCtx(true); // owner only: money report
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const sp = new URL(req.url).searchParams;
  const R = rangeOf(sp.get("from"), sp.get("to"));
  const [branches, orders, pays, staff, bookings, exps, coms, orderPays] = await Promise.all([
    prisma.diagnosticBranch.findMany({ where: { diagnosticId: did }, orderBy: [{ isMain: "desc" }, { name: "asc" }] }),
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } },
      select: { id: true, branchId: true, status: true, total: true, discount: true, due: true, items: { select: { status: true } } },
    }),
    prisma.diagnosticOrderPayment.findMany({
      where: { createdAt: { gte: R.gte, lte: R.lte }, order: { diagnosticId: did } },
      select: { amount: true, method: true, isRefund: true, orderId: true, order: { select: { branchId: true } } },
    }),
    prisma.diagnosticStaff.groupBy({ by: ["branchId"], where: { diagnosticId: did, isActive: true }, _count: { _all: true } }),
    prisma.diagnosticBooking.groupBy({ by: ["branchId"], where: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } }, _count: { _all: true } }),
    prisma.diagnosticExpense.findMany({ where: { diagnosticId: did, date: { gte: R.gte, lte: R.lte }, voidedAt: null }, select: { amount: true } }),
    prisma.diagnosticCommission.findMany({ where: { diagnosticId: did, order: { createdAt: { gte: R.gte, lte: R.lte } } }, select: { amount: true, order: { select: { status: true } } } }),
    prisma.diagnosticOrderPayment.findMany({ where: { order: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } } }, select: { amount: true, isRefund: true, orderId: true } }),
  ]);
  const paid = paidByOrder(orderPays as any[]);
  const blank = () => ({ orders: 0, cancelled: 0, tests: 0, billed: 0, discount: 0, due: 0, collection: 0, refunds: 0, staff: 0, bookings: 0 });
  const rows = new Map<string, ReturnType<typeof blank>>();
  const get = (k: string | null) => { const key = k || "none"; if (!rows.has(key)) rows.set(key, blank()); return rows.get(key)!; };
  for (const o of orders) {
    const r = get(o.branchId);
    if (dead(o.status)) { r.cancelled++; continue; }
    r.orders++; r.tests += (o.items ?? []).filter((i: any) => !dead(i.status)).length; r.billed += n(o.total); r.discount += n(o.discount); r.due += dueOf(o, paid);
  }
  for (const p of pays) { const r = get(p.order.branchId); if (p.isRefund) r.refunds += Math.abs(n(p.amount)); else r.collection += Math.abs(n(p.amount)); }
  for (const s of staff) get(s.branchId).staff = s._count._all;
  for (const b of bookings) get(b.branchId).bookings = b._count._all;
  const finish = (r: ReturnType<typeof blank>) => ({ ...r, billed: r2(r.billed), discount: r2(r.discount), due: r2(r.due), collection: r2(r.collection), refunds: r2(r.refunds), netCollection: r2(r.collection - r.refunds) });
  const out = branches.map((b: any) => ({ id: b.id, name: b.name, code: b.code, city: b.city, isMain: b.isMain, isActive: b.isActive, ...finish(get(b.id)) }));
  const un = rows.get("none");
  if (un && (un.orders || un.collection || un.staff || un.bookings)) out.push({ id: "none", name: "Main / Unassigned", code: null, city: null, isMain: false, isActive: true, ...finish(un) });
  const total = finish([...rows.values()].reduce((a, r) => { for (const k of Object.keys(a) as (keyof typeof a)[]) (a as any)[k] += (r as any)[k]; return a; }, blank()));
  const expenseEntry = r2((exps as any[]).reduce((s, e) => s + n(e.amount), 0));
  const commissionEarned = r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0));
  return NextResponse.json({
    success: true, range: { from: R.from, to: R.to }, branches: out, total,
    // Reports/Finance-er sathe miliye: payment method + expense breakdown
    methods: methodTotals(pays as any[]),
    summary: { expenseEntry, commissionEarned, totalExpense: r2(expenseEntry + commissionEarned), net: r2(total.netCollection - expenseEntry - commissionEarned) },
  });
}
