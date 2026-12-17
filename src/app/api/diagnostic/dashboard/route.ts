import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { diagCtx } from "@/lib/diagnostic/api";
import { n, r2, dead, ymd } from "@/lib/diagnostic/accounts";

export const dynamic = "force-dynamic";

const DAY = 86400000;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const at0 = (s: string) => new Date(`${s}T00:00:00+06:00`);
const at1 = (s: string) => new Date(`${s}T23:59:59.999+06:00`);
const addDays = (s: string, k: number) => ymd(new Date(at0(s).getTime() + k * DAY));
const diff = (a: string, b: string) => Math.round((at0(b).getTime() - at0(a).getTime()) / DAY);
const okDay = (s?: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
const lab = (s: string) => `${Number(s.slice(8, 10))} ${MON[Number(s.slice(5, 7)) - 1]}`;
const pct = (cur: number, prev: number) => (prev === 0 ? (cur === 0 ? 0 : null) : r2(((cur - prev) / Math.abs(prev)) * 100));

function buckets(from: string, to: string): { n: number; idx: (dt: Date) => number; labels: string[] } {
  const span = diff(from, to) + 1;
  if (span === 1) {
    return { n: 24, idx: (dt) => new Date(dt.getTime() + 6 * 3600 * 1000).getUTCHours(), labels: Array.from({ length: 24 }, (_, h) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`) };
  }
  if (span <= 31) return { n: span, idx: (dt) => Math.max(0, Math.min(span - 1, diff(from, ymd(dt)))), labels: Array.from({ length: span }, (_, i) => lab(addDays(from, i))) };
  if (span <= 93) {
    const c = Math.ceil(span / 7);
    return { n: c, idx: (dt) => Math.max(0, Math.min(c - 1, Math.floor(diff(from, ymd(dt)) / 7))), labels: Array.from({ length: c }, (_, i) => lab(addDays(from, i * 7))) };
  }
  const keys: string[] = [];
  for (let i = 0; i < span; i++) { const k = addDays(from, i).slice(0, 7); if (keys[keys.length - 1] !== k) keys.push(k); }
  return {
    n: keys.length,
    idx: (dt) => Math.max(0, keys.indexOf(ymd(dt).slice(0, 7))),
    labels: keys.map((k) => `${MON[Number(k.slice(5, 7)) - 1]} ${k.slice(2, 4)}`),
  };
}

async function agg(did: string, from: string, to: string, branchId: string | null, withFinance: boolean) {
  const gte = at0(from), lte = at1(to);
  const B = buckets(from, to);
  const z = () => new Array(B.n).fill(0) as number[];
  const revenue = z(), expense = z(), orders = z(), tests = z(), books = z();
  const pSets: Set<string>[] = Array.from({ length: B.n }, () => new Set<string>());
  const method: Record<string, number> = {};
  let collection = 0, refunds = 0;
  const cat = new Map<string, number>();
  let expTotal = 0, commTotal = 0;

  const ow: any = { diagnosticId: did, createdAt: { gte, lte } };
  if (branchId) ow.OR = [{ branchId }, { branchId: null }];
  const ordRows = await prisma.diagnosticOrder.findMany({ where: ow, select: { status: true, patientId: true, createdAt: true, total: true } });
  const live = ordRows.filter((o) => !dead(o.status));
  const patients = new Set<string>();
  const [itemRows, bookRows] = await Promise.all([
    prisma.diagnosticOrderItem.findMany({ where: { order: ow }, select: { testName: true, price: true, discount: true, order: { select: { status: true, createdAt: true } } } }),
    prisma.diagnosticBooking.findMany({ where: { diagnosticId: did, createdAt: { gte, lte }, ...(branchId ? { OR: [{ branchId }, { branchId: null }] } : {}) }, select: { createdAt: true } }),
  ]);
  let testCount = 0;
  for (const it of itemRows as any[]) { if (dead(it.order?.status)) continue; tests[B.idx(it.order.createdAt)] += 1; testCount += 1; }
  for (const bk of bookRows as any[]) books[B.idx(bk.createdAt)] += 1;
  for (const o of live) {
    const i = B.idx(o.createdAt);
    orders[i] += 1; pSets[i].add(o.patientId); patients.add(o.patientId);
  }

  if (withFinance) {
    const [pays, exps, outs, coms] = await Promise.all([
      prisma.diagnosticOrderPayment.findMany({ where: { createdAt: { gte, lte }, order: { diagnosticId: did } }, select: { amount: true, method: true, isRefund: true, createdAt: true } }),
      prisma.diagnosticExpense.findMany({ where: { diagnosticId: did, date: { gte, lte }, voidedAt: null }, select: { amount: true, category: true, date: true } }),
      prisma.diagnosticCommissionPayout.findMany({ where: { diagnosticId: did, paidAt: { gte, lte }, voidedAt: null }, select: { amount: true, paidAt: true } }),
      prisma.diagnosticCommission.findMany({ where: { diagnosticId: did, order: { createdAt: { gte, lte } } }, select: { amount: true, order: { select: { status: true } } } }),
    ]);
    for (const p of pays as any[]) {
      const a = Math.abs(n(p.amount)), m = String(p.method), i = B.idx(p.createdAt);
      const s = p.isRefund ? -a : a;
      revenue[i] += s; method[m] = (method[m] ?? 0) + s;
      if (p.isRefund) refunds += a; else collection += a;
    }
    for (const e of exps as any[]) { const a = n(e.amount); expense[B.idx(e.date)] += a; expTotal += a; cat.set(e.category, (cat.get(e.category) ?? 0) + a); }
    for (const o of outs as any[]) { commTotal += n(o.amount); }
    commTotal = r2((coms as any[]).filter((x) => !dead(x.order?.status)).reduce((s, x) => s + n(x.amount), 0));
  }
  const rev = r2(collection - refunds), exp = r2(expTotal + commTotal);
  return {
    B, items: itemRows, tests, books, revenue: revenue.map(r2), expense: expense.map(r2), orders, patientsPerBucket: pSets.map((s) => s.size),
    totals: { tests: testCount, appointments: bookRows.length, revenue: rev, expense: exp, net: r2(rev - exp), orders: live.length, patients: patients.size, billed: r2(live.reduce((s, o) => s + n(o.total), 0)) },
    method, cat, commTotal: r2(commTotal), collection: r2(collection), refunds: r2(refunds),
  };
}

export async function GET(req: Request) {
  const c: any = await diagCtx(false);
  if (c.error) return c.error;
  const did: string = c.diagnostic.id;
  const isOwner = c.user.role !== "DIAGNOSTIC_STAFF";
  const branchId: string | null = c.staff?.branchId ?? null;

  const sp = new URL(req.url).searchParams;
  const today = ymd(new Date());
  let to = okDay(sp.get("to")) ? (sp.get("to") as string) : today;
  let from = okDay(sp.get("from")) ? (sp.get("from") as string) : addDays(to, -6);
  if (from > to) [from, to] = [to, from];
  if (diff(from, to) > 365) from = addDays(to, -365);
  const span = diff(from, to) + 1;
  const pTo = addDays(from, -1), pFrom = addDays(pTo, -(span - 1));

  const mFrom = `${today.slice(0, 8)}01`;
  const elapsed = diff(mFrom, today) + 1;
  const pmTo = addDays(mFrom, -1), pmFrom = `${pmTo.slice(0, 8)}01`;
  const pmEnd = addDays(pmFrom, elapsed - 1) > pmTo ? pmTo : addDays(pmFrom, elapsed - 1);

  const [cur, prev, mCur, mPrev] = await Promise.all([
    agg(did, from, to, branchId, isOwner),
    agg(did, pFrom, pTo, branchId, isOwner),
    isOwner ? agg(did, mFrom, today, branchId, true) : null,
    isOwner ? agg(did, pmFrom, pmEnd, branchId, true) : null,
  ]);

  const bw: any = { diagnosticId: did };
  if (branchId) bw.OR = [{ branchId }, { branchId: null }];
  const liveOrder = { diagnosticId: did, status: { notIn: ["CANCELLED"] as any } };

  const [recentBookings, pendingBookings, pendingItems, dueAgg, rOrders, rPays, rExps, rBooks, rVer] = await Promise.all([
    prisma.diagnosticBooking.findMany({ where: bw, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.diagnosticBooking.count({ where: { ...bw, status: "PENDING" } }),
    prisma.diagnosticOrderItem.count({ where: { status: { in: ["PENDING", "SAMPLE_COLLECTED"] as any }, order: liveOrder as any } }),
    isOwner ? prisma.diagnosticOrder.aggregate({ where: { ...liveOrder, due: { gt: 0 } } as any, _sum: { due: true }, _count: true }) : null,
    prisma.diagnosticOrder.findMany({ where: { diagnosticId: did }, orderBy: { createdAt: "desc" }, take: 6, select: { orderNo: true, total: true, createdAt: true, status: true, patient: { select: { name: true } } } }),
    isOwner ? prisma.diagnosticOrderPayment.findMany({ where: { order: { diagnosticId: did } }, orderBy: { createdAt: "desc" }, take: 6, select: { amount: true, method: true, isRefund: true, createdAt: true, order: { select: { orderNo: true, patient: { select: { name: true } } } } } }) : [],
    isOwner ? prisma.diagnosticExpense.findMany({ where: { diagnosticId: did, voidedAt: null }, orderBy: { createdAt: "desc" }, take: 5, select: { category: true, amount: true, createdAt: true } }) : [],
    prisma.diagnosticBooking.findMany({ where: bw, orderBy: { createdAt: "desc" }, take: 5, select: { bookingNo: true, name: true, createdAt: true } }),
    prisma.diagnosticOrderItem.findMany({ where: { verifiedAt: { not: null }, order: { diagnosticId: did } }, orderBy: { verifiedAt: "desc" }, take: 5, select: { testName: true, verifiedAt: true, order: { select: { orderNo: true } } } }),
  ]);

  const tMap = new Map<string, { count: number; revenue: number }>();
  for (const i of cur.items as any[]) {
    if (dead(i.order?.status)) continue;
    const t = tMap.get(i.testName) ?? { count: 0, revenue: 0 };
    t.count += 1; t.revenue += n(i.price) - n(i.discount);
    tMap.set(i.testName, t);
  }
  const topServices = [...tMap.entries()].map(([name, v]) => ({ name, count: v.count, revenue: r2(v.revenue) }))
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue);
  const totalTests = topServices.reduce((x, t) => x + t.count, 0);
  const topShown = topServices.slice(0, 4).map((t) => ({ ...t, share: totalTests ? Math.round((t.count / totalTests) * 100) : 0 }));
  const othersCount = topServices.slice(4).reduce((x, t) => x + t.count, 0);
  if (othersCount > 0) topShown.push({ name: "Others", count: othersCount, revenue: r2(topServices.slice(4).reduce((x, t) => x + t.revenue, 0)), share: Math.round((othersCount / totalTests) * 100) });

  type Act = { type: string; title: string; sub: string; at: string; amount?: number; sign?: number };
  const acts: Act[] = [];
  for (const o of rOrders as any[]) acts.push({ type: "order", title: `New order ${o.orderNo}`, sub: o.patient?.name ?? "", at: o.createdAt.toISOString(), amount: isOwner ? n(o.total) : undefined });
  for (const p of rPays as any[]) acts.push({ type: p.isRefund ? "refund" : "payment", title: p.isRefund ? `Refund ${p.order?.orderNo ?? ""}` : `Payment received ${p.order?.orderNo ?? ""}`, sub: `${p.order?.patient?.name ?? ""} · ${String(p.method).toLowerCase()}`, at: p.createdAt.toISOString(), amount: Math.abs(n(p.amount)), sign: p.isRefund ? -1 : 1 });
  for (const e of rExps as any[]) acts.push({ type: "expense", title: `Expense: ${e.category}`, sub: "Recorded", at: e.createdAt.toISOString(), amount: n(e.amount), sign: -1 });
  for (const b of rBooks as any[]) acts.push({ type: "booking", title: `New booking ${b.bookingNo}`, sub: b.name, at: b.createdAt.toISOString() });
  for (const v of rVer as any[]) acts.push({ type: "report", title: `Report verified`, sub: `${v.testName} · ${v.order?.orderNo ?? ""}`, at: v.verifiedAt.toISOString() });
  acts.sort((a, b) => (a.at < b.at ? 1 : -1));

  const kpis: any[] = [];
  const mk = (key: string, label: string, v: number, p: number, arr: number[], money: boolean) =>
    kpis.push({ key, label, value: v, change: pct(v, p), money, spark: arr });
  mk("tests", "Total Tests", cur.totals.tests, prev.totals.tests, cur.tests, false);
  mk("patients", "Total Patients", cur.totals.patients, prev.totals.patients, cur.patientsPerBucket, false);
  mk("appointments", "Appointments", cur.totals.appointments, prev.totals.appointments, cur.books, false);
  if (isOwner) {
    mk("revenue", "Total Revenue", cur.totals.revenue, prev.totals.revenue, cur.revenue, true);
    mk("expense", "Total Expenses", cur.totals.expense, prev.totals.expense, cur.expense, true);
  }

  let finance: any = null;
  if (isOwner) {
    const cashNet = r2(cur.method["CASH"] ?? 0);
    const catArr = [...cur.cat.entries()].map(([name, value]) => ({ name, value: r2(value) }));
    if (cur.commTotal > 0) catArr.push({ name: "Commission", value: cur.commTotal });
    catArr.sort((a, b) => b.value - a.value);
    const top = catArr.slice(0, 5), rest = r2(catArr.slice(5).reduce((s, x) => s + x.value, 0));
    if (rest > 0) top.push({ name: "Others", value: rest });
    finance = {
      breakdown: top,
      snapshot: {
        cash: cashNet,
        digital: r2(cur.totals.revenue - cashNet),
        due: r2(n((dueAgg as any)?._sum?.due)),
        dueCount: (dueAgg as any)?._count ?? 0,
        billed: cur.totals.billed,
        collected: cur.totals.revenue,
      },
      month: {
        label: `${MON[Number(today.slice(5, 7)) - 1]} ${today.slice(0, 4)}`,
        revenue: mCur!.totals.revenue, expense: mCur!.totals.expense, net: mCur!.totals.net,
        margin: mCur!.totals.revenue > 0 ? r2((mCur!.totals.net / mCur!.totals.revenue) * 100) : null,
        revenueChange: pct(mCur!.totals.revenue, mPrev!.totals.revenue),
        expenseChange: pct(mCur!.totals.expense, mPrev!.totals.expense),
        netChange: pct(mCur!.totals.net, mPrev!.totals.net),
      },
    };
  }

  return NextResponse.json({
    success: true,
    role: isOwner ? "OWNER" : "STAFF",
    range: { from, to, days: span, prevFrom: pFrom, prevTo: pTo },
    center: {
      name: c.diagnostic.centerName, logo: c.diagnostic.logo, city: c.diagnostic.city,
      isOpen: c.diagnostic.isOpen, openTime: c.diagnostic.openTime, closeTime: c.diagnostic.closeTime,
    },
    kpis,
    series: { labels: cur.B.labels, revenue: isOwner ? cur.revenue : null, expense: isOwner ? cur.expense : null },
    finance,
    pending: { bookings: pendingBookings, samples: pendingItems, due: finance ? finance.snapshot.due : null },
    topServices: topShown,
    recentBookings: (recentBookings as any[]).map((b) => ({
      id: b.id, no: b.bookingNo, name: b.name, phone: b.phone, date: b.preferredDate, slot: b.preferredSlot,
      status: b.status, home: b.homeCollection, tests: Array.isArray(b.items) ? (b.items as any[]).map((x) => x?.name ?? x?.testName).filter(Boolean).slice(0, 2) : [],
      count: Array.isArray(b.items) ? b.items.length : 0, total: isOwner ? n(b.total) : null,
    })),
    activities: acts.slice(0, 7),
  });
}
