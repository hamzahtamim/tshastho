import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { n, r2, dead, ymd } from "@/lib/diagnostic/accounts";
import { paidByOrder, dueOf, methodTotals } from "@/lib/diagnostic/hisab";

export const dynamic = "force-dynamic";
const DAY = 86400000;
const at0 = (s: string) => new Date(`${s}T00:00:00+06:00`);
const at1 = (s: string) => new Date(`${s}T23:59:59.999+06:00`);
const addDays = (s: string, k: number) => ymd(new Date(at0(s).getTime() + k * DAY));
const diff = (a: string, b: string) => Math.round((at0(b).getTime() - at0(a).getTime()) / DAY);
const okDay = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function GET(req: Request) {
  const c: any = await diagCtx(true);
  if (c.error) return c.error;
  const did: string = c.diagnostic.id;
  const sp = new URL(req.url).searchParams;
  const today = ymd(new Date());
  let to = okDay(sp.get("to")) ? (sp.get("to") as string) : today;
  let from = okDay(sp.get("from")) ? (sp.get("from") as string) : `${today.slice(0, 8)}01`;
  if (from > to) [from, to] = [to, from];
  if (diff(from, to) > 365) from = addDays(to, -365);
  const gte = at0(from), lte = at1(to);

  const [orders, pays, items, newPatients, exps, coms] = await Promise.all([
    prisma.diagnosticOrder.findMany({
      where: { diagnosticId: did, createdAt: { gte, lte } },
      select: { id: true, status: true, payStatus: true, total: true, discount: true, due: true, createdAt: true, referrerId: true, referrer: { select: { name: true, type: true } } },
    }),
    prisma.diagnosticOrderPayment.findMany({ where: { createdAt: { gte, lte }, order: { diagnosticId: did } }, select: { amount: true, method: true, isRefund: true, createdAt: true, orderId: true } }),
    prisma.diagnosticOrderItem.findMany({ where: { order: { diagnosticId: did, createdAt: { gte, lte } } }, select: { orderId: true, testName: true, price: true, discount: true, status: true, order: { select: { status: true, total: true } } } }),
    prisma.diagnosticPatient.count({ where: { diagnosticId: did, createdAt: { gte, lte } } }),
    prisma.diagnosticExpense.findMany({ where: { diagnosticId: did, date: { gte, lte }, voidedAt: null }, select: { amount: true } }),
    prisma.diagnosticCommission.findMany({ where: { diagnosticId: did, order: { createdAt: { gte, lte } } }, select: { amount: true, order: { select: { status: true } } } }),
  ]);
  // Due derive: period-er order-gulor SHOB payment (period-er baire deya holeo)
  const orderPays = await prisma.diagnosticOrderPayment.findMany({
    where: { order: { diagnosticId: did, createdAt: { gte, lte } } },
    select: { amount: true, isRefund: true, orderId: true },
  });
  const paid = paidByOrder(orderPays as any[]);
  const expenseEntry = r2((exps as any[]).reduce((s, e) => s + n(e.amount), 0));
  const commissionEarned = r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0));

  const live = (orders as any[]).filter((o) => !dead(o.status));
  const days = new Map<string, { date: string; orders: number; billed: number; discount: number; collected: number; due: number }>();
  const row = (d: string) => { let r = days.get(d); if (!r) { r = { date: d, orders: 0, billed: 0, discount: 0, collected: 0, due: 0 }; days.set(d, r); } return r; };
  let billed = 0, discount = 0, due = 0;
  const refMap = new Map<string, { name: string; type: string; orders: number; billed: number }>();
  for (const o of live) {
    const r = row(ymd(o.createdAt));
    r.orders += 1; r.billed += n(o.total); r.discount += n(o.discount); r.due += dueOf(o, paid);
    billed += n(o.total); discount += n(o.discount); due += dueOf(o, paid);
    if (o.referrerId) {
      const x = refMap.get(o.referrerId) ?? { name: o.referrer?.name ?? "—", type: String(o.referrer?.type ?? ""), orders: 0, billed: 0 };
      x.orders += 1; x.billed += n(o.total); refMap.set(o.referrerId, x);
    }
  }
  let collected = 0, refunds = 0;
  for (const p of pays as any[]) {
    const a = Math.abs(n(p.amount)), s = p.isRefund ? -a : a;
    row(ymd(p.createdAt)).collected += s;
    if (p.isRefund) refunds += a; else collected += a;
  }
  const methods = methodTotals(pays as any[]);
  /* Top Tests revenue: allocate each order's discount pro-rata across its items
     (item price alone sums to subtotal, not billed, so revenue shares were wrong).
     Allocated revenue therefore sums to billed for orders that have items. */
  const grossByOrder = new Map<string, number>();
  for (const i of items as any[]) {
    if (dead(i.order?.status) || dead(i.status)) continue;
    grossByOrder.set(i.orderId, (grossByOrder.get(i.orderId) ?? 0) + Math.max(0, n(i.price) - n(i.discount)));
  }
  const tMap = new Map<string, { count: number; revenue: number }>();
  let tests = 0, testRevenue = 0;
  for (const i of items as any[]) {
    if (dead(i.order?.status) || dead(i.status)) continue;
    const gross = grossByOrder.get(i.orderId) ?? 0;
    const share = gross > 0 ? (Math.max(0, n(i.price) - n(i.discount)) / gross) * Math.max(0, n(i.order?.total)) : 0;
    const t = tMap.get(i.testName) ?? { count: 0, revenue: 0 };
    t.count += 1; t.revenue += share; tMap.set(i.testName, t); tests += 1; testRevenue += share;
  }
  /* Order status is NOT updated when lab items move, so derive it from the items
     (same rule as the Orders page) instead of reporting every order as Registered. */
  const itemsByOrder = new Map<string, string[]>();
  for (const i of items as any[]) {
    const a = itemsByOrder.get(i.orderId) ?? []; a.push(String(i.status)); itemsByOrder.set(i.orderId, a);
  }
  const derivedStatus = (o: any): string => {
    const sts = itemsByOrder.get(o.id) ?? [];
    if (dead(o.status) || o.status === "DELIVERED" || sts.length === 0) return String(o.status);
    const done = sts.filter((x) => x === "VERIFIED" || x === "APPROVED").length;
    if (done === sts.length) return "COMPLETED";
    if (done > 0) return "PARTIALLY_COMPLETED";
    if (sts.every((x) => x === "SAMPLE_COLLECTED")) return "SAMPLE_COLLECTED";
    if (sts.some((x) => x !== "PENDING")) return "IN_PROGRESS";
    return String(o.status);
  };
  const status: Record<string, number> = {};
  for (const o of orders as any[]) { const k = derivedStatus(o); status[k] = (status[k] ?? 0) + 1; }
  // Pay status: cancelled/void orders are excluded (denominator = live orders).
  const payStatus: Record<string, number> = {};
  for (const o of live) payStatus[o.payStatus] = (payStatus[o.payStatus] ?? 0) + 1;
  const pct = (v: number, total: number) => (total > 0 ? r2((v / total) * 100) : 0);
  const referredOrders = [...refMap.values()].reduce((a, x) => a + x.orders, 0);
  const referredBilled = [...refMap.values()].reduce((a, x) => a + x.billed, 0);

  return NextResponse.json({
    success: true,
    range: { from, to, days: diff(from, to) + 1 },
    totals: {
      orders: live.length, allOrders: orders.length, cancelledOrders: orders.length - live.length,
      tests, testRevenue: r2(testRevenue), referredOrders, referredBilled: r2(referredBilled),
      billed: r2(billed), discount: r2(discount), collected: r2(collected - refunds), refunds: r2(refunds),
      due: r2(due), newPatients, avgOrder: live.length ? r2(billed / live.length) : 0,
      // Expense label alada: entry vs commission — commission-ke "Expense" bola na
      expenseEntry, commissionEarned, totalExpense: r2(expenseEntry + commissionEarned),
      net: r2(collected - refunds - expenseEntry - commissionEarned),
    },
    daily: [...days.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).map((r) => ({ ...r, billed: r2(r.billed), discount: r2(r.discount), collected: r2(r.collected), due: r2(r.due) })),
    methods: methods.map((x) => ({ method: x.method, label: x.label, amount: x.amount, in: x.in, refund: x.refund })),
    // Percentages use the FULL period totals as denominator (never the top-10
    // slice, which would inflate every share). Notes on the page state this.
    tests: [...tMap.entries()].map(([name, v]) => ({ name, count: v.count, revenue: r2(v.revenue), countPct: pct(v.count, tests), revenuePct: pct(v.revenue, testRevenue) })).sort((a, b) => b.count - a.count || b.revenue - a.revenue).slice(0, 10),
    referrers: [...refMap.values()].map((x) => ({ ...x, billed: r2(x.billed), ordersPct: pct(x.orders, referredOrders), billedPct: pct(x.billed, referredBilled), ordersPctOfAll: pct(x.orders, live.length), billedPctOfAll: pct(x.billed, billed) })).sort((a, b) => b.orders - a.orders || b.billed - a.billed).slice(0, 10),
    status, payStatus,
  });
}
