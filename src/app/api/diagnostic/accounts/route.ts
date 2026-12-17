import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { rangeOf, cashFlow, n, r2, dead, ymd } from "@/lib/diagnostic/accounts";

export async function GET(req: Request) {
  const c = await diagCtx(true);
  if (c.error) return c.error;
  const did = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const R = rangeOf(sp.get("from"), sp.get("to"));
  const cf = await cashFlow(prisma, did, R.gte, R.lte);
  const rentRows = await prisma.diagnosticDoctorRentPayment.findMany({ where: { diagnosticId: did, paidAt: { gte: R.gte, lte: R.lte }, voidedAt: null }, select: { amount: true } });
  const rentIncome = r2(rentRows.reduce((s: number, x: any) => s + n(x.amount), 0));

  const method: Record<string, { in: number; refund: number }> = {};
  const dayMap = new Map<string, number>();
  let collection = 0, refunds = 0;
  for (const p of cf.pays as any[]) {
    const m = String(p.method), a = Math.abs(n(p.amount)), k = ymd(p.createdAt);
    if (!method[m]) method[m] = { in: 0, refund: 0 };
    if (p.isRefund) { method[m].refund += a; refunds += a; dayMap.set(k, (dayMap.get(k) ?? 0) - a); }
    else { method[m].in += a; collection += a; dayMap.set(k, (dayMap.get(k) ?? 0) + a); }
  }
  const daily: { d: string; v: number }[] = [];
  for (let i = 0; i < 366; i++) {
    const k = ymd(new Date(R.gte.getTime() + i * 86400000));
    if (k > R.to) break;
    daily.push({ d: k, v: r2(dayMap.get(k) ?? 0) });
  }

  const catMap = new Map<string, number>();
  for (const e of cf.exps as any[]) catMap.set(e.category, (catMap.get(e.category) ?? 0) + n(e.amount));
  const expenseTotal = r2((cf.exps as any[]).reduce((s, e) => s + n(e.amount), 0));
  const commissionPaid = r2((cf.outs as any[]).reduce((s, o) => s + n(o.amount), 0));

  const [orders, items, coms, expenses, closings, dueRows] = await Promise.all([
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } },
      select: { status: true, total: true, discount: true, due: true },
    }),
    prisma.diagnosticOrderItem.findMany({
      where: { order: { diagnosticId: did, createdAt: { gte: R.gte, lte: R.lte } } },
      select: { testName: true, price: true, discount: true, order: { select: { status: true } } },
    }),
    prisma.diagnosticCommission.findMany({
      where: { diagnosticId: did, order: { createdAt: { gte: R.gte, lte: R.lte } } },
      include: { referrer: { select: { name: true, type: true } }, order: { select: { status: true } } },
    }),
    prisma.diagnosticExpense.findMany({
      where: { diagnosticId: did, date: { gte: R.gte, lte: R.lte } },
      orderBy: { date: "desc" }, take: 200,
    }),
    prisma.diagnosticCashClosing.findMany({
      where: { diagnosticId: did, date: { gte: R.from, lte: R.to } },
      orderBy: { date: "desc" },
    }),
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, due: { gt: 0 } },
      orderBy: { createdAt: "desc" }, take: 40, include: { patient: true },
    }),
  ]);

  const live = orders.filter((o) => !dead(o.status));
  const billed = r2(live.reduce((s, o) => s + n(o.total), 0));
  const discount = r2(live.reduce((s, o) => s + n(o.discount), 0));
  const rangeDue = r2(live.reduce((s, o) => s + n(o.due), 0));

  const tMap = new Map<string, { count: number; revenue: number }>();
  for (const i of items) {
    if (dead(i.order?.status)) continue;
    const t = tMap.get(i.testName) ?? { count: 0, revenue: 0 };
    t.count += 1; t.revenue += n(i.price) - n(i.discount);
    tMap.set(i.testName, t);
  }
  const topTests = [...tMap.entries()].map(([name, v]) => ({ name, count: v.count, revenue: r2(v.revenue) }))
    .sort((a, b) => b.revenue - a.revenue).slice(0, 8);

  const rMap = new Map<string, { name: string; type: string; orders: number; amount: number }>();
  for (const x of coms) {
    if (dead((x.order as any)?.status)) continue;
    const key = x.referrerId;
    const r = rMap.get(key) ?? { name: x.referrer.name, type: x.referrer.type, orders: 0, amount: 0 };
    r.orders += 1; r.amount += n(x.amount);
    rMap.set(key, r);
  }
  const topReferrers = [...rMap.values()].map((r) => ({ ...r, amount: r2(r.amount) }))
    .sort((a, b) => b.amount - a.amount).slice(0, 6);
  const commissionEarned = r2([...rMap.values()].reduce((s, r) => s + r.amount, 0));

  const cd = R.from === R.to ? cf : await cashFlow(prisma, did, new Date(`${R.to}T00:00:00+06:00`), R.lte);
  const record = await prisma.diagnosticCashClosing.findUnique({
    where: { diagnosticId_date: { diagnosticId: did, date: R.to } },
  });

  const dues = dueRows.filter((o) => !dead(o.status)).slice(0, 15).map((o: any) => ({
    id: o.id, orderNo: o.orderNo, date: o.createdAt.toISOString(), due: n(o.due),
    patient: String(o.patient?.name ?? ""), phone: String(o.patient?.phone ?? ""),
  }));

  return NextResponse.json({
    success: true,
    range: { from: R.from, to: R.to },
    kpi: {
      collection: r2(collection), refunds: r2(refunds), expenseTotal, commissionPaid,
      net: r2(collection + rentIncome - refunds - expenseTotal - commissionEarned), commissionPayable: r2(Math.max(0, commissionEarned - commissionPaid)), cashNet: r2(collection + rentIncome - refunds - expenseTotal - commissionPaid),
      doctorRent: rentIncome,
      billed, discount, rangeDue, orders: live.length, cancelled: orders.length - live.length, commissionEarned,
    },
    method, daily, expensesByCat: [...catMap.entries()].map(([category, amount]) => ({ category, amount: r2(amount) })).sort((a, b) => b.amount - a.amount),
    topTests, topReferrers, dues,
    expenses: expenses.map((e) => ({
      id: e.id, date: e.date.toISOString(), category: e.category, amount: n(e.amount), method: e.method,
      note: e.note, voidedAt: e.voidedAt?.toISOString() ?? null, voidReason: e.voidReason,
    })),
    closings: closings.map((x) => ({ date: x.date, expected: n(x.expected), actual: n(x.actual), difference: n(x.difference), note: x.note })),
    closeDay: {
      date: R.to, expected: cd.expected, cashIn: cd.cashIn, cashRefund: cd.cashRefund, cashExp: cd.cashExp, cashComm: cd.cashComm,
      record: record ? { actual: n(record.actual), expected: n(record.expected), difference: n(record.difference), note: record.note } : null,
    },
  });
}
