import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { rangeOf, n, r2, dead, ymd } from "@/lib/diagnostic/accounts";
import { paidByOrder, dueOf, normalizeMethod } from "@/lib/diagnostic/hisab";

const DAY = 86400000;
const at = (s: string) => new Date(s + "T12:00:00+06:00").getTime();
const addDays = (s: string, k: number) => ymd(new Date(at(s) + k * DAY));
const daysBetween = (a: string, b: string) => Math.round((at(b) - at(a)) / DAY) + 1;

async function period(did: string, R: ReturnType<typeof rangeOf>) {
  const [pays, exps, outs, orders, batches, rents, coms] = await Promise.all([
    prisma.diagnosticOrderPayment.findMany({
      where: { createdAt: { gte: R.gte, lte: R.lte }, order: { diagnosticId: did } },
      select: { amount: true, method: true, isRefund: true, createdAt: true, order: { select: { branchId: true } } },
    }),
    prisma.diagnosticExpense.findMany({
      where: { diagnosticId: did, date: { gte: R.gte, lte: R.lte }, voidedAt: null },
      select: { amount: true, category: true, date: true },
    }),
    prisma.diagnosticCommissionPayout.findMany({
      where: { diagnosticId: did, paidAt: { gte: R.gte, lte: R.lte }, voidedAt: null },
      select: { amount: true, paidAt: true },
    }),
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } },
      select: { id: true, status: true, total: true, discount: true, due: true },
    }),
    prisma.diagnosticInventoryBatch.findMany({
      where: { diagnosticId: did, receivedDate: { gte: R.from, lte: R.to } },
      select: { qtyIn: true, costPerUnit: true },
    }),
    prisma.diagnosticDoctorRentPayment.findMany({
      where: { diagnosticId: did, paidAt: { gte: R.gte, lte: R.lte }, voidedAt: null },
      select: { amount: true, paidAt: true },
    }),
    prisma.diagnosticCommission.findMany({
      where: { diagnosticId: did, order: { createdAt: { gte: R.gte, lte: R.lte } } },
      select: { amount: true, order: { select: { status: true } } },
    }),
  ]);
  // Due derive korte period-er order-gulor shob payment (Reports/Branches-er motoi)
  const orderPays = await prisma.diagnosticOrderPayment.findMany({
    where: { order: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } } },
    select: { amount: true, isRefund: true, orderId: true },
  });
  const paid = paidByOrder(orderPays as any[]);
  const methods: Record<string, { in: number; refund: number }> = {};
  const branch: Record<string, number> = {};
  const cats: Record<string, number> = {};
  const dayIn: Record<string, number> = {};
  const dayOut: Record<string, number> = {};
  let collection = 0, refunds = 0, expense = 0, commission = 0;
  for (const p of pays) {
    const a = Math.abs(n(p.amount)), m = normalizeMethod(p.method), k = ymd(p.createdAt), b = p.order.branchId || "none";
    if (!methods[m]) methods[m] = { in: 0, refund: 0 };
    if (p.isRefund) { methods[m].refund += a; refunds += a; dayIn[k] = (dayIn[k] || 0) - a; branch[b] = (branch[b] || 0) - a; }
    else { methods[m].in += a; collection += a; dayIn[k] = (dayIn[k] || 0) + a; branch[b] = (branch[b] || 0) + a; }
  }
  for (const e of exps) {
    const a = n(e.amount), k = ymd(e.date);
    expense += a; cats[e.category] = (cats[e.category] || 0) + a; dayOut[k] = (dayOut[k] || 0) + a;
  }
  for (const o of outs) {
    const a = n(o.amount), k = ymd(o.paidAt);
    commission += a; dayOut[k] = (dayOut[k] || 0) + a;
  }
  if (commission > 0) cats["Commission payout"] = commission;
  const commissionEarnedTotal = r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0));
  if (commissionEarnedTotal > 0) cats["Commission earned (doctor/agent)"] = commissionEarnedTotal;
  const live = orders.filter((o) => !dead(o.status));
  const sum = (f: (o: any) => number) => r2(live.reduce((s, o) => s + f(o), 0));
  const rentIncome = r2(rents.reduce((s, x) => s + n(x.amount), 0));
  for (const x of rents) { const k = ymd(x.paidAt); dayIn[k] = (dayIn[k] || 0) + n(x.amount); }
  const inventory = r2(batches.reduce((s, b) => s + n(b.qtyIn) * n(b.costPerUnit), 0));
  return {
    collection: r2(collection), refunds: r2(refunds), expense: r2(expense), commission: r2(commission),
    doctorRent: rentIncome, commissionEarned: r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0)),
    net: r2(collection - refunds - expense - r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0)) + rentIncome),
    billed: sum((o) => n(o.total)), discount: sum((o) => n(o.discount)), due: r2(live.reduce((s, o) => s + dueOf(o, paid), 0)),
    orders: live.length, cancelled: orders.length - live.length, inventory,
    methods, branch, cats, dayIn, dayOut,
  };
}

const kpi = (x: any) => ({
  collection: x.collection, refunds: x.refunds, expense: x.expense, commission: x.commission, net: x.net,
  // Reports page-er "Expense" = commissionEarned (net = collection - commissionEarned).
  // Age kpi() egulo baad dito bole Finance-e Expense 0 / Doctor rent 0 dekhato, net kintu thik chilo.
  commissionEarned: x.commissionEarned, doctorRent: x.doctorRent,
  totalExpense: r2(x.expense + x.commissionEarned),
  billed: x.billed, discount: x.discount, due: x.due, orders: x.orders, cancelled: x.cancelled, inventory: x.inventory,
});

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id as string;
  const sp = new URL(req.url).searchParams;
  let R = rangeOf(sp.get("from"), sp.get("to"));
  if (R.to < R.from) R = rangeOf(R.from, R.from);
  let len = daysBetween(R.from, R.to);
  if (len > 1100) { R = rangeOf(addDays(R.to, -1099), R.to); len = 1100; }
  const pTo = addDays(R.from, -1);
  const P = rangeOf(addDays(pTo, -(len - 1)), pTo);
  const [cur, prv, brs] = await Promise.all([
    period(did, R), period(did, P),
    prisma.diagnosticBranch.findMany({ where: { diagnosticId: did }, select: { id: true, name: true } }),
  ]);
  const bn = new Map(brs.map((b) => [b.id, b.name]));

  const mode = len <= 31 ? "day" : len <= 120 ? "week" : "month";
  const buckets = new Map<string, { label: string; income: number; expense: number }>();
  for (let i = 0; i < len; i++) {
    const d = addDays(R.from, i);
    const key = mode === "day" ? d : mode === "month" ? d.slice(0, 7) : "W" + Math.floor(i / 7);
    const b = buckets.get(key) || { label: mode === "month" ? d.slice(0, 7) : d.slice(5), income: 0, expense: 0 };
    b.income += cur.dayIn[d] || 0;
    b.expense += cur.dayOut[d] || 0;
    buckets.set(key, b);
  }
  const trend = [...buckets.values()].map((b) => ({ label: b.label, income: r2(b.income), expense: r2(b.expense), net: r2(b.income - b.expense) }));

  const keys = new Set([...Object.keys(cur.cats), ...Object.keys(prv.cats)]);
  const categories = [...keys]
    .map((category) => ({ category, amount: r2(cur.cats[category] || 0), prev: r2(prv.cats[category] || 0) }))
    .sort((a, b) => b.amount - a.amount);
  const methods = Object.entries(cur.methods)
    .map(([method, v]) => ({ method, in: r2(v.in), refund: r2(v.refund) }))
    .sort((a, b) => b.in - a.in);
  const branches = Object.entries(cur.branch)
    .map(([id, v]) => ({ id, name: id === "none" ? "Main / Unassigned" : bn.get(id) || "Branch", amount: r2(v) }))
    .sort((a, b) => b.amount - a.amount);

  return NextResponse.json({
    success: true,
    range: { from: R.from, to: R.to, days: len },
    prevRange: { from: P.from, to: P.to },
    cur: kpi(cur), prev: kpi(prv),
    mode, trend, categories, methods, branches,
  });
}
